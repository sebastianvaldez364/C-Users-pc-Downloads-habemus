from django.contrib import admin
from .models import Notificacion, Tarea  # NUEVO: Notificacion


@admin.register(Tarea)
class TareaAdmin(admin.ModelAdmin):
    """
    Permite administrar las tareas desde
    el panel administrativo de Django.
    """

    list_display = ('titulo', 'materia', 'fecha_entrega', 'hora_entrega')
    list_filter = ('materia',)


# NUEVO: consulta de notificaciones desde el panel de Django.
@admin.register(Notificacion)
class NotificacionAdmin(admin.ModelAdmin):
    list_display = ('usuario', 'tipo', 'titulo', 'leida', 'creada')
    list_filter = ('tipo', 'leida')
    search_fields = ('titulo', 'usuario__username')
