import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

function Registro() {
  const { registrar } = useAuth()
  const navegar = useNavigate()

  const [formulario, setFormulario] = useState({
    nombre: '',
    apellido: '',
    email: '',
    password: '',
    rol: 'alumno'
  })
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [usuarioCreado, setUsuarioCreado] = useState('')
  const [enviando, setEnviando] = useState(false)

  // Mantiene sincronizados los campos del formulario.
  function cambiarCampo(event) {
    const { name, value } = event.target
    setFormulario((actual) => ({ ...actual, [name]: value }))
  }

  // Envía los datos al backend y respeta el flujo distinto por rol.
  async function enviar(event) {
    event.preventDefault()
    setError('')
    setMensaje('')
    setEnviando(true)

    try {
      const resultado = await registrar(formulario)

      if (formulario.rol === 'docente') {
        setUsuarioCreado(resultado.username)
        setMensaje(resultado.mensaje)
        return
      }

      navegar('/', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <main className="login-page">
      <form className="login-card registro-card" onSubmit={enviar}>
        <h1>Crear cuenta</h1>
        <p>Únete a Habemus Classroom</p>

        <label htmlFor="registro-nombre">Nombre</label>
        <input id="registro-nombre" name="nombre" value={formulario.nombre} onChange={cambiarCampo} required />

        <label htmlFor="registro-apellido">Apellido</label>
        <input id="registro-apellido" name="apellido" value={formulario.apellido} onChange={cambiarCampo} required />

        <label htmlFor="registro-email">Correo electrónico</label>
        <input id="registro-email" name="email" type="email" value={formulario.email} onChange={cambiarCampo} autoComplete="email" required />

        <label htmlFor="registro-password">Contraseña</label>
        <input id="registro-password" name="password" type="password" value={formulario.password} onChange={cambiarCampo} autoComplete="new-password" minLength="8" required />

        <label htmlFor="registro-rol">Tipo de cuenta</label>
        <select id="registro-rol" name="rol" value={formulario.rol} onChange={cambiarCampo}>
          <option value="alumno">Alumno</option>
          <option value="docente">Docente</option>
        </select>

        {formulario.rol === 'docente' && (
          <p className="registro-aviso">
            Las cuentas docentes requieren aprobación del administrador antes de iniciar sesión.
          </p>
        )}

        {error && <p className="login-error" role="alert">{error}</p>}
        {mensaje && <div className="backend-message" role="status">
          {mensaje}
          {usuarioCreado && <p>Tu usuario para iniciar sesión será: <strong>{usuarioCreado}</strong></p>}
        </div>}

        {!mensaje && (
          <button type="submit" disabled={enviando}>
            {enviando ? 'Creando cuenta...' : 'Crear cuenta'}
          </button>
        )}

        <p className="registro-enlace">
          ¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link>
        </p>
      </form>
    </main>
  )
}

export default Registro
