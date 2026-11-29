from django.urls import path

from .views import (
    DetalleTareaView,
    ListaTareasView,
    EntregaTareaView,
    ListaEntregasTareaView,
    CalificarEntregaView,
)

urlpatterns = [
    path('', ListaTareasView.as_view(), name='lista-tareas'),
    path('<int:pk>/', DetalleTareaView.as_view(), name='detalle-tarea'),

    path(
        '<int:pk>/entregar/',
        EntregaTareaView.as_view(),
        name='entregar-tarea'
    ),

    path(
        '<int:pk>/entregas/',
        ListaEntregasTareaView.as_view(),
        name='lista-entregas-tarea'
    ),

    path(
        'entregas/<int:pk>/calificar/',
        CalificarEntregaView.as_view(),
        name='calificar-entrega'
    ),
]
