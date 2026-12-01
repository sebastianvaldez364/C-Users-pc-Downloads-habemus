# NUEVO: crea la tabla de notificaciones de tareas nuevas.
import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("tareas", "0004_entregatarea"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name="Notificacion",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True,
                        primary_key=True,
                        serialize=False,
                        verbose_name="ID",
                    ),
                ),
                (
                    "tipo",
                    models.CharField(
                        choices=[
                            ("nueva_tarea", "Nueva tarea para el alumno"),
                            ("tarea_publicada", "Tarea publicada por el docente"),
                        ],
                        max_length=20,
                    ),
                ),
                ("titulo", models.CharField(max_length=200)),
                ("curso", models.CharField(blank=True, max_length=150)),
                ("fecha_entrega", models.DateField(blank=True, null=True)),
                ("alumnos", models.PositiveIntegerField(default=0)),
                ("leida", models.BooleanField(default=False)),
                ("creada", models.DateTimeField(auto_now_add=True)),
                (
                    "tarea",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="notificaciones",
                        to="tareas.tarea",
                    ),
                ),
                (
                    "usuario",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="notificaciones",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
            ],
            options={
                "verbose_name_plural": "notificaciones",
                "ordering": ["-creada"],
            },
        ),
    ]
