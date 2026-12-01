from django.urls import path

from .views import DetalleApoyoView, ListaApoyoView  # NUEVO: DetalleApoyoView


urlpatterns = [

    # GET /api/apoyo/
    # Devuelve las clases y cursos de apoyo.
    path(
        "",
        ListaApoyoView.as_view(),
        name="lista-apoyo",
    ),

    # NUEVO: GET /api/apoyo/1/
    # Devuelve un material de apoyo con su descripción completa.
    path(
        "<int:pk>/",
        DetalleApoyoView.as_view(),
        name="detalle-apoyo",
    ),

]
