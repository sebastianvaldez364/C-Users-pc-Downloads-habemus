from django.urls import path

from .auth_views import LoginView, LogoutView, RegistroView, UsuarioActualView


urlpatterns = [
    path("registro/", RegistroView.as_view(), name="registro"),
    path("login/", LoginView.as_view(), name="login"),
    path("me/", UsuarioActualView.as_view(), name="usuario-actual"),
    path("logout/", LogoutView.as_view(), name="logout"),
]
