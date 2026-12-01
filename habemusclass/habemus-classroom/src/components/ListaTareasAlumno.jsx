// NUEVO: lista de actividades para el alumno.
//
// Complementa el calendario de pages/Tareas.jsx. Muestra las tareas
// ordenadas por fecha, con un aviso de cuánto falta para entregarlas.
// Usa las mismas tareas que ya recibe Tareas.jsx (adaptadas con
// adaptarTarea) y los mismos textos traducibles (t) del proyecto.
//
// El aviso se calcula solo con la fecha límite de la tarea. No indica si
// el alumno ya entregó: eso se consulta al abrir la actividad.

import { Link } from 'react-router-dom'

import { useAjustes } from '../context/useAjustes'
import { crearFecha, estaVencida, fechaLarga } from '../utils/fechas'

const MAX_DESCRIPCION = 120

// Días que faltan desde hoy (0 = hoy, 1 = mañana...).
function diasHasta(fechaTexto, ahora) {
  const inicioHoy = new Date(
    ahora.getFullYear(),
    ahora.getMonth(),
    ahora.getDate()
  )

  return Math.round((crearFecha(fechaTexto) - inicioHoy) / 86400000)
}

// Recorta la descripción para que la tarjeta se mantenga compacta.
function resumir(texto) {
  if (!texto) return ''
  return texto.length > MAX_DESCRIPCION
    ? `${texto.slice(0, MAX_DESCRIPCION).trim()}…`
    : texto
}

function ListaTareasAlumno({ tareas, alAbrir }) {
  const { t, locale } = useAjustes()

  const ahora = new Date()

  // Las tareas llegan ordenadas por fecha; se separan según su fecha límite.
  const proximas = tareas.filter((tarea) => !estaVencida(tarea, ahora))
  const pasadas = tareas.filter((tarea) => estaVencida(tarea, ahora)).reverse()

  // Devuelve la urgencia y el texto de la etiqueta de cada tarea.
  const describir = (tarea) => {
    if (estaVencida(tarea, ahora)) {
      return { urgencia: 'pasada', texto: t('tarea_fecha_pasada') }
    }

    const dias = diasHasta(tarea.fecha_entrega, ahora)

    if (dias === 0) return { urgencia: 'hoy', texto: t('tarea_vence_hoy') }
    if (dias === 1) return { urgencia: 'hoy', texto: t('tarea_vence_manana') }
    if (dias <= 7) {
      return { urgencia: 'pronto', texto: t('tarea_vence_dias', { dias }) }
    }

    return { urgencia: 'despues', texto: t('tarea_vence_dias', { dias }) }
  }

  const tarjeta = (tarea) => {
    const { urgencia, texto } = describir(tarea)
    const fecha = crearFecha(tarea.fecha_entrega)

    return (
      <li
        key={tarea.id}
        className={`tarjeta-tarea tarjeta-tarea-${tarea.color} tarjeta-tarea-${urgencia}`}
      >
        <div className="tarjeta-tarea-fecha" aria-hidden="true">
          <span>{fecha.toLocaleDateString(locale, { month: 'short' })}</span>
          <strong>{fecha.getDate()}</strong>
        </div>

        <div className="tarjeta-tarea-cuerpo">
          <div className="tarjeta-tarea-superior">
            <span className="tarjeta-tarea-curso">{tarea.curso}</span>
            <span className={`tarjeta-tarea-etiqueta etiqueta-${urgencia}`}>
              {texto}
            </span>
          </div>

          <h3>{tarea.titulo}</h3>

          <p className="tarjeta-tarea-hora">
            {fechaLarga(tarea.fecha_entrega, locale)} · {tarea.hora}
          </p>

          {tarea.descripcion && (
            <p className="tarjeta-tarea-descripcion">
              {resumir(tarea.descripcion)}
            </p>
          )}

          <div className="tarjeta-tarea-acciones">
            <button type="button" onClick={() => alAbrir(tarea)}>
              {t('tarea_ver_detalle')}
            </button>

            <Link to={`/tareas/${tarea.id}`}>{t('ir_actividad')}</Link>
          </div>
        </div>
      </li>
    )
  }

  return (
    <section className="tareas-alumno">
      <div className="tareas-alumno-encabezado">
        <h2>{t('tareas_proximas')}</h2>
        <span className="tareas-alumno-contador">{proximas.length}</span>
      </div>

      {proximas.length === 0 ? (
        <p className="tareas-alumno-vacio">{t('tareas_sin_proximas')}</p>
      ) : (
        <ul className="tareas-alumno-lista">{proximas.map(tarjeta)}</ul>
      )}

      {pasadas.length > 0 && (
        <details className="tareas-alumno-pasadas">
          <summary>
            {t('tareas_pasadas')} ({pasadas.length})
          </summary>

          <ul className="tareas-alumno-lista">{pasadas.map(tarjeta)}</ul>
        </details>
      )}
    </section>
  )
}

export default ListaTareasAlumno
