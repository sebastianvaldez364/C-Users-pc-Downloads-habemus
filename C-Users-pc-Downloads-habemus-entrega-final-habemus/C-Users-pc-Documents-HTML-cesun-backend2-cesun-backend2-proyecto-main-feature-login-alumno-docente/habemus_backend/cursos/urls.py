from django.urls import path

from .admin_api import (
    AprobarDocenteAdminView,
    EliminarMateriaAdminView,
    MateriasAdminView,
    RechazarDocenteAdminView,
    SolicitudesDocenteAdminView,
)
from .views import DetalleCursoView, ListaCursosView


urlpatterns = [
    # Endpoints administrativos protegidos para gestionar la plataforma.
    path("admin/solicitudes/", SolicitudesDocenteAdminView.as_view(), name="admin-solicitudes-docentes"),
    path("admin/solicitudes/<int:pk>/aprobar/", AprobarDocenteAdminView.as_view(), name="admin-aprobar-docente"),
    path("admin/solicitudes/<int:pk>/rechazar/", RechazarDocenteAdminView.as_view(), name="admin-rechazar-docente"),
    path("admin/materias/", MateriasAdminView.as_view(), name="admin-materias"),
    path("admin/materias/<int:pk>/", EliminarMateriaAdminView.as_view(), name="admin-eliminar-materia"),

    # GET /api/cursos/ devuelve las materias del usuario autenticado.
    path("", ListaCursosView.as_view(), name="lista-cursos"),

    # GET /api/cursos/1/ devuelve la página completa de una materia.
    path("<int:pk>/", DetalleCursoView.as_view(), name="detalle-curso"),
]
