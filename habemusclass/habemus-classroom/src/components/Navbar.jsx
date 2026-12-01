import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAjustes } from '../context/useAjustes'
import { useAuth } from '../context/AuthContext'
import LectorVoz from './LectorVoz'
import Notificaciones from './Notificaciones' // NUEVO

function Navbar() {
  const { t } = useAjustes()
  const { usuario, cerrarSesion } = useAuth()
  const navegar = useNavigate()
  const [menuAbierto, setMenuAbierto] = useState(false)

  // Cierra la sesión y regresa al formulario de acceso.
  async function salir() {
    await cerrarSesion()
    navegar('/login', { replace: true })
  }

  const esAdmin = usuario?.es_admin === true

  return (
    <nav className="navbar" aria-label="Navegación principal">
      <Link to={esAdmin ? '/administracion' : '/'} className="navbar-logo">Habemus</Link>

      <div className="navbar-links">
        {esAdmin ? (
          <NavLink to="/administracion">Administración</NavLink>
        ) : (
          <>
            <NavLink to="/" end>{t('nav_inicio')}</NavLink>
            <NavLink to="/horarios">{t('nav_horarios')}</NavLink>
            <NavLink to="/clases">{t('nav_clases')}</NavLink>
            <NavLink to="/cursos">{t('nav_cursos')}</NavLink>
            <NavLink to="/tareas">{t('nav_tareas')}</NavLink>
            <NavLink to="/apoyo">{t('nav_apoyo')}</NavLink>
          </>
        )}
      </div>

      {!esAdmin && <LectorVoz />}

      {/* NUEVO: notificaciones de tareas nuevas (alumnos y docentes) */}
      {!esAdmin && <Notificaciones />}

      <div className="profile-container">
        <button
          type="button"
          className="profile-button"
          onClick={() => setMenuAbierto(!menuAbierto)}
          aria-label="Abrir menú de usuario"
          aria-expanded={menuAbierto}
        >
          👤
        </button>

        {menuAbierto && (
          <div className="profile-menu">
            <div className="profile-info">
              <div className="profile-avatar" aria-hidden="true">👤</div>
              <div>
                <h4>{usuario?.nombre || usuario?.username}</h4>
                <p>{esAdmin ? 'Administrador' : usuario?.rol === 'docente' ? 'Docente' : 'Alumno'}</p>
              </div>
            </div>
            <div className="profile-divider" />
            {!esAdmin && (
              <button
                className="profile-option"
                onClick={() => {
                  setMenuAbierto(false)
                  navegar('/configuracion')
                }}
              >
                {t('perfil_configuracion')}
              </button>
            )}
            <button className="profile-option logout" onClick={salir}>
              {t('perfil_cerrar_sesion')}
            </button>
          </div>
        )}
      </div>
    </nav>
  )
}

export default Navbar
