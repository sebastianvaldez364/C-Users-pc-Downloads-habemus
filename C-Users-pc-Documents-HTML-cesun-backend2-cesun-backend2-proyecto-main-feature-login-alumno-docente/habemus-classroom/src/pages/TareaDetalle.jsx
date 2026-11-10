
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import EstadoCarga from '../components/EstadoCarga'
import { useAjustes } from '../context/useAjustes'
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

  const resultado = useApi(`/tareas/${id}/`, idioma)
  const resultadoEntrega = useApi(`/tareas/${id}/entregar/`, idioma)

  const [archivo, setArchivo] = useState(null)
  const [entregaGuardada, setEntregaGuardada] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const [mensaje, setMensaje] = useState('')
  const [error, setError] = useState('')

  const volver = (
    <Link to="/tareas" className="volver-enlace">
      {t('volver_tareas')}
    </Link>
  )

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

  const entrega = entregaGuardada ||
    resultadoEntrega.datos?.entrega ||
    resultadoEntrega.datos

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
      const token = localStorage.getItem('habemus.token')

      const respuesta = await fetch(
        `${API_URL}/tareas/${id}/entregar/`,
        {
          method: 'POST',
          headers: token
            ? { Authorization: `Token ${token}` }
            : {},
          body: formulario
        }
      )

      const datos = await respuesta.json()

      if (!respuesta.ok) {
        throw new Error(datos.error || 'No se pudo entregar la tarea.')
      }

      setEntregaGuardada(datos)
      setArchivo(null)
      setMensaje('Tu archivo se entregó correctamente.')

    } catch (error) {
      setError(error.message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <main className="detalle-page">

      {volver}

      <section className={`detalle-header event-${tarea.color}`}>

        <span className="detalle-materia">
          {tarea.curso}
        </span>

        <h1>{tarea.titulo}</h1>

        <div className="detalle-meta">

          <div>
            <span>{t('fecha_entrega')}</span>
            <strong>
              {fechaLarga(tarea.fecha_entrega, locale)}
              {' · '}
              {tarea.hora}
            </strong>
          </div>

          <div>
            <span>{t('estado_tarea')}</span>
            <strong
              className={
                entrega?.estado === 'calificada'
                  ? 'estado-pendiente'
                  : entrega?.estado === 'atrasada' || (!entrega && vencida)
                    ? 'estado-vencida'
                    : 'estado-pendiente'
              }
            >
              {entrega?.estado === 'calificada'
                ? 'Calificada'
                : entrega?.estado === 'atrasada'
                  ? 'Entregada con retraso'
                  : entrega
                    ? 'Entregada'
                    : vencida
                      ? t('estado_vencida')
                      : t('estado_pendiente')}
            </strong>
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

        {entrega && (
          <div>
            <p><strong>Archivo entregado:</strong></p>

            <a
              href={entrega.archivo}
              target="_blank"
              rel="noreferrer"
            >
              Ver archivo entregado
            </a>

            <p>
              <strong>Estado:</strong> {entrega.estado}
            </p>

            {entrega.fecha_envio && (
              <p>
                <strong>Fecha de entrega:</strong>{' '}
                {new Date(entrega.fecha_envio).toLocaleString(locale)}
              </p>
            )}

            {entrega.calificacion !== null &&
              entrega.calificacion !== undefined && (
                <p>
                  <strong>Calificación:</strong> {entrega.calificacion}/100
                </p>
              )}

            {entrega.comentarios && (
              <p>
                <strong>Observaciones del docente:</strong>{' '}
                {entrega.comentarios}
              </p>
            )}
          </div>
        )}

        {!entrega && resultadoEntrega.cargando && (
          <p>Consultando tu entrega...</p>
        )}

        {!entrega && (
          <p>
            Todavía no has entregado esta actividad.
          </p>
        )}

        <div className="subida-archivos">

          <div className="subida-icono">⬆</div>

          <p className="subida-texto">
            Selecciona el archivo de tu actividad.
          </p>

          <input
            type="file"
            accept=".pdf,.doc,.docx,.ppt,.pptx,.jpg,.jpeg,.png,.txt,.zip"
            onChange={(e) => {
              setArchivo(e.target.files[0] || null)
              setError('')
              setMensaje('')
            }}
          />

          {archivo && (
            <p>
              Archivo seleccionado: {archivo.name}
            </p>
          )}

        </div>

        <p className="subida-nota">
          Formatos permitidos: PDF, Word, PowerPoint, imágenes,
          TXT y ZIP. Máximo 15 MB.
        </p>

        {error && (
          <p role="alert">{error}</p>
        )}

        {mensaje && (
          <p>{mensaje}</p>
        )}

        <button
          type="button"
          className="detalle-entregar"
          onClick={entregarTarea}
          disabled={!archivo || enviando}
        >
          {enviando
            ? 'Enviando...'
            : entrega
              ? 'Reemplazar entrega'
              : 'Entregar actividad'}
        </button>

      </section>

    </main>
  )
}

export default TareaDetalle
