from django.contrib.auth import authenticate, get_user_model
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.models import Group
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import IntegrityError, transaction

from rest_framework import status
from rest_framework.authtoken.models import Token
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from cursos.models import SolicitudDocente


Usuario = get_user_model()


def datos_usuario(user):
    """Devuelve los datos mínimos que necesita el frontend para reconocer el rol."""
    administrador = user.is_staff
    docente = user.groups.filter(name="Docentes").exists()

    if administrador:
        rol = "admin"
    elif docente:
        rol = "docente"
    else:
        rol = "alumno"

    return {
        "id": user.id,
        "username": user.username,
        "nombre": user.get_full_name() or user.username,
        "email": user.email,
        "rol": rol,
        "es_docente": docente,
        "es_admin": administrador,
    }


class RegistroView(APIView):
    """Registra alumnos activos y docentes sujetos a aprobación."""

    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        nombre = str(request.data.get("nombre", "")).strip()
        apellido = str(request.data.get("apellido", "")).strip()
        email = str(request.data.get("email", "")).strip().lower()
        password = request.data.get("password", "")
        rol = request.data.get("rol", "alumno")

        if not all([nombre, apellido, email, password]):
            return Response(
                {"error": "Completa nombre, apellido, correo y contraseña."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if rol not in ["alumno", "docente"]:
            return Response(
                {"error": "Selecciona un rol válido."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if Usuario.objects.filter(email__iexact=email).exists():
            return Response(
                {"error": "Ya existe una cuenta registrada con ese correo."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # El correo funciona como nombre de usuario para evitar duplicados.
        base_username = email
        username = base_username[:150]
        contador = 1
        while Usuario.objects.filter(username=username).exists():
            sufijo = str(contador)
            username = f"{base_username[:150 - len(sufijo)]}{sufijo}"
            contador += 1

        nuevo_usuario = Usuario(
            username=username,
            first_name=nombre,
            last_name=apellido,
            email=email,
            # Los docentes no pueden iniciar sesión hasta ser aprobados.
            is_active=(rol == "alumno"),
        )

        try:
            validate_password(password, user=nuevo_usuario)
        except DjangoValidationError as error:
            return Response(
                {"error": " ".join(error.messages)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            with transaction.atomic():
                nuevo_usuario.set_password(password)
                nuevo_usuario.save()

                if rol == "docente":
                    SolicitudDocente.objects.create(usuario=nuevo_usuario)
                    return Response(
                        {
                            "mensaje": "Solicitud enviada. Un administrador debe aprobar tu cuenta.",
                            "username": nuevo_usuario.username,
                            "estado": "pendiente",
                        },
                        status=status.HTTP_201_CREATED,
                    )

                # Los alumnos quedan activos y pueden entrar inmediatamente.
                token = Token.objects.create(user=nuevo_usuario)

        except IntegrityError:
            return Response(
                {"error": "No se pudo crear la cuenta. Comprueba los datos."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(
            {
                "token": token.key,
                "usuario": datos_usuario(nuevo_usuario),
                "mensaje": "Cuenta de alumno creada correctamente.",
            },
            status=status.HTTP_201_CREATED,
        )


class LoginView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        username = str(request.data.get("username", "")).strip()
        password = request.data.get("password", "")

        if not username or not password:
            return Response(
                {"detail": "Ingresa usuario y contraseña."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Permite iniciar sesión con el correo o con el nombre de usuario.
        usuario = Usuario.objects.filter(email__iexact=username).first()
        identificador = usuario.username if usuario else username
        user = authenticate(request, username=identificador, password=password)

        if user is None:
            solicitud = SolicitudDocente.objects.filter(
                usuario__username=identificador,
                estado="pendiente",
            ).exists()
            if solicitud:
                return Response(
                    {"detail": "Tu solicitud de docente sigue pendiente de aprobación."},
                    status=status.HTTP_403_FORBIDDEN,
                )
            return Response(
                {"detail": "Usuario o contraseña incorrectos."},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        token, _ = Token.objects.get_or_create(user=user)
        return Response({"token": token.key, "usuario": datos_usuario(user)})


class UsuarioActualView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response({"usuario": datos_usuario(request.user)})


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        if request.auth:
            request.auth.delete()
        return Response(
            {"detail": "Sesión cerrada correctamente."},
            status=status.HTTP_200_OK,
        )
