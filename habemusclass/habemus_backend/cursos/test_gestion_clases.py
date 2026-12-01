# NUEVO: pruebas de las reglas de gestión de clases e integrantes.
#
# Se ejecutan con:  python manage.py test cursos
from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.test import TestCase
from rest_framework.test import APIClient

from cursos.models import Curso, SolicitudDocente


Usuario = get_user_model()


class GestionClasesTests(TestCase):
    """Comprueba docentes, integrantes e inscripción por código."""

    def setUp(self):
        self.client = APIClient()
        self.password = "Cl4ssroom!2026"
        self.grupo, _ = Group.objects.get_or_create(name="Docentes")

        self.administrador = Usuario.objects.create_superuser(
            username="admin_gestion",
            email="admin_gestion@example.com",
            password=self.password,
        )

        # Docente aprobado: tiene su solicitud en estado "aprobada".
        self.docente = Usuario.objects.create_user(
            username="docente_gestion",
            first_name="Dora",
            last_name="Docente",
            password=self.password,
        )
        self.docente.groups.add(self.grupo)
        self.solicitud = SolicitudDocente.objects.create(
            usuario=self.docente,
            estado="aprobada",
        )

        self.otro_docente = Usuario.objects.create_user(
            username="otro_docente_gestion",
            password=self.password,
        )
        self.otro_docente.groups.add(self.grupo)

        self.alumno = Usuario.objects.create_user(
            username="alumno_gestion",
            email="alumno_gestion@example.com",
            password=self.password,
        )

        self.clase_a = Curso.objects.create(
            codigo="GEST-A1",
            nombre="Clase A de pruebas",
            profesor="Por asignar",
            docente=self.docente,
        )
        self.clase_b = Curso.objects.create(
            codigo="GEST-B1",
            nombre="Clase B de pruebas",
            profesor="Por asignar",
        )

    # ---------- Administrador: docentes ----------

    def test_dar_de_baja_no_elimina_la_cuenta_del_docente(self):
        self.client.force_authenticate(user=self.administrador)

        respuesta = self.client.delete(
            f"/api/cursos/admin/materias/{self.clase_a.id}/docente/"
        )

        self.assertEqual(respuesta.status_code, 200)
        self.clase_a.refresh_from_db()
        self.docente.refresh_from_db()
        self.assertIsNone(self.clase_a.docente)
        self.assertTrue(Usuario.objects.filter(pk=self.docente.pk).exists())
        self.assertTrue(self.docente.is_active)
        self.assertTrue(self.docente.groups.filter(name="Docentes").exists())
        self.assertTrue(
            SolicitudDocente.objects.filter(pk=self.solicitud.pk, estado="aprobada").exists()
        )

    def test_docente_aprobado_recibe_otra_clase_sin_nueva_solicitud(self):
        self.client.force_authenticate(user=self.administrador)

        respuesta = self.client.post(
            f"/api/cursos/admin/materias/{self.clase_b.id}/docente/",
            {"docente_id": self.docente.id},
            format="json",
        )

        self.assertEqual(respuesta.status_code, 200)
        self.clase_b.refresh_from_db()
        self.assertEqual(self.clase_b.docente_id, self.docente.id)
        self.assertEqual(SolicitudDocente.objects.filter(usuario=self.docente).count(), 1)

    def test_una_clase_no_puede_tener_dos_docentes_activos(self):
        self.client.force_authenticate(user=self.administrador)

        respuesta = self.client.post(
            f"/api/cursos/admin/materias/{self.clase_a.id}/docente/",
            {"docente_id": self.otro_docente.id},
            format="json",
        )

        self.assertEqual(respuesta.status_code, 400)
        self.clase_a.refresh_from_db()
        self.assertEqual(self.clase_a.docente_id, self.docente.id)

    def test_no_se_puede_asignar_una_cuenta_que_no_es_docente(self):
        self.client.force_authenticate(user=self.administrador)

        respuesta = self.client.post(
            f"/api/cursos/admin/materias/{self.clase_b.id}/docente/",
            {"docente_id": self.alumno.id},
            format="json",
        )

        self.assertEqual(respuesta.status_code, 400)
        self.clase_b.refresh_from_db()
        self.assertIsNone(self.clase_b.docente)

    def test_lista_de_docentes_aprobados_incluye_sus_clases(self):
        self.client.force_authenticate(user=self.administrador)

        respuesta = self.client.get("/api/cursos/admin/docentes/")

        self.assertEqual(respuesta.status_code, 200)
        docentes = {item["id"]: item for item in respuesta.json()}
        self.assertIn(self.docente.id, docentes)
        self.assertNotIn(self.alumno.id, docentes)
        self.assertEqual(docentes[self.docente.id]["materias"][0]["id"], self.clase_a.id)

    # ---------- Administrador: alumnos ----------

    def test_administrador_agrega_y_quita_alumnos(self):
        self.client.force_authenticate(user=self.administrador)

        agregado = self.client.post(
            f"/api/cursos/admin/materias/{self.clase_b.id}/integrantes/",
            {"identificador": "ALUMNO_GESTION@example.com"},
            format="json",
        )
        self.assertEqual(agregado.status_code, 201)
        self.assertTrue(self.clase_b.alumnos.filter(pk=self.alumno.pk).exists())

        quitado = self.client.delete(
            f"/api/cursos/admin/materias/{self.clase_b.id}/alumnos/{self.alumno.id}/"
        )
        self.assertEqual(quitado.status_code, 200)
        self.assertFalse(self.clase_b.alumnos.filter(pk=self.alumno.pk).exists())
        self.assertTrue(Usuario.objects.filter(pk=self.alumno.pk).exists())

    def test_alumno_no_puede_usar_endpoints_de_administrador(self):
        self.client.force_authenticate(user=self.alumno)

        respuesta = self.client.delete(
            f"/api/cursos/admin/materias/{self.clase_a.id}/docente/"
        )

        self.assertEqual(respuesta.status_code, 403)
        self.clase_a.refresh_from_db()
        self.assertEqual(self.clase_a.docente_id, self.docente.id)

    # ---------- Docente: integrantes ----------

    def test_docente_consulta_integrantes_de_su_clase(self):
        self.clase_a.alumnos.add(self.alumno)
        self.client.force_authenticate(user=self.docente)

        respuesta = self.client.get(f"/api/cursos/{self.clase_a.id}/integrantes/")

        self.assertEqual(respuesta.status_code, 200)
        datos = respuesta.json()
        self.assertEqual(datos["docente"]["id"], self.docente.id)
        self.assertEqual(datos["total_alumnos"], 1)
        self.assertEqual(datos["alumnos"][0]["id"], self.alumno.id)

    def test_docente_no_consulta_integrantes_de_clase_ajena(self):
        self.client.force_authenticate(user=self.otro_docente)

        respuesta = self.client.get(f"/api/cursos/{self.clase_a.id}/integrantes/")

        self.assertEqual(respuesta.status_code, 404)

    def test_alumno_no_consulta_integrantes(self):
        self.clase_a.alumnos.add(self.alumno)
        self.client.force_authenticate(user=self.alumno)

        respuesta = self.client.get(f"/api/cursos/{self.clase_a.id}/integrantes/")

        self.assertEqual(respuesta.status_code, 403)

    # ---------- Alumno: inscripción por código ----------

    def test_alumno_se_inscribe_con_el_codigo(self):
        self.client.force_authenticate(user=self.alumno)

        respuesta = self.client.post(
            "/api/cursos/inscribirse/",
            {"codigo": "gest-b1"},
            format="json",
        )

        self.assertEqual(respuesta.status_code, 201)
        self.assertTrue(self.clase_b.alumnos.filter(pk=self.alumno.pk).exists())

    def test_inscribirse_dos_veces_no_duplica(self):
        self.client.force_authenticate(user=self.alumno)
        datos = {"codigo": "GEST-B1"}

        self.client.post("/api/cursos/inscribirse/", datos, format="json")
        segunda = self.client.post("/api/cursos/inscribirse/", datos, format="json")

        self.assertEqual(segunda.status_code, 200)
        self.assertTrue(segunda.json()["ya_inscrito"])
        self.assertEqual(self.clase_b.alumnos.filter(pk=self.alumno.pk).count(), 1)

    def test_codigo_inexistente_no_inscribe(self):
        self.client.force_authenticate(user=self.alumno)

        respuesta = self.client.post(
            "/api/cursos/inscribirse/",
            {"codigo": "NO-EXISTE"},
            format="json",
        )

        self.assertEqual(respuesta.status_code, 404)

    def test_docente_no_puede_inscribirse_como_alumno(self):
        self.client.force_authenticate(user=self.otro_docente)

        respuesta = self.client.post(
            "/api/cursos/inscribirse/",
            {"codigo": "GEST-B1"},
            format="json",
        )

        self.assertEqual(respuesta.status_code, 403)
        self.assertFalse(self.clase_b.alumnos.filter(pk=self.otro_docente.pk).exists())
