# NUEVO: importaciones usadas por la inscripción con código y los integrantes.
from django.shortcuts import get_object_or_404
from rest_framework.generics import GenericAPIView
from rest_framework.response import Response
from rest_framework.views import APIView

from rest_framework.generics import ListAPIView, RetrieveAPIView

from .models import Curso, RecursoApoyo
from .serializers import CursoDetalleSerializer, CursoSerializer, RecursoApoyoSerializer
from .utils import IdiomaMixin


def es_docente(user):
    return user.groups.filter(name="Docentes").exists()


class ListaCursosView(IdiomaMixin, ListAPIView):
    serializer_class = CursoSerializer

    def get_queryset(self):
        cursos = Curso.objects.prefetch_related("horarios", "alumnos").select_related("docente")
        if es_docente(self.request.user):
            return cursos.filter(docente=self.request.user)
        return cursos.filter(alumnos=self.request.user)


class DetalleCursoView(IdiomaMixin, RetrieveAPIView):
    serializer_class = CursoDetalleSerializer

    def get_queryset(self):
        cursos = Curso.objects.prefetch_related("horarios", "materiales", "alumnos").select_related("docente")
        if es_docente(self.request.user):
            return cursos.filter(docente=self.request.user)
        return cursos.filter(alumnos=self.request.user)


class ListaApoyoView(IdiomaMixin, ListAPIView):
    serializer_class = RecursoApoyoSerializer

    def get_queryset(self):
        recursos = RecursoApoyo.objects.select_related("materia")
        categoria = self.request.query_params.get("categoria")
        if categoria:
            recursos = recursos.filter(categoria=categoria)
        return recursos


# ==========================================================================
# NUEVO: INSCRIPCIÓN POR CÓDIGO E INTEGRANTES DE LA CLASE
#
# - El alumno se inscribe escribiendo el código (campo "codigo" del modelo
#   Curso) que le entrega el administrador.
# - El docente consulta los integrantes únicamente de sus propias clases.
# - No se agregan modelos ni migraciones: se reutilizan Curso.codigo,
#   Curso.docente y Curso.alumnos.
# ==========================================================================


def datos_persona(usuario):
    """NUEVO: datos básicos de un integrante (docente o alumno)."""
    return {
        "id": usuario.id,
        "nombre": usuario.get_full_name() or usuario.username,
        "email": usuario.email,
        "username": usuario.username,
    }


def datos_integrantes(curso):
    """
    NUEVO: docente y alumnos de una clase.
    También la usa el administrador (cursos/admin_api.py).
    """
    alumnos = curso.alumnos.order_by("first_name", "last_name", "username")

    return {
        "curso": {
            "id": curso.id,
            "nombre": curso.nombre,
            "codigo": curso.codigo,
        },
        "docente": datos_persona(curso.docente) if curso.docente else None,
        "alumnos": [datos_persona(alumno) for alumno in alumnos],
        "total_alumnos": alumnos.count(),
    }


class InscribirseCursoView(IdiomaMixin, GenericAPIView):
    """
    NUEVO: POST /api/cursos/inscribirse/  {"codigo": "ABC-101"}

    Inscribe al alumno autenticado en la clase que tenga ese código.
    Escribir el código dos veces no duplica la inscripción.
    """

    serializer_class = CursoSerializer

    def post(self, request):
        usuario = request.user

        # Los docentes y el administrador no se inscriben como alumnos.
        if usuario.is_staff or es_docente(usuario):
            return Response(
                {"error": "Solo los alumnos pueden inscribirse con un código."},
                status=403,
            )

        codigo = str(request.data.get("codigo", "")).strip()

        if not codigo:
            return Response(
                {"error": "Escribe el código de la clase."},
                status=400,
            )

        curso = Curso.objects.filter(codigo__iexact=codigo).first()

        if curso is None:
            return Response(
                {"error": "No existe una clase con ese código."},
                status=404,
            )

        ya_inscrito = curso.alumnos.filter(pk=usuario.pk).exists()

        if not ya_inscrito:
            curso.alumnos.add(usuario)

        return Response(
            {
                "ya_inscrito": ya_inscrito,
                "curso": self.get_serializer(curso).data,
            },
            status=200 if ya_inscrito else 201,
        )


class IntegrantesCursoView(APIView):
    """
    NUEVO: GET /api/cursos/<id>/integrantes/

    Solo el docente que imparte la clase puede consultar sus integrantes.
    """

    def get(self, request, pk):
        if not es_docente(request.user):
            return Response(
                {"error": "Solo los docentes pueden consultar los integrantes."},
                status=403,
            )

        curso = get_object_or_404(
            Curso.objects.select_related("docente"),
            pk=pk,
            docente=request.user,
        )

        return Response(datos_integrantes(curso))


# ==========================================================================
# NUEVO: DETALLE DE UN MATERIAL DE APOYO
#
# GET /api/apoyo/<id>/  (alumnos y docentes autenticados)
# ==========================================================================


class DetalleApoyoView(IdiomaMixin, RetrieveAPIView):
    serializer_class = RecursoApoyoSerializer
    queryset = RecursoApoyo.objects.select_related("materia")
