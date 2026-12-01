// NUEVO: tarjeta para que el alumno se inscriba con el código de la clase.
//
// El código lo entrega el administrador (es el campo "codigo" de la
// materia que ya existe en el backend). Se usa en pages/Clases.jsx.

import { useState } from 'react'

import { API_URL } from '../api'
import { useAjustes } from '../context/useAjustes'

function UnirseClase({ alInscribirse }) {
  const { t } = useAjustes()

  const [codigo, setCodigo] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [aviso, setAviso] = useState(null)

  // Envía el código al backend y avisa a Clases.jsx para recargar la lista.
  async function enviar(event) {
    event.preventDefault()

    if (!codigo.trim()) {
      setAviso({ tipo: 'error', texto: t('unirse_vacio') })
      return
    }

    setEnviando(true)
    setAviso(null)

    const token = localStorage.getItem('habemus.token')

    try {
      const respuesta = await fetch(`${API_URL}/cursos/inscribirse/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Token ${token}`
        },
        body: JSON.stringify({ codigo: codigo.trim() })
      })

      const datos = await respuesta.json().catch(() => ({}))

      if (!respuesta.ok) {
        // Los mensajes se traducen en el frontend según el tipo de error.
        const clave =
          respuesta.status === 404
            ? 'unirse_no_existe'
            : respuesta.status === 400
              ? 'unirse_vacio'
              : 'unirse_error'

        throw new Error(t(clave))
      }

      const nombre = datos.curso?.nombre || ''

      setAviso({
        tipo: 'ok',
        texto: datos.ya_inscrito
          ? t('unirse_ya', { clase: nombre })
          : t('unirse_ok', { clase: nombre })
      })

      setCodigo('')

      if (alInscribirse) alInscribirse()
    } catch (error) {
      setAviso({
        tipo: 'error',
        texto: error.message === 'Failed to fetch'
          ? t('error_conexion')
          : error.message
      })
    } finally {
      setEnviando(false)
    }
  }

  return (
    <section className="unirse-clase" aria-labelledby="unirse-titulo">
      <div className="unirse-clase-texto">
        <h2 id="unirse-titulo">{t('unirse_titulo')}</h2>
        <p>{t('unirse_sub')}</p>
      </div>

      <form className="unirse-clase-form" onSubmit={enviar}>
        <label htmlFor="unirse-codigo">{t('unirse_codigo')}</label>

        <div className="unirse-clase-fila">
          <input
            id="unirse-codigo"
            type="text"
            value={codigo}
            onChange={(event) => setCodigo(event.target.value)}
            placeholder="Ej. BD2-2026"
            maxLength={20}
            autoComplete="off"
            disabled={enviando}
          />

          <button type="submit" disabled={enviando}>
            {enviando ? t('unirse_enviando') : t('unirse_boton')}
          </button>
        </div>

        {aviso && (
          <p
            className={
              aviso.tipo === 'ok' ? 'backend-message' : 'backend-error'
            }
            role={aviso.tipo === 'ok' ? 'status' : 'alert'}
          >
            {aviso.texto}
          </p>
        )}
      </form>
    </section>
  )
}

export default UnirseClase
