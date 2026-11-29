from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIClient

from cursos.models import Curso, SolicitudDocente


Usuario = get_user_model()


class RegistroYAdministracionTests(TestCase):
    """Comprueba el registro por rol y las acciones principales del administrador."""

    def setUp(self):
        self.client = APIClient()
        self.password = "Cl4ssroom!2026"

    def registrar(self, rol, email):
        return self.client.post(
            "/api/auth/registro/",
            {
                "nombre": "Persona",
                "apellido": "Prueba",
                "email": email,
                "password": self.password,
                "rol": rol,
            },
            format="json",
        )

    def test_registro_de_alumno_crea_cuenta_activa(self):
        respuesta = self.registrar("alumno", "alumno.prueba@example.com")

        self.assertEqual(respuesta.status_code, 201)
        usuario = Usuario.objects.get(email="alumno.prueba@example.com")
        self.assertTrue(usuario.is_active)
        self.assertIn("token", respuesta.json())
        self.assertEqual(respuesta.json()["usuario"]["rol"], "alumno")

    def test_registro_de_docente_queda_pendiente(self):
        respuesta = self.registrar("docente", "docente.prueba@example.com")

        self.assertEqual(respuesta.status_code, 201)
        usuario = Usuario.objects.get(email="docente.prueba@example.com")
        self.assertFalse(usuario.is_active)
        self.assertTrue(
            SolicitudDocente.objects.filter(
                usuario=usuario,
                estado="pendiente",
            ).exists()
        )
        self.assertNotIn("token", respuesta.json())

    def test_correo_duplicado_no_crea_otra_cuenta(self):
        self.registrar("alumno", "duplicado@example.com")
        respuesta = self.registrar("alumno", "duplicado@example.com")

        self.assertEqual(respuesta.status_code, 400)
        self.assertEqual(
            Usuario.objects.filter(email="duplicado@example.com").count(),
            1,
        )

    def test_administrador_aprueba_docente_y_asigna_materia(self):
        self.registrar("docente", "docente.aprobar@example.com")
        docente = Usuario.objects.get(email="docente.aprobar@example.com")
        solicitud = SolicitudDocente.objects.get(usuario=docente)
        materia = Curso.objects.create(
            codigo="PRUEBA-01",
            nombre="Materia de prueba",
            profesor="Por asignar",
        )
        administrador = Usuario.objects.create_superuser(
            username="admin_pruebas",
            email="admin@example.com",
            password=self.password,
        )
        self.client.force_authenticate(user=administrador)

        respuesta = self.client.post(
            f"/api/cursos/admin/solicitudes/{solicitud.id}/aprobar/",
            {"materia_id": materia.id},
            format="json",
        )

        self.assertEqual(respuesta.status_code, 200)
        docente.refresh_from_db()
        solicitud.refresh_from_db()
        materia.refresh_from_db()
        self.assertTrue(docente.is_active)
        self.assertTrue(docente.groups.filter(name="Docentes").exists())
        self.assertEqual(solicitud.estado, "aprobada")
        self.assertEqual(materia.docente_id, docente.id)

    def test_alumno_no_puede_entrar_al_panel_administrativo(self):
        alumno = Usuario.objects.create_user(
            username="alumno_panel",
            password=self.password,
        )
        self.client.force_authenticate(user=alumno)

        respuesta = self.client.get("/api/cursos/admin/solicitudes/")

        self.assertEqual(respuesta.status_code, 403)
