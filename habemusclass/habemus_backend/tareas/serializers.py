from rest_framework import serializers
from .models import Tarea, EntregaTarea, Notificacion  # NUEVO: Notificacion

from cursos.utils import traducir

from .models import Tarea


class TareaSerializer(serializers.ModelSerializer):
    """
    Convierte los objetos Tarea de Django a JSON
    para que puedan ser utilizados por React.

    El campo curso devuelve el nombre de la materia en el
    idioma solicitado por el frontend (?lang=es o ?lang=en).
    """

    curso = serializers.SerializerMethodField()

    class Meta:
        model = Tarea

        fields = [
            'id',
            'titulo',
            'curso',
            'materia',
            'fecha_entrega',
            'hora_entrega',
            'descripcion',
            'instrucciones',
            'color',
        ]

    def get_curso(self, tarea):
        """
        Si la tarea está ligada a una materia se devuelve su
        nombre traducido. En caso contrario se usa el texto
        guardado en la tarea.
        """
        if tarea.materia_id:
            return traducir(
                tarea.materia,
                'nombre',
                self.context.get('idioma', 'es')
            )

        return tarea.curso
class EntregaTareaSerializer(serializers.ModelSerializer):

    alumno_nombre = serializers.CharField(
        source="alumno.username",
        read_only=True
    )

    class Meta:
        model = EntregaTarea
        fields = [
            "id",
            "tarea",
            "alumno",
            "alumno_nombre",
            "archivo",
            "fecha_envio",
            "estado",
            "calificacion",
            "comentarios",
            "fecha_calificacion",
        ]

        read_only_fields = [
            "id",
            "alumno",
            "fecha_envio",
            "estado",
            "calificacion",
            "comentarios",
            "fecha_calificacion",
        ]



# NUEVO: datos de una notificación para el frontend.
class NotificacionSerializer(serializers.ModelSerializer):

    class Meta:
        model = Notificacion
        fields = [
            "id",
            "tipo",
            "tarea",
            "titulo",
            "curso",
            "fecha_entrega",
            "alumnos",
            "leida",
            "creada",
        ]
        read_only_fields = fields
