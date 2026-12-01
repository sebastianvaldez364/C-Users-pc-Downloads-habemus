from django.urls import path

from .admin_api import (
    DocenteMateriaAdminView,  # NUEVO
    DocentesAdminView,  # NUEVO
    IntegrantesMateriaAdminView,  # NUEVO
    QuitarAlumnoMateriaAdminView,  # NUEVO
    AprobarDocenteAdminView,
    EliminarMateriaAdminView,
    MateriasAdminView,
    RechazarDocenteAdminView,
    SolicitudesDocenteAdminView,
)
from .views import DetalleCursoView, InscribirseCursoView, IntegrantesCursoView, ListaCursosView  # NUEVO: se agregaron 2 vistas


urlpatterns = [
    # Endpoints administrativos protegidos para gestionar la plataforma.
    path("admin/solicitudes/", SolicitudesDocenteAdminView.as_view(), name="admin-solicitudes-docentes"),
    path("admin/solicitudes/<int:pk>/aprobar/", AprobarDocenteAdminView.as_view(), name="admin-aprobar-docente"),
    path("admin/solicitudes/<int:pk>/rechazar/", RechazarDocenteAdminView.as_view(), name="admin-rechazar-docente"),
    path("admin/materias/", MateriasAdminView.as_view(), name="admin-materias"),
    path("admin/materias/<int:pk>/", EliminarMateriaAdminView.as_view(), name="admin-eliminar-materia"),

    # NUEVO: gestión de clases e integrantes (solo administrador).
    path("admin/docentes/", DocentesAdminView.as_view(), name="admin-docentes"),
    path("admin/materias/<int:pk>/docente/", DocenteMateriaAdminView.as_view(), name="admin-docente-materia"),
    path("admin/materias/<int:pk>/integrantes/", IntegrantesMateriaAdminView.as_view(), name="admin-integrantes-materia"),
    path("admin/materias/<int:pk>/alumnos/<int:alumno_id>/", QuitarAlumnoMateriaAdminView.as_view(), name="admin-quitar-alumno"),

    # GET /api/cursos/ devuelve las materias del usuario autenticado.
    path("", ListaCursosView.as_view(), name="lista-cursos"),

    # GET /api/cursos/1/ devuelve la página completa de una materia.
    path("<int:pk>/", DetalleCursoView.as_view(), name="detalle-curso"),

    # NUEVO: el alumno se inscribe con el código que da el administrador.
    path("inscribirse/", InscribirseCursoView.as_view(), name="inscribirse-curso"),

    # NUEVO: el docente consulta los integrantes de su propia clase.
    path("<int:pk>/integrantes/", IntegrantesCursoView.as_view(), name="integrantes-curso"),
]
