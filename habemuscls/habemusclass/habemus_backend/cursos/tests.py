from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient

from .models import Curso


Usuario = get_user_model()


class ApiCursosTests(TestCase):
    """Pruebas básicas de la API de cursos con autenticación."""

    def setUp(self):
        # Se autentica un alumno y se le asigna una materia de ejemplo.
        self.client = APIClient()
        self.usuario = Usuario.objects.create_user(
            username="alumno_cursos_test",
            password="PruebaSegura!2026",
        )
        self.curso = Curso.objects.first()
        self.curso.alumnos.add(self.usuario)
        self.client.force_authenticate(user=self.usuario)

    def test_lista_de_cursos(self):
        respuesta = self.client.get(reverse("lista-cursos"))

        self.assertEqual(respuesta.status_code, 200)
        self.assertGreater(len(respuesta.json()), 0)

    def test_detalle_de_curso(self):
        respuesta = self.client.get(
            reverse("detalle-curso", args=[self.curso.pk])
        )

        self.assertEqual(respuesta.status_code, 200)
        self.assertIn("materiales", respuesta.json())
        self.assertIn("tareas", respuesta.json())

    def test_idioma_ingles(self):
        respuesta = self.client.get(
            reverse("detalle-curso", args=[self.curso.pk]) + "?lang=en"
        )

        self.assertEqual(respuesta.status_code, 200)

    def test_apoyo_filtra_por_categoria(self):
        respuesta = self.client.get(
            reverse("lista-apoyo") + "?categoria=accesibilidad"
        )

        self.assertEqual(respuesta.status_code, 200)

        for recurso in respuesta.json():
            self.assertEqual(recurso["categoria"], "accesibilidad")
