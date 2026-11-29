from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static


urlpatterns = [

    path('api/auth/', include('habemus_backend.auth_urls')),


    # Panel administrativo de Django.
    path(
        'admin/',
        admin.site.urls
    ),

    # API utilizada por el frontend React.
    path(
        'api/tareas/',
        include('tareas.urls')
    ),

    # Cursos, horarios y materiales de cada materia.
    path(
        'api/cursos/',
        include('cursos.urls')
    ),

    # Clases y cursos de la sección Apoyo.
    path(
        'api/apoyo/',
        include('cursos.urls_apoyo')
    ),

]
if settings.DEBUG:
    urlpatterns += static(
        settings.MEDIA_URL,
        document_root=settings.MEDIA_ROOT
    )