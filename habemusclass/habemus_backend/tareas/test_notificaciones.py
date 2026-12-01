# NUEVO: pruebas de las notificaciones de tareas nuevas.
#
# Se ejecutan con:  python manage.py test tareas
from datetime import date, time

from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.test import TestCase
from rest_framework.test import APIClient

from cursos.models import Curso

from .models import Notificacion, Tarea


Usuario = get_user_model()


class NotificacionesTareasTests(TestCase):
    """Un docente publica una tarea y se avisa a alumnos y docente."""

    def setUp(self):
        self.client = APIClient()
        self.password = "Cl4ssroom!2026"
        grupo, _ = Group.objects.get_or_create(name="Docentes")

        self.docente = Usuario.objects.create_user(
            username="docente_notif", password=self.password
        )
        self.docente.groups.add(grupo)

        self.alumno_1 = Usuario.objects.create_user(
            username="alumno_notif_1", password=self.password
        )
        self.alumno_2 = Usuario.objects.create_user(
            username="alumno_notif_2", password=self.password
        )
        self.alumno_ajeno = Usuario.objects.create_user(
            username="alumno_notif_ajeno", password=self.password
        )

        self.clase = Curso.objects.create(
            codigo="NOTIF-1",
            nombre="Clase de notificaciones",
            profesor="Docente",
            docente=self.docente,
        )
        self.clase.alumnos.add(self.alumno_1, self.alumno_2)

    def publicar_tarea(self):
        self.client.force_authenticate(user=self.docente)
        return self.client.post(
            "/api/tareas/",
            {
                "titulo": "Práctica de notificaciones",
                "materia": self.clase.id,
                "fecha_entrega": "2026-12-20",
                "hora_entrega": "23:59",
                "descripcion": "Descripción",
                "instrucciones": "Paso 1\nPaso 2",
                "color": "azul",
            },
            format="json",
        )

    def test_publicar_tarea_avisa_a_alumnos_y_docente(self):
        respuesta = self.publicar_tarea()

        self.assertEqual(respuesta.status_code, 201)

        para_alumnos = Notificacion.objects.filter(tipo="nueva_tarea")
        self.assertEqual(para_alumnos.count(), 2)
        self.assertEqual(
            {aviso.usuario_id for aviso in para_alumnos},
            {self.alumno_1.id, self.alumno_2.id},
        )

        confirmacion = Notificacion.objects.get(tipo="tarea_publicada")
        self.assertEqual(confirmacion.usuario_id, self.docente.id)
        self.assertEqual(confirmacion.alumnos, 2)
        self.assertEqual(confirmacion.titulo, "Práctica de notificaciones")

    def test_alumno_de_otra_clase_no_recibe_aviso(self):
        self.publicar_tarea()

        self.assertFalse(
            Notificacion.objects.filter(usuario=self.alumno_ajeno).exists()
        )

    def test_alumno_consulta_sus_notificaciones(self):
        self.publicar_tarea()
        self.client.force_authenticate(user=self.alumno_1)

        respuesta = self.client.get("/api/tareas/notificaciones/")

        self.assertEqual(respuesta.status_code, 200)
        datos = respuesta.json()
        self.assertEqual(datos["no_leidas"], 1)
        self.assertEqual(len(datos["resultados"]), 1)
        self.assertEqual(datos["resultados"][0]["tipo"], "nueva_tarea")
        self.assertEqual(datos["resultados"][0]["curso"], self.clase.nombre)

    def test_marcar_una_notificacion_como_leida(self):
        self.publicar_tarea()
        aviso = Notificacion.objects.get(usuario=self.alumno_1)
        self.client.force_authenticate(user=self.alumno_1)

        respuesta = self.client.post(
            f"/api/tareas/notificaciones/{aviso.id}/leer/"
        )

        self.assertEqual(respuesta.status_code, 200)
        aviso.refresh_from_db()
        self.assertTrue(aviso.leida)

    def test_no_se_puede_leer_el_aviso_de_otra_persona(self):
        self.publicar_tarea()
        aviso = Notificacion.objects.get(usuario=self.alumno_1)
        self.client.force_authenticate(user=self.alumno_2)

        respuesta = self.client.post(
            f"/api/tareas/notificaciones/{aviso.id}/leer/"
        )

        self.assertEqual(respuesta.status_code, 404)
        aviso.refresh_from_db()
        self.assertFalse(aviso.leida)

    def test_marcar_todas_como_leidas(self):
        self.publicar_tarea()
        self.client.force_authenticate(user=self.docente)

        respuesta = self.client.post("/api/tareas/notificaciones/leer-todas/")

        self.assertEqual(respuesta.status_code, 200)
        self.assertEqual(respuesta.json()["marcadas"], 1)
        self.assertFalse(
            Notificacion.objects.filter(usuario=self.docente, leida=False).exists()
        )

    def test_tarea_creada_sin_permiso_no_genera_avisos(self):
        self.client.force_authenticate(user=self.alumno_1)

        respuesta = self.client.post(
            "/api/tareas/",
            {
                "titulo": "No permitida",
                "materia": self.clase.id,
                "fecha_entrega": "2026-12-20",
                "hora_entrega": "23:59",
                "descripcion": "x",
                "instrucciones": "x",
            },
            format="json",
        )

        self.assertEqual(respuesta.status_code, 403)
        self.assertEqual(Notificacion.objects.count(), 0)

    def test_eliminar_la_tarea_conserva_el_aviso(self):
        self.publicar_tarea()
        Tarea.objects.all().delete()

        aviso = Notificacion.objects.get(usuario=self.alumno_1)
        self.assertIsNone(aviso.tarea)
        self.assertEqual(aviso.titulo, "Práctica de notificaciones")
