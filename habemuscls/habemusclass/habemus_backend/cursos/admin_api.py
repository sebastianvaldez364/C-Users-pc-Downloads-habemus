"""Endpoints exclusivos para administrar docentes y materias desde React."""

from django.contrib.auth.models import Group
from django.shortcuts import get_object_or_404
from rest_framework import serializers, status
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Curso, SolicitudDocente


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
