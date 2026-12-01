from django.urls import path

from .views import (
    DetalleTareaView,
    ListaTareasView,
    EntregaTareaView,
    ListaEntregasTareaView,
    CalificarEntregaView,
    ListaNotificacionesView,  # NUEVO
    LeerNotificacionView,  # NUEVO
    LeerTodasNotificacionesView,  # NUEVO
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

    # NUEVO: notificaciones de tareas nuevas.
    path(
        'notificaciones/',
        ListaNotificacionesView.as_view(),
        name='lista-notificaciones'
    ),

    path(
        'notificaciones/leer-todas/',
        LeerTodasNotificacionesView.as_view(),
        name='leer-todas-notificaciones'
    ),

    path(
        'notificaciones/<int:pk>/leer/',
        LeerNotificacionView.as_view(),
        name='leer-notificacion'
    ),
]
