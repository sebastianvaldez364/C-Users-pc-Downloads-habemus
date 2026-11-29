# Migración que agrega el flujo de aprobación de docentes.
from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ("cursos", "0003_merge_20261109_1000"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name="SolicitudDocente",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("estado", models.CharField(
                    choices=[
                        ("pendiente", "Pendiente"),
                        ("aprobada", "Aprobada"),
                        ("rechazada", "Rechazada"),
                    ],
                    default="pendiente",
                    max_length=15,
                )),
                ("creada", models.DateTimeField(auto_now_add=True)),
                ("actualizada", models.DateTimeField(auto_now=True)),
                ("usuario", models.OneToOneField(
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name="solicitud_docente",
                    to=settings.AUTH_USER_MODEL,
                )),
            ],
            options={"ordering": ["-creada"]},
        ),
    ]
}
