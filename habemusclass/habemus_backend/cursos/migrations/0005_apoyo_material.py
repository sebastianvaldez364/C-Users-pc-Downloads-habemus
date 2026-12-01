# NUEVO: el apoyo pasa a ser "material de apoyo" clasificado.
#
# - Se agregan las categorías: libros virtuales, videos y otros recursos.
# - "tipo" deja de ser clase/curso y pasa a ser el formato del material.
# - Los materiales que ya existían se conservan (clase/curso -> material).
# - Se agregan 3 enlaces de ejemplo a bibliotecas virtuales; se pueden
#   editar o borrar desde el panel de Django (/admin/).
from django.db import migrations, models


LIBROS = [
    (
        "Project Gutenberg",
        "Project Gutenberg",
        "Biblioteca digital de libros gratuitos de dominio público, en varios idiomas. Útil para lecturas clásicas y de consulta.",
        "Digital library of free public-domain books in many languages. Useful for classic and reference reading.",
        "https://www.gutenberg.org/",
    ),
    (
        "Open Library",
        "Open Library",
        "Catálogo abierto de libros. Muchos se pueden leer o pedir prestados en línea de forma gratuita con una cuenta.",
        "Open catalog of books. Many can be read or borrowed online for free with an account.",
        "https://openlibrary.org/",
    ),
    (
        "Biblioteca Virtual Miguel de Cervantes",
        "Miguel de Cervantes Virtual Library",
        "Biblioteca digital en español con obras literarias, históricas y académicas de acceso libre.",
        "Spanish-language digital library with free-access literary, historical and academic works.",
        "https://www.cervantesvirtual.com/",
    ),
]


def convertir_y_agregar(apps, schema_editor):
    RecursoApoyo = apps.get_model("cursos", "RecursoApoyo")

    # Lo que antes era "clase" o "curso" ahora es simplemente "material".
    RecursoApoyo.objects.filter(tipo__in=["clase", "curso"]).update(tipo="material")

    for orden, (titulo, titulo_en, desc, desc_en, url) in enumerate(LIBROS, start=100):
        RecursoApoyo.objects.get_or_create(
            categoria="libros",
            titulo=titulo,
            defaults={
                "tipo": "libro",
                "titulo_en": titulo_en,
                "descripcion": desc,
                "descripcion_en": desc_en,
                "dirigido_a": "Alumnos y docentes",
                "dirigido_a_en": "Students and teachers",
                "url": url,
                "orden": orden,
            },
        )


def deshacer(apps, schema_editor):
    # No se restaura clase/curso: ya no se distinguen. Solo se quitan los
    # enlaces de ejemplo.
    RecursoApoyo = apps.get_model("cursos", "RecursoApoyo")
    RecursoApoyo.objects.filter(
        categoria="libros",
        titulo__in=[libro[0] for libro in LIBROS],
    ).delete()


class Migration(migrations.Migration):

    dependencies = [
        ("cursos", "0004_solicitud_docente"),
    ]

    operations = [
        migrations.AlterField(
            model_name="recursoapoyo",
            name="categoria",
            field=models.CharField(
                choices=[
                    ("materias", "Temas de materias"),
                    ("accesibilidad", "Ayuda e inclusión (discapacidades)"),
                    ("libros", "Libros virtuales"),
                    ("videos", "Videos y tutoriales"),
                    ("otros", "Otros recursos"),
                ],
                max_length=20,
            ),
        ),
        migrations.AlterField(
            model_name="recursoapoyo",
            name="tipo",
            field=models.CharField(
                choices=[
                    ("material", "Material"),
                    ("pdf", "PDF"),
                    ("video", "Video"),
                    ("enlace", "Enlace"),
                    ("libro", "Libro virtual"),
                ],
                default="material",
                max_length=20,
            ),
        ),
        migrations.RunPython(convertir_y_agregar, deshacer),
    ]
