// NUEVO: campanita de notificaciones (alumnos y docentes).
//
// - Alumno: recibe un aviso cuando un docente sube una tarea nueva en una
//   de sus clases.
// - Docente: recibe la confirmación de la tarea que acaba de subir, con
//   la cantidad de alumnos avisados.
//
// Se muestra en components/Navbar.jsx. Usa el hook useApi que ya existe y
// consulta de nuevo cada 30 segundos. También se actualiza al instante
// cuando el docente crea una tarea (evento "habemus:notificaciones").

import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { API_URL } from '../api'
import { useAjustes } from '../context/useAjustes'
import { useAuth } from '../context/AuthContext'
import { useApi } from '../hooks/useApi'
import { fechaCorta } from '../utils/fechas'

const INTERVALO_MS = 30000

function Notificaciones() {
  const { t, idioma, locale } = useAjustes()
  const { usuario } = useAuth()
  const navegar = useNavigate()

  const [abierto, setAbierto] = useState(false)
  const [actualizacion, setActualizacion] = useState(0)
  const contenedor = useRef(null)

  const resultado = useApi('/tareas/notificaciones/', idioma, actualizacion)

  const avisos = resultado.datos?.resultados || []
  const noLeidas = resultado.datos?.no_leidas || 0

  // Consulta periódica y actualización inmediata al crear una tarea.
  useEffect(() => {
    const recargar = () => setActualizacion((valor) => valor + 1)

    const temporizador = setInterval(recargar, INTERVALO_MS)
    window.addEventListener('habemus:notificaciones', recargar)

    return () => {
      clearInterval(temporizador)
      window.removeEventListener('habemus:notificaciones', recargar)
    }
  }, [])

  // Cierra el panel con un clic afuera o con la tecla Escape.
  useEffect(() => {
    if (!abierto) return undefined

    const alHacerClic = (event) => {
      if (contenedor.current && !contenedor.current.contains(event.target)) {
        setAbierto(false)
      }
    }
    const alPresionar = (event) => {
      if (event.key === 'Escape') setAbierto(false)
    }

    document.addEventListener('mousedown', alHacerClic)
    document.addEventListener('keydown', alPresionar)

    return () => {
      document.removeEventListener('mousedown', alHacerClic)
      document.removeEventListener('keydown', alPresionar)
    }
  }, [abierto])

  // Envía una acción POST al backend y vuelve a consultar los avisos.
  async function enviar(ruta) {
    const token = localStorage.getItem('habemus.token')

    try {
      await fetch(`${API_URL}${ruta}`, {
        method: 'POST',
        headers: { Authorization: `Token ${token}` }
      })
    } catch (error) {
      console.error('No se pudo actualizar la notificación:', error)
    }

    setActualizacion((valor) => valor + 1)
  }

  // Marca el aviso como leído y abre la tarea relacionada.
  async function abrirAviso(aviso) {
    if (!aviso.leida) await enviar(`/tareas/notificaciones/${aviso.id}/leer/`)

    setAbierto(false)

    if (!aviso.tarea) return

    navegar(
      usuario?.es_docente
        ? `/tareas/${aviso.tarea}/entregas`
        : `/tareas/${aviso.tarea}`
    )
  }

  const textoAviso = (aviso) =>
    aviso.tipo === 'tarea_publicada'
      ? t('notif_tarea_publicada', { titulo: aviso.titulo, curso: aviso.curso })
      : t('notif_nueva_tarea', { titulo: aviso.titulo, curso: aviso.curso })

  const detalleAviso = (aviso) => {
    const partes = []

    if (aviso.tipo === 'tarea_publicada') {
      partes.push(t('notif_alumnos', { alumnos: aviso.alumnos }))
    }

    if (aviso.fecha_entrega) {
      partes.push(t('vence', { fecha: fechaCorta(aviso.fecha_entrega, locale) }))
    }

    return partes.join(' · ')
  }

  return (
    <div className="notif-contenedor" ref={contenedor}>
      <button
        type="button"
        className="notif-boton"
        onClick={() => setAbierto((valor) => !valor)}
        aria-label={
          noLeidas > 0
            ? t('notif_abrir_con', { n: noLeidas })
            : t('notif_abrir')
        }
        aria-expanded={abierto}
      >
        <span aria-hidden="true">🔔</span>

        {noLeidas > 0 && (
          <span className="notif-contador" aria-hidden="true">
            {noLeidas > 9 ? '9+' : noLeidas}
          </span>
        )}
      </button>

      {abierto && (
        <div className="notif-panel" role="dialog" aria-label={t('notif_titulo')}>
          <div className="notif-panel-encabezado">
            <h3>{t('notif_titulo')}</h3>

            {noLeidas > 0 && (
              <button
                type="button"
                onClick={() => enviar('/tareas/notificaciones/leer-todas/')}
              >
                {t('notif_marcar_todas')}
              </button>
            )}
          </div>

          {resultado.error && (
            <p className="notif-vacio">{t('error_conexion')}</p>
          )}

          {!resultado.error && avisos.length === 0 && (
            <p className="notif-vacio">{t('notif_vacio')}</p>
          )}

          <ul className="notif-lista">
            {avisos.map((aviso) => (
              <li key={aviso.id}>
                <button
                  type="button"
                  className={`notif-item ${aviso.leida ? '' : 'notif-item-nueva'}`}
                  onClick={() => abrirAviso(aviso)}
                >
                  <span className="notif-icono" aria-hidden="true">
                    {aviso.tipo === 'tarea_publicada' ? '✅' : '📝'}
                  </span>

                  <span className="notif-texto">
                    <strong>{textoAviso(aviso)}</strong>

                    {detalleAviso(aviso) && (
                      <small>{detalleAviso(aviso)}</small>
                    )}

                    <small className="notif-fecha">
                      {new Date(aviso.creada).toLocaleString(locale, {
                        dateStyle: 'short',
                        timeStyle: 'short'
                      })}
                    </small>
                  </span>

                  {!aviso.leida && (
                    <span className="notif-punto" aria-label={t('notif_sin_leer')} />
                  )}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

export default Notificaciones
