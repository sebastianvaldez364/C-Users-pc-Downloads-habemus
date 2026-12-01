from django.db import models
from django.conf import settings


class Tarea(models.Model):
    """
    Representa una actividad asignada a un estudiante
    dentro de Habemus Classroom.

    La tarea pertenece a una materia (campo materia).
    El campo curso conserva el nombre de la materia como texto
    para las tareas que se registraron antes de existir el
    modelo Curso.
    """

    titulo = models.CharField(max_length=200)

    # Materia a la que pertenece la tarea.
    materia = models.ForeignKey(
        "cursos.Curso",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="tareas",
    )

    # Nombre de la materia en texto.
    # Se completa automáticamente cuando se elige una materia.
    curso = models.CharField(
        max_length=150,
        blank=True
    )

    fecha_entrega = models.DateField()

    hora_entrega = models.TimeField()

    descripcion = models.TextField()

    instrucciones = models.TextField()

    color = models.CharField(
        max_length=20,
        default="azul"
    )

    def save(self, *args, **kwargs):
        """
        Mantiene sincronizados el nombre del curso y
        la materia elegida en el administrador.
        """
        if self.materia_id:
            self.curso = self.materia.nombre

        super().save(*args, **kwargs)

    def __str__(self):
        """
        Representación legible de la tarea dentro
        del administrador de Django.
        """
        return self.titulo


class EntregaTarea(models.Model):

    ESTADOS = [
        ("entregada", "Entregada"),
        ("atrasada", "Entregada fuera de tiempo"),
        ("calificada", "Calificada"),
    ]

    tarea = models.ForeignKey(
        Tarea,
        on_delete=models.CASCADE,
        related_name="entregas"
    )

    alumno = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="entregas_tareas"
    )

    archivo = models.FileField(
        upload_to="entregas/%Y/%m/"
    )

    fecha_envio = models.DateTimeField(auto_now=True)

    estado = models.CharField(
        max_length=20,
        choices=ESTADOS,
        default="entregada"
    )

    calificacion = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        null=True,
        blank=True
    )

    comentarios = models.TextField(blank=True)

    fecha_calificacion = models.DateTimeField(
        null=True,
        blank=True
    )

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["tarea", "alumno"],
                name="una_entrega_por_alumno_tarea"
            )
        ]

    def __str__(self):
        return self.tarea.titulo + " - " + self.alumno.username


class Notificacion(models.Model):
    """
    NUEVO: aviso para un usuario cuando se publica una tarea nueva.

    - "nueva_tarea": le llega a cada alumno inscrito en la materia.
    - "tarea_publicada": le llega al docente que subió la tarea.

    Se guardan el título, la materia y la fecha como copia para que el
    aviso se siga entendiendo aunque la tarea se elimine después.
    """

    TIPOS = [
        ("nueva_tarea", "Nueva tarea para el alumno"),
        ("tarea_publicada", "Tarea publicada por el docente"),
    ]

    usuario = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="notificaciones",
    )

    tipo = models.CharField(max_length=20, choices=TIPOS)

    tarea = models.ForeignKey(
        Tarea,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="notificaciones",
    )

    titulo = models.CharField(max_length=200)

    curso = models.CharField(max_length=150, blank=True)

    fecha_entrega = models.DateField(null=True, blank=True)

    # Cantidad de alumnos avisados (solo se usa en "tarea_publicada").
    alumnos = models.PositiveIntegerField(default=0)

    leida = models.BooleanField(default=False)

    creada = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-creada"]
        verbose_name_plural = "notificaciones"

    def __str__(self):
        return f"{self.usuario} - {self.tipo} - {self.titulo}"
