# Habemus Classroom

Plataforma de aula virtual de la materia **Desarrollo de Software Backend II**.

- **Backend:** Django + Django REST Framework (`habemus_backend/`)
- **Frontend:** React + Vite (`habemus-classroom/`)

## Cómo ejecutarlo

Se necesitan dos terminales: una para Django y otra para React.

Requisitos: Python 3.12 o superior y Node.js 20.19+ (o 22+).

### Terminal 1 · Backend

```bash
cd habemus_backend
python -m venv venv

# Windows
venv\Scripts\activate

pip install -r ../requirements.txt
python manage.py migrate
python manage.py runserver
```

La migración `0004_solicitud_docente.py` agrega el registro y el flujo de aprobación de docentes.

### Crear la cuenta de administrador

La cuenta administrativa se crea desde Django, no desde el formulario público de registro:

```bash
python manage.py createsuperuser
```

Usa ese usuario para entrar al formulario de inicio de sesión. El sistema lo enviará al panel de administración.

### Terminal 2 · Frontend

```bash
cd habemus-classroom
npm install
npm run dev
```

Abre <http://localhost:5173>.

## Funciones principales

| Sección | Funcionamiento |
|---|---|
| Registro | Alumnos crean su cuenta y pueden ingresar. Los docentes envían una solicitud pendiente de aprobación. |
| Inicio de sesión | Acepta el nombre de usuario o correo electrónico. |
| Panel de administrador | Aprueba o rechaza solicitudes docentes, asigna una materia y crea o elimina materias. |
| Inicio | Muestra la información académica de la cuenta. |
| Clases y cursos | Muestra las materias asignadas al alumno o docente. |
| Tareas | Los docentes crean, editan y eliminan actividades. |
| Entrega de tareas | El alumno puede enviar un archivo, reemplazarlo o cancelar el envío antes de ser calificado. |
| Revisión docente | El docente consulta entregas y pendientes, asigna una nota de 1 a 10 y agrega comentarios. |
| Apoyo | Muestra recursos de apoyo y accesibilidad. |
| Configuración | Idioma, modo noche y colores para daltonismo. El tema se reinicia al cambiar de cuenta. |

## Flujo de cuentas

1. El alumno se registra y puede iniciar sesión inmediatamente.
2. El docente se registra y su cuenta permanece inactiva.
3. El administrador crea una materia si todavía no existe una disponible.
4. El administrador aprueba la solicitud y asigna una materia.
5. La cuenta docente se activa y aparece en el grupo `Docentes`.
6. Si la solicitud se rechaza, la cuenta permanece inactiva.

## API principal

| Método y ruta | Descripción |
|---|---|
| `POST /api/auth/registro/` | Registra alumnos o crea solicitudes de docente. |
| `POST /api/auth/login/` | Inicia sesión. |
| `GET /api/auth/me/` | Consulta la cuenta autenticada. |
| `POST /api/auth/logout/` | Cierra la sesión. |
| `GET /api/cursos/` | Materias del alumno o docente autenticado. |
| `GET /api/cursos/admin/solicitudes/` | Lista solicitudes para administración. |
| `POST /api/cursos/admin/solicitudes/<id>/aprobar/` | Aprueba un docente y asigna materia. |
| `POST /api/cursos/admin/solicitudes/<id>/rechazar/` | Rechaza una solicitud. |
| `GET /api/cursos/admin/materias/` | Lista materias para administración. |
| `POST /api/cursos/admin/materias/` | Crea una materia. |
| `DELETE /api/cursos/admin/materias/<id>/` | Elimina una materia. |
| `GET /api/tareas/<id>/entregar/` | Consulta la entrega del alumno. |
| `POST /api/tareas/<id>/entregar/` | Envía o reemplaza el archivo. |
| `DELETE /api/tareas/<id>/entregar/` | Cancela una entrega no calificada. |
| `GET /api/tareas/<id>/entregas/` | El docente consulta entregas y alumnos pendientes. |
| `PATCH /api/tareas/entregas/<id>/calificar/` | Guarda una calificación de 1 a 10 y comentarios. |

Las rutas administrativas requieren una cuenta con permisos de administrador. Las rutas docentes requieren que el usuario haya sido aprobado y pertenezca al grupo `Docentes`.

## Pruebas del backend

```bash
cd habemus_backend
python manage.py test
```

Para comprobar específicamente el registro y la administración:

```bash
python manage.py test cursos.test_admin_api
```
