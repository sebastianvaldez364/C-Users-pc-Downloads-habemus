import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

function Login() {
  const { iniciarSesion, usuario } = useAuth()
  const navegar = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  if (usuario) {
    return <Navigate to={usuario.es_admin ? '/administracion' : '/'} replace />
  }

  // Valida las credenciales y envía al usuario a su sección inicial.
  async function enviar(event) {
    event.preventDefault()
    setError('')
    setEnviando(true)

    try {
      const cuenta = await iniciarSesion(username.trim(), password)
      navegar(cuenta.es_admin ? '/administracion' : '/', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <main className="login-page">
      <form className="login-card" onSubmit={enviar}>
        <h1>Habemus Classroom</h1>
        <p>Inicia sesión para continuar</p>

        <label htmlFor="username">Usuario o correo</label>
        <input
          id="username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          autoComplete="username"
          placeholder="Tu usuario o correo"
          required
        />

        <label htmlFor="password">Contraseña</label>
        <input
          id="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          required
        />

        <div className="login-demo">
          <strong>Cuentas de demostración</strong>
          <p>Alumno — 1234</p>
          <p>Base de Datos: Docentebd — 1234</p>
          <small>Las cuentas docentes nuevas requieren aprobación del administrador.</small>
        </div>

        {error && <p className="login-error" role="alert">{error}</p>}

        <button type="submit" disabled={enviando}>
          {enviando ? 'Ingresando...' : 'Iniciar sesión'}
        </button>

        <p className="registro-enlace">
          ¿No tienes cuenta? <Link to="/registro">Crear una cuenta</Link>
        </p>
      </form>
    </main>
  )
}

export default Login
