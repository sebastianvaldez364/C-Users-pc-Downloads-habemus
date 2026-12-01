# NUEVO: pruebas del material de apoyo clasificado.
#
# Se ejecutan con:  python manage.py test cursos
from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.test import TestCase
from rest_framework.test import APIClient

from .models import RecursoApoyo


Usuario = get_user_model()


class MaterialApoyoTests(TestCase):
    """Alumnos y docentes consultan y abren el material de apoyo."""

    def setUp(self):
        self.client = APIClient()

        self.alumno = Usuario.objects.create_user(
            username="alumno_apoyo", password="Cl4ssroom!2026"
        )
        self.docente = Usuario.objects.create_user(
            username="docente_apoyo", password="Cl4ssroom!2026"
        )
        grupo, _ = Group.objects.get_or_create(name="Docentes")
        self.docente.groups.add(grupo)

        self.libro = RecursoApoyo.objects.create(
            categoria="libros",
            tipo="libro",
            titulo="Biblioteca de prueba",
            descripcion="Resumen del material.",
            url="https://example.com/libros",
        )

    def test_alumno_filtra_por_categoria_libros(self):
        self.client.force_authenticate(user=self.alumno)

        respuesta = self.client.get("/api/apoyo/?categoria=libros")

        self.assertEqual(respuesta.status_code, 200)
        ids = [recurso["id"] for recurso in respuesta.json()]
        self.assertIn(self.libro.id, ids)

        for recurso in respuesta.json():
            self.assertEqual(recurso["categoria"], "libros")

    def test_alumno_y_docente_abren_el_detalle(self):
        for usuario in (self.alumno, self.docente):
            self.client.force_authenticate(user=usuario)

            respuesta = self.client.get(f"/api/apoyo/{self.libro.id}/")

            self.assertEqual(respuesta.status_code, 200)
            self.assertEqual(respuesta.json()["titulo"], "Biblioteca de prueba")
            self.assertEqual(respuesta.json()["url"], "https://example.com/libros")

    def test_detalle_inexistente_devuelve_404(self):
        self.client.force_authenticate(user=self.alumno)

        respuesta = self.client.get("/api/apoyo/999999/")

        self.assertEqual(respuesta.status_code, 404)

    def test_sin_sesion_no_se_puede_consultar(self):
        respuesta = self.client.get(f"/api/apoyo/{self.libro.id}/")

        self.assertEqual(respuesta.status_code, 401)

    def test_los_materiales_antiguos_ya_no_son_clase_o_curso(self):
        tipos = set(RecursoApoyo.objects.values_list("tipo", flat=True))

        self.assertFalse(tipos & {"clase", "curso"})
