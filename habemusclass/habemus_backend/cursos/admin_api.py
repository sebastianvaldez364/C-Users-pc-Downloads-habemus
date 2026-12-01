"""Endpoints exclusivos para administrar docentes y materias desde React."""

from django.contrib.auth.models import Group
from django.contrib.auth import get_user_model  # NUEVO
from django.db import transaction  # NUEVO
from django.shortcuts import get_object_or_404
from rest_framework import serializers, status
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Curso, SolicitudDocente
from .views import datos_integrantes, datos_persona  # NUEVO


class MateriaAdminSerializer(serializers.ModelSerializer):
    """Campos que el administrador puede capturar al crear una materia."""

    class Meta:
        model = Curso
        fields = [
            "id", "codigo", "nombre", "profesor", "descripcion",
            "modalidad", "aula", "color", "docente",
        ]
        read_only_fields = ["id", "docente"]


class SolicitudesDocenteAdminView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        solicitudes = SolicitudDocente.objects.select_related("usuario")
        resultado = [
            {
                "id": solicitud.id,
                "estado": solicitud.estado,
                "creada": solicitud.creada,
                "usuario": {
                    "id": solicitud.usuario_id,
                    "nombre": solicitud.usuario.get_full_name(),
                    "email": solicitud.usuario.email,
                    "username": solicitud.usuario.username,
                },
            }
            for solicitud in solicitudes
        ]
        return Response(resultado)


class AprobarDocenteAdminView(APIView):
    permission_classes = [IsAdminUser]

    def post(self, request, pk):
        solicitud = get_object_or_404(
            SolicitudDocente.objects.select_related("usuario"),
            pk=pk,
            estado="pendiente",
        )
        materia_id = request.data.get("materia_id")

        if not materia_id:
            return Response(
                {"error": "Selecciona una materia para asignar al docente."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        materia = get_object_or_404(Curso, pk=materia_id)

        if materia.docente_id and materia.docente_id != solicitud.usuario_id:
            return Response(
                {"error": "Esta materia ya tiene un docente asignado."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Al aprobar, el usuario se activa y recibe el grupo de docentes.
        grupo, _ = Group.objects.get_or_create(name="Docentes")
        solicitud.usuario.groups.add(grupo)
        solicitud.usuario.is_active = True
        solicitud.usuario.save(update_fields=["is_active"])

        # La materia queda vinculada al docente aprobado.
        materia.docente = solicitud.usuario
        materia.profesor = solicitud.usuario.get_full_name() or solicitud.usuario.username
        materia.save(update_fields=["docente", "profesor"])

        solicitud.estado = "aprobada"
        solicitud.save(update_fields=["estado", "actualizada"])

        return Response({"mensaje": "Docente aprobado y materia asignada."})


class RechazarDocenteAdminView(APIView):
    permission_classes = [IsAdminUser]

    def post(self, request, pk):
        solicitud = get_object_or_404(
            SolicitudDocente.objects.select_related("usuario"),
            pk=pk,
            estado="pendiente",
        )

        # El usuario permanece inactivo y no puede iniciar sesión.
        solicitud.estado = "rechazada"
        solicitud.usuario.is_active = False
        solicitud.usuario.save(update_fields=["is_active"])
        solicitud.save(update_fields=["estado", "actualizada"])

        return Response({"mensaje": "Solicitud rechazada."})


class MateriasAdminView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        materias = Curso.objects.select_related("docente").all()
        resultado = [
            {
                "id": materia.id,
                "codigo": materia.codigo,
                "nombre": materia.nombre,
                "profesor": materia.profesor,
                "docente": materia.docente.get_full_name() if materia.docente else "",
                "modalidad": materia.modalidad,
            }
            for materia in materias
        ]
        return Response(resultado)

    def post(self, request):
        serializer = MateriaAdminSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        materia = serializer.save()
        return Response(
            MateriaAdminSerializer(materia).data,
            status=status.HTTP_201_CREATED,
        )


class EliminarMateriaAdminView(APIView):
    permission_classes = [IsAdminUser]

    def delete(self, request, pk):
        materia = get_object_or_404(Curso, pk=pk)
        materia.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


# ==========================================================================
# NUEVO: GESTIÓN DE CLASES E INTEGRANTES (solo administrador)
#
# Reglas que se cumplen aquí:
# - Una clase solo puede tener un docente activo (Curso.docente).
# - Dar de baja a un docente solo lo desvincula de la clase: su cuenta, su
#   grupo "Docentes" y su solicitud aprobada permanecen intactos.
# - Un docente aprobado puede recibir otra clase sin una nueva solicitud.
# - El administrador controla a los alumnos de cada clase.
# ==========================================================================

Usuario = get_user_model()


def _docente_aprobado(pk):
    """NUEVO: devuelve el docente aprobado y activo, o None."""
    try:
        pk = int(pk)
    except (TypeError, ValueError):
        return None

    return Usuario.objects.filter(
        pk=pk,
        groups__name="Docentes",
        is_active=True,
        is_staff=False,
    ).first()


class DocentesAdminView(APIView):
    """NUEVO: GET /api/cursos/admin/docentes/ -> docentes aprobados y sus clases."""

    permission_classes = [IsAdminUser]

    def get(self, request):
        docentes = (
            Usuario.objects.filter(
                groups__name="Docentes",
                is_active=True,
                is_staff=False,
            )
            .prefetch_related("materias_impartidas")
            .order_by("first_name", "last_name", "username")
            .distinct()
        )

        resultado = []

        for docente in docentes:
            datos = datos_persona(docente)
            datos["materias"] = [
                {"id": materia.id, "nombre": materia.nombre, "codigo": materia.codigo}
                for materia in docente.materias_impartidas.all()
            ]
            resultado.append(datos)

        return Response(resultado)


class DocenteMateriaAdminView(APIView):
    """
    NUEVO: /api/cursos/admin/materias/<id>/docente/

    POST   {"docente_id": 5} asigna un docente aprobado a la clase.
    DELETE da de baja al docente de la clase (la cuenta NO se elimina).
    """

    permission_classes = [IsAdminUser]

    def post(self, request, pk):
        docente = _docente_aprobado(request.data.get("docente_id"))

        if docente is None:
            return Response(
                {"error": "Selecciona un docente aprobado."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            materia = get_object_or_404(Curso.objects.select_for_update(), pk=pk)

            # Una clase no puede tener dos docentes activos.
            if materia.docente_id and materia.docente_id != docente.id:
                return Response(
                    {
                        "error": (
                            "Esta clase ya tiene un docente activo. "
                            "Primero da de baja al docente actual."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            materia.docente = docente
            materia.profesor = docente.get_full_name() or docente.username
            materia.save(update_fields=["docente", "profesor"])

        return Response({"mensaje": "Docente asignado a la clase."})

    def delete(self, request, pk):
        materia = get_object_or_404(Curso, pk=pk)

        if not materia.docente_id:
            return Response(
                {"error": "Esta clase no tiene un docente asignado."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Solo se quita la relación con la clase. La cuenta, el grupo
        # "Docentes" y la solicitud aprobada no se tocan.
        materia.docente = None
        materia.profesor = "Por asignar"
        materia.save(update_fields=["docente", "profesor"])

        return Response(
            {"mensaje": "El docente fue dado de baja de la clase. Su cuenta sigue activa."}
        )


class IntegrantesMateriaAdminView(APIView):
    """
    NUEVO: /api/cursos/admin/materias/<id>/integrantes/

    GET  lista al docente y a los alumnos de la clase.
    POST {"identificador": "correo o usuario"} agrega un alumno a la clase.
    """

    permission_classes = [IsAdminUser]

    def get(self, request, pk):
        materia = get_object_or_404(Curso.objects.select_related("docente"), pk=pk)
        return Response(datos_integrantes(materia))

    def post(self, request, pk):
        materia = get_object_or_404(Curso.objects.select_related("docente"), pk=pk)
        identificador = str(request.data.get("identificador", "")).strip()

        if not identificador:
            return Response(
                {"error": "Escribe el correo o el usuario del alumno."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        alumno = (
            Usuario.objects.filter(email__iexact=identificador).first()
            or Usuario.objects.filter(username__iexact=identificador).first()
        )

        if alumno is None:
            return Response(
                {"error": "No existe una cuenta con ese correo o usuario."},
                status=status.HTTP_404_NOT_FOUND,
            )

        es_docente_cuenta = alumno.groups.filter(name="Docentes").exists()

        if alumno.is_staff or es_docente_cuenta or not alumno.is_active:
            return Response(
                {"error": "Solo se pueden agregar cuentas de alumnos activas."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        materia.alumnos.add(alumno)
        return Response(datos_integrantes(materia), status=status.HTTP_201_CREATED)


class QuitarAlumnoMateriaAdminView(APIView):
    """NUEVO: DELETE /api/cursos/admin/materias/<id>/alumnos/<alumno_id>/"""

    permission_classes = [IsAdminUser]

    def delete(self, request, pk, alumno_id):
        materia = get_object_or_404(Curso, pk=pk)
        alumno = get_object_or_404(materia.alumnos, pk=alumno_id)

        # Solo se quita de la clase; la cuenta y sus entregas no se eliminan.
        materia.alumnos.remove(alumno)

        return Response({"mensaje": "El alumno ya no pertenece a esta clase."})
