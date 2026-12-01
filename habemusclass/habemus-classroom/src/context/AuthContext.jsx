import { createContext, useContext, useEffect, useState } from 'react'
import { API_URL } from '../api'

const AuthContext = createContext(null)

// Notifica al proveedor de ajustes cuando cambia la cuenta activa.
function avisarCambioDeCuenta() {
  window.dispatchEvent(new Event('habemus:cuenta-cambiada'))
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('habemus.token'))
  const [usuario, setUsuario] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('habemus.usuario'))
    } catch {
      return null
    }
  })
  const [cargando, setCargando] = useState(Boolean(token))

  // Comprueba que el token guardado todavía sea válido.
  useEffect(() => {
    if (!token) {
      setUsuario(null)
      setCargando(false)
      return
    }

    fetch(`${API_URL}/auth/me/`, {
      headers: { Authorization: `Token ${token}` }
    })
      .then((response) => {
        if (!response.ok) throw new Error('Sesión no válida')
        return response.json()
      })
      .then((data) => {
        setUsuario(data.usuario)
        localStorage.setItem('habemus.usuario', JSON.stringify(data.usuario))
      })
      .catch(() => {
        localStorage.removeItem('habemus.token')
        localStorage.removeItem('habemus.usuario')
        setToken(null)
        setUsuario(null)
      })
      .finally(() => setCargando(false))
  }, [token])

  // Inicia sesión y actualiza el estado global de autenticación.
  async function iniciarSesion(username, password) {
    const response = await fetch(`${API_URL}/auth/login/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    })
    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.detail || 'No se pudo iniciar sesión')
    }

    localStorage.setItem('habemus.token', data.token)
    localStorage.setItem('habemus.usuario', JSON.stringify(data.usuario))
    setToken(data.token)
    setUsuario(data.usuario)
    avisarCambioDeCuenta()
    return data.usuario
  }

  // Registra alumnos y envía docentes a la cola de aprobación.
  async function registrar(datos) {
    const response = await fetch(`${API_URL}/auth/registro/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(datos)
    })
    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.error || 'No se pudo crear la cuenta')
    }

    // El registro de alumno devuelve token; el de docente queda pendiente.
    if (data.token && data.usuario) {
      localStorage.setItem('habemus.token', data.token)
      localStorage.setItem('habemus.usuario', JSON.stringify(data.usuario))
      setToken(data.token)
      setUsuario(data.usuario)
      avisarCambioDeCuenta()
    }

    return data
  }

  // Cierra la sesión en el servidor y limpia los datos locales.
  async function cerrarSesion() {
    if (token) {
      try {
        await fetch(`${API_URL}/auth/logout/`, {
          method: 'POST',
          headers: { Authorization: `Token ${token}` }
        })
      } catch {
        // La sesión local se limpia aunque el servidor no responda.
      }
    }

    localStorage.removeItem('habemus.token')
    localStorage.removeItem('habemus.usuario')
    setToken(null)
    setUsuario(null)
    avisarCambioDeCuenta()
  }

  return (
    <AuthContext.Provider value={{
      token,
      usuario,
      cargando,
      iniciarSesion,
      registrar,
      cerrarSesion
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth debe utilizarse dentro de AuthProvider')
  return context
}
