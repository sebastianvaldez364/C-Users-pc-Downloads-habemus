
import logging  # NUEVO
from datetime import datetime
from decimal import Decimal, InvalidOperation
from pathlib import Path

from django.shortcuts import get_object_or_404
from django.utils import timezone

from rest_framework import status
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.generics import ListCreateAPIView, RetrieveUpdateDestroyAPIView
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from cursos.utils import IdiomaMixin
from cursos.views import es_docente

from .models import Tarea, EntregaTarea, Notificacion  # NUEVO: Notificacion
from .serializers import (  # NUEVO: NotificacionSerializer
    TareaSerializer,
    EntregaTareaSerializer,
    NotificacionSerializer,
)


class ListaTareasView(IdiomaMixin, ListCreateAPIView):
    serializer_class = TareaSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        tareas = Tarea.objects.select_related(
            "materia"
        ).order_by("fecha_entrega", "hora_entrega")

        if es_docente(self.request.user):
            tareas = tareas.filter(
                materia__docente=self.request.user
            )
        else:
            tareas = tareas.filter(
                materia__alumnos=self.request.user
            )

        curso = self.request.query_params.get("curso")

        if curso and curso.isdigit():
            tareas = tareas.filter(materia_id=int(curso))

        return tareas.distinct()

    def perform_create(self, serializer):
        if not es_docente(self.request.user):
            raise PermissionDenied(
                "Solo los docentes pueden crear tareas."
            )

        materia = serializer.validated_data.get("materia")

        if not materia:
            raise ValidationError({
                "materia": "Debes seleccionar una materia."
            })

        if materia.docente_id != self.request.user.id:
            raise PermissionDenied(
                "No puedes crear tareas en esta materia."
            )

        tarea = serializer.save()

        # NUEVO: avisa a los alumnos y confirma al docente que la publicó.
        notificar_nueva_tarea(tarea, self.request.user)


class DetalleTareaView(IdiomaMixin, RetrieveUpdateDestroyAPIView):
    serializer_class = TareaSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        if es_docente(self.request.user):
            return Tarea.objects.select_related(
                "materia"
            ).filter(
                materia__docente=self.request.user
            )

        return Tarea.objects.select_related(
            "materia"
        ).filter(
            materia__alumnos=self.request.user
        )

    def perform_update(self, serializer):
        if not es_docente(self.request.user):
            raise PermissionDenied(
                "Solo los docentes pueden editar tareas."
            )

        tarea = self.get_object()
        materia = serializer.validated_data.get(
            "materia",
            tarea.materia
        )

        if not materia or materia.docente_id != self.request.user.id:
            raise PermissionDenied(
                "No puedes asignar tareas a esta materia."
            )

        serializer.save()

    def perform_destroy(self, instance):
        if not es_docente(self.request.user):
            raise PermissionDenied(
                "Solo los docentes pueden eliminar tareas."
            )

        instance.delete()


class EntregaTareaView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def get(self, request, pk):
        tarea = get_object_or_404(Tarea, pk=pk)

        if es_docente(request.user):
            if not tarea.materia or tarea.materia.docente_id != request.user.id:
                return Response(
                    {"error": "No tienes permiso para consultar esta tarea."},
                    status=status.HTTP_403_FORBIDDEN
                )

            return Response(
                {"error": "Consulta las entregas desde la vista del docente."},
                status=status.HTTP_403_FORBIDDEN
            )

        if not tarea.materia or not tarea.materia.alumnos.filter(
            id=request.user.id
        ).exists():
            return Response(
                {"error": "No tienes acceso a esta tarea."},
                status=status.HTTP_403_FORBIDDEN
            )

        entrega = EntregaTarea.objects.filter(
            tarea=tarea,
            alumno=request.user
        ).first()

        if not entrega:
            return Response(
                {"entrega": None},
                status=status.HTTP_200_OK
            )

        return Response(
            EntregaTareaSerializer(
                entrega,
                context={"request": request}
            ).data
        )

    def post(self, request, pk):
        tarea = get_object_or_404(Tarea, pk=pk)

        if es_docente(request.user):
            return Response(
                {"error": "Los docentes no pueden entregar tareas como alumnos."},
                status=status.HTTP_403_FORBIDDEN
            )

        if not tarea.materia or not tarea.materia.alumnos.filter(
            id=request.user.id
        ).exists():
            return Response(
                {"error": "No tienes acceso a esta tarea."},
                status=status.HTTP_403_FORBIDDEN
            )

        archivo = request.FILES.get("archivo")

        if not archivo:
            return Response(
                {"error": "Debes seleccionar un archivo."},
                status=status.HTTP_400_BAD_REQUEST
            )

        extensiones = [
            ".pdf", ".doc", ".docx", ".ppt", ".pptx",
            ".jpg", ".jpeg", ".png", ".txt", ".zip"
        ]

        extension = Path(archivo.name).suffix.lower()

        if extension not in extensiones:
            return Response(
                {"error": "Tipo de archivo no permitido."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if archivo.size > 15 * 1024 * 1024:
            return Response(
                {"error": "El archivo no puede superar los 15 MB."},
                status=status.HTTP_400_BAD_REQUEST
            )

        fecha_limite = timezone.make_aware(
            datetime.combine(
                tarea.fecha_entrega,
                tarea.hora_entrega
            ),
            timezone.get_current_timezone()
        )

        estado = (
            "atrasada"
            if timezone.now() > fecha_limite
            else "entregada"
        )

        entrega = EntregaTarea.objects.filter(
            tarea=tarea,
            alumno=request.user
        ).first()

        archivo_anterior = None

        if entrega:
            # Una entrega calificada queda cerrada para evitar perder la nota.
            if entrega.estado == "calificada":
                return Response(
                    {"error": "La actividad ya fue calificada y no puede reemplazarse."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            if entrega.archivo:
                archivo_anterior = entrega.archivo.name

            entrega.archivo = archivo
            entrega.estado = estado
            entrega.calificacion = None
            entrega.comentarios = ""
            entrega.fecha_calificacion = None
            entrega.save()
        else:
            entrega = EntregaTarea.objects.create(
                tarea=tarea,
                alumno=request.user,
                archivo=archivo,
                estado=estado
            )

        if archivo_anterior:
            entrega.archivo.storage.delete(archivo_anterior)

        return Response(
            EntregaTareaSerializer(
                entrega,
                context={"request": request}
            ).data,
            status=status.HTTP_200_OK
        )


    def delete(self, request, pk):
        """Permite al alumno cancelar su entrega antes de recibir calificación."""
        tarea = get_object_or_404(Tarea, pk=pk)

        if es_docente(request.user):
            return Response(
                {"error": "Los docentes no pueden cancelar entregas de alumnos."},
                status=status.HTTP_403_FORBIDDEN
            )

        if not tarea.materia or not tarea.materia.alumnos.filter(
            id=request.user.id
        ).exists():
            return Response(
                {"error": "No tienes acceso a esta tarea."},
                status=status.HTTP_403_FORBIDDEN
            )

        entrega = EntregaTarea.objects.filter(
            tarea=tarea,
            alumno=request.user
        ).first()

        if not entrega:
            return Response(
                {"error": "No existe una entrega para cancelar."},
                status=status.HTTP_404_NOT_FOUND
            )

        if entrega.estado == "calificada":
            return Response(
                {"error": "No puedes cancelar una entrega que ya fue calificada."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Primero se elimina el archivo físico y después el registro de la entrega.
        if entrega.archivo:
            entrega.archivo.delete(save=False)

        entrega.delete()
        return Response(
            {"mensaje": "La entrega fue cancelada correctamente."},
            status=status.HTTP_200_OK
        )


class ListaEntregasTareaView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        tarea = get_object_or_404(
            Tarea.objects.select_related("materia"),
            pk=pk
        )

        if not es_docente(request.user):
            return Response(
                {"error": "Solo los docentes pueden consultar las entregas."},
                status=status.HTTP_403_FORBIDDEN
            )

        if not tarea.materia or tarea.materia.docente_id != request.user.id:
            return Response(
                {"error": "No tienes permiso para consultar estas entregas."},
                status=status.HTTP_403_FORBIDDEN
            )

        alumnos = tarea.materia.alumnos.all().order_by(
            "first_name",
            "last_name",
            "username"
        )

        entregas = EntregaTarea.objects.filter(
            tarea=tarea
        ).select_related("alumno")

        entregas_por_alumno = {
            entrega.alumno_id: entrega
            for entrega in entregas
        }

        resultado = []

        for alumno in alumnos:
            entrega = entregas_por_alumno.get(alumno.id)

            resultado.append({
                "alumno": {
                    "id": alumno.id,
                    "username": alumno.username,
                    "nombre": alumno.get_full_name() or alumno.username
                },
                "estado": entrega.estado if entrega else "pendiente",
                "entrega": (
                    EntregaTareaSerializer(
                        entrega,
                        context={"request": request}
                    ).data
                    if entrega else None
                )
            })

        return Response(resultado)


class CalificarEntregaView(APIView):
    permission_classes = [IsAuthenticated]

    def patch(self, request, pk):
        entrega = get_object_or_404(
            EntregaTarea.objects.select_related("tarea__materia"),
            pk=pk
        )

        if not es_docente(request.user):
            return Response(
                {"error": "Solo los docentes pueden calificar."},
                status=status.HTTP_403_FORBIDDEN
            )

        if (
            not entrega.tarea.materia
            or entrega.tarea.materia.docente_id != request.user.id
        ):
            return Response(
                {"error": "No tienes permiso para calificar esta entrega."},
                status=status.HTTP_403_FORBIDDEN
            )

        try:
            calificacion = Decimal(
                str(request.data.get("calificacion"))
            )
        except (InvalidOperation, TypeError, ValueError):
            return Response(
                {"error": "Ingresa una calificación válida."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if (
            not calificacion.is_finite()
            or calificacion < 1
            or calificacion > 10
        ):
            return Response(
                {"error": "La calificación debe estar entre 1 y 10."},
                status=status.HTTP_400_BAD_REQUEST
            )

        entrega.calificacion = calificacion
        entrega.comentarios = request.data.get("comentarios", "")
        entrega.estado = "calificada"
        entrega.fecha_calificacion = timezone.now()
        entrega.save()

        return Response(
            EntregaTareaSerializer(
                entrega,
                context={"request": request}
            ).data
        )


# ==========================================================================
# NUEVO: NOTIFICACIONES DE TAREAS NUEVAS
#
# - Cuando un docente crea una tarea (ListaTareasView.perform_create):
#     * cada alumno inscrito en la materia recibe "nueva_tarea";
#     * el docente que la subió recibe "tarea_publicada".
# - Si algo falla al crear los avisos, la tarea se guarda igual.
# ==========================================================================

registro = logging.getLogger(__name__)


def notificar_nueva_tarea(tarea, docente):
    """NUEVO: crea los avisos de una tarea recién publicada."""
    try:
        alumnos = tarea.materia.alumnos.all() if tarea.materia_id else []

        avisos = [
            Notificacion(
                usuario=alumno,
                tipo="nueva_tarea",
                tarea=tarea,
                titulo=tarea.titulo,
                curso=tarea.curso,
                fecha_entrega=tarea.fecha_entrega,
            )
            for alumno in alumnos
            if alumno.pk != docente.pk
        ]

        # El docente ve cuántos alumnos fueron avisados.
        avisos.append(
            Notificacion(
                usuario=docente,
                tipo="tarea_publicada",
                tarea=tarea,
                titulo=tarea.titulo,
                curso=tarea.curso,
                fecha_entrega=tarea.fecha_entrega,
                alumnos=len(avisos),
            )
        )

        Notificacion.objects.bulk_create(avisos)
    except Exception:
        registro.exception(
            "No se pudieron crear las notificaciones de la tarea %s",
            tarea.pk,
        )


class ListaNotificacionesView(APIView):
    """NUEVO: GET /api/tareas/notificaciones/ -> avisos del usuario."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        avisos = Notificacion.objects.filter(usuario=request.user)

        return Response({
            "no_leidas": avisos.filter(leida=False).count(),
            "resultados": NotificacionSerializer(avisos[:30], many=True).data,
        })


class LeerNotificacionView(APIView):
    """NUEVO: POST /api/tareas/notificaciones/<id>/leer/"""

    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        aviso = get_object_or_404(
            Notificacion,
            pk=pk,
            usuario=request.user,
        )

        if not aviso.leida:
            aviso.leida = True
            aviso.save(update_fields=["leida"])

        return Response(NotificacionSerializer(aviso).data)


class LeerTodasNotificacionesView(APIView):
    """NUEVO: POST /api/tareas/notificaciones/leer-todas/"""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        marcadas = Notificacion.objects.filter(
            usuario=request.user,
            leida=False,
        ).update(leida=True)

        return Response({"marcadas": marcadas})
