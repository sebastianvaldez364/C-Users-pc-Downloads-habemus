from datetime import date, time

from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient

from cursos.models import Curso

from .models import Tarea


Usuario = get_user_model()


class ApiTareasTests(TestCase):
    """Pruebas básicas de la API de tareas con un alumno inscrito."""

    def setUp(self):
        self.client = APIClient()
        self.usuario = Usuario.objects.create_user(
            username="alumno_tareas_test",
            password="PruebaSegura!2026",
        )
        self.curso = Curso.objects.first()
        self.curso.alumnos.add(self.usuario)
        self.client.force_authenticate(user=self.usuario)

        self.tarea = Tarea.objects.create(
            titulo="Tarea de prueba",
            materia=self.curso,
            fecha_entrega=date(2026, 12, 1),
            hora_entrega=time(23, 59),
            descripcion="Descripción",
            instrucciones="Paso 1\nPaso 2",
        )

    def test_guarda_el_nombre_del_curso(self):
        self.assertEqual(self.tarea.curso, self.curso.nombre)

    def test_detalle_de_tarea(self):
        respuesta = self.client.get(
            reverse("detalle-tarea", args=[self.tarea.pk])
        )

        self.assertEqual(respuesta.status_code, 200)
        self.assertEqual(respuesta.json()["titulo"], "Tarea de prueba")

    def test_filtra_por_curso(self):
        respuesta = self.client.get(
            reverse("lista-tareas") + f"?curso={self.curso.pk}"
        )

        self.assertEqual(respuesta.status_code, 200)

        for tarea in respuesta.json():
            self.assertEqual(tarea["materia"], self.curso.pk)
