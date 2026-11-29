import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import EstadoCarga from '../components/EstadoCarga'
import { useAjustes } from '../context/useAjustes'
import { useAuth } from '../context/AuthContext'
import { useApi } from '../hooks/useApi'
import { API_URL } from '../api'

import {
  adaptarTarea,
  estaVencida,
  fechaLarga
} from '../utils/fechas'

function TareaDetalle() {
  const { id } = useParams()
  const { t, idioma, locale } = useAjustes()
  const { usuario } = useAuth()

  // El contador vuelve a consultar el estado después de enviar o cancelar.
  const [actualizacion, setActualizacion] = useState(0)
  const resultado = useApi(`/tareas/${id}/`, idioma)
  const resultadoEntrega = useApi(`/tareas/${id}/entregar/`, idioma, actualizacion)

  const [archivo, setArchivo] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const [mensaje, setMensaje] = useState('')
  const [error, setError] = useState('')

  const token = localStorage.getItem('habemus.token')

  // El backend responde {entrega: null} cuando el alumno aún no ha enviado.
  const entrega = resultadoEntrega.datos?.entrega !== undefined
    ? resultadoEntrega.datos.entrega
    : resultadoEntrega.datos

  const volver = (
    <Link to="/tareas" className="volver-enlace">
      {t('volver_tareas')}
    </Link>
  )

  // Los docentes revisan las entregas desde su pantalla independiente.
  if (usuario?.es_docente) {
    return (
      <main className="detalle-page">
        {volver}
        <h2>Esta sección es para entregar actividades como alumno.</h2>
        <p>Accede a tus actividades desde Gestión de tareas.</p>
      </main>
    )
  }

  if (resultado.cargando) {
    return (
      <main className="detalle-page">
        {volver}
        <EstadoCarga cargando={true} error={false} />
      </main>
    )
  }

  if (resultado.error || !resultado.datos) {
    return (
      <main className="detalle-page">
        {volver}
        <div className="no-courses">
          <h3>{t('tarea_no_encontrada')}</h3>
          <p>{t('tarea_no_encontrada_sub')}</p>
        </div>
      </main>
    )
  }

  const tarea = adaptarTarea(resultado.datos)
  const vencida = estaVencida(tarea)
  const calificada = entrega?.estado === 'calificada'
  const enviada = Boolean(entrega)

  const estadoTexto = calificada
    ? 'Calificado'
    : entrega?.estado === 'atrasada'
      ? 'Enviado con retraso'
      : enviada
        ? 'Enviado'
        : vencida
          ? 'Pendiente (fecha vencida)'
          : 'Pendiente'

  // Sube el archivo seleccionado y actualiza el estado de la actividad.
  async function entregarTarea() {
    if (!archivo) {
      setError('Selecciona un archivo antes de entregar.')
      return
    }

    if (archivo.size > 15 * 1024 * 1024) {
      setError('El archivo no puede superar los 15 MB.')
      return
    }

    setEnviando(true)
    setError('')
    setMensaje('')

    const formulario = new FormData()
    formulario.append('archivo', archivo)

    try {
      const respuesta = await fetch(`${API_URL}/tareas/${id}/entregar/`, {
        method: 'POST',
        headers: { Authorization: `Token ${token}` },
        body: formulario
      })
      const datos = await respuesta.json()

      if (!respuesta.ok) {
        throw new Error(datos.error || 'No se pudo entregar la tarea.')
      }

      setArchivo(null)
      setMensaje('¡Tu tarea se entregó correctamente!')
      setActualizacion((valor) => valor + 1)
    } catch (err) {
      setError(err.message)
    } finally {
      setEnviando(false)
    }
  }

  // Cancela el envío únicamente mientras la actividad no esté calificada.
  async function cancelarEntrega() {
    const confirmar = window.confirm('¿Estás seguro de cancelar el envío de esta tarea?')
    if (!confirmar) return

    setEnviando(true)
    setError('')
    setMensaje('')

    try {
      const respuesta = await fetch(`${API_URL}/tareas/${id}/entregar/`, {
        method: 'DELETE',
        headers: { Authorization: `Token ${token}` }
      })
      const datos = await respuesta.json()

      if (!respuesta.ok) {
        throw new Error(datos.error || 'No se pudo cancelar la entrega.')
      }

      setArchivo(null)
      setMensaje('La entrega se canceló correctamente.')
      setActualizacion((valor) => valor + 1)
    } catch (err) {
      setError(err.message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <main className="detalle-page">
      {volver}

      <section className={`detalle-header event-${tarea.color}`}>
        <span className="detalle-materia">{tarea.curso}</span>
        <h1>{tarea.titulo}</h1>

        <div className="detalle-meta">
          <div>
            <span>{t('fecha_entrega')}</span>
            <strong>{fechaLarga(tarea.fecha_entrega, locale)} · {tarea.hora}</strong>
          </div>
          <div>
            <span>Estado de la actividad</span>
            <strong>{estadoTexto}</strong>
          </div>
        </div>
      </section>

      <section className="detalle-card">
        <h2>{t('descripcion')}</h2>
        <p>{tarea.descripcion}</p>
        <h2>{t('instrucciones')}</h2>
        <ol className="detalle-instrucciones">
          {tarea.listaInstrucciones.map((instruccion, index) => (
            <li key={index}>{instruccion}</li>
          ))}
        </ol>
      </section>

      <section className="detalle-card">
        <h2>Entrega de actividad</h2>

        {resultadoEntrega.cargando && <p>Consultando tu entrega...</p>}
        {resultadoEntrega.error && <p role="alert">No se pudo consultar el estado de tu entrega.</p>}

        {entrega && (
          <div>
            <p><strong>Estado:</strong> {estadoTexto}</p>
            {entrega.archivo && (
              <p>
                <a href={entrega.archivo} target="_blank" rel="noreferrer">
                  Ver archivo entregado
                </a>
              </p>
            )}
            {entrega.fecha_envio && (
              <p><strong>Fecha de envío:</strong> {new Date(entrega.fecha_envio).toLocaleString(locale)}</p>
            )}
            {calificada && (
              <p><strong>Calificación:</strong> {entrega.calificacion}/10</p>
            )}
            {entrega.comentarios && (
              <p><strong>Comentarios del docente:</strong> {entrega.comentarios}</p>
            )}
          </div>
        )}

        {!entrega && !resultadoEntrega.cargando && (
          <p>Todavía no has enviado esta actividad. Estado: Pendiente.</p>
        )}

        {!calificada && (
          <>
            <div className="subida-archivos">
              <div className="subida-icono">⬆</div>
              <p className="subida-texto">Selecciona el archivo de tu actividad.</p>
              <input
                type="file"
                accept=".pdf,.doc,.docx,.ppt,.pptx,.jpg,.jpeg,.png,.txt,.zip"
                onChange={(event) => {
                  setArchivo(event.target.files[0] || null)
                  setError('')
                  setMensaje('')
                }}
                disabled={enviando}
              />
              {archivo && <p>Archivo seleccionado: {archivo.name}</p>}
            </div>

            <p className="subida-nota">
              Formatos permitidos: PDF, Word, PowerPoint, imágenes, TXT y ZIP. Máximo 15 MB.
            </p>

            <button
              type="button"
              className="detalle-entregar"
              onClick={entregarTarea}
              disabled={!archivo || enviando || resultadoEntrega.cargando}
            >
              {enviando ? 'Procesando...' : enviada ? 'Reemplazar entrega' : 'Entregar actividad'}
            </button>

            {enviada && (
              <button type="button" onClick={cancelarEntrega} disabled={enviando}>
                Cancelar envío
              </button>
            )}
          </>
        )}

        {calificada && <p>Tu actividad ya fue calificada. La entrega está cerrada.</p>}
        {error && <p role="alert">{error}</p>}
        {mensaje && <p role="status">{mensaje}</p>}
      </section>
    </main>
  )
}

export default TareaDetalle
