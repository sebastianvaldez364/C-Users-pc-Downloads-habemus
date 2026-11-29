
import { useState } from 'react'
import { Link } from 'react-router-dom'

import EstadoCarga from '../components/EstadoCarga'
import { useAjustes } from '../context/useAjustes'
import { useAuth } from '../context/AuthContext'
import { useApi } from '../hooks/useApi'
import { API_URL } from '../api'

import {
  adaptarTarea,
  datosDelMes,
  dosDigitos,
  fechaLarga,
  nombreDiaCorto,
  nombreMes
} from '../utils/fechas'

const PUNTO_LEYENDA = {
  azul: 'legend-blue',
  morado: 'legend-purple',
  verde: 'legend-green'
}

const FORMULARIO_VACIO = {
  titulo: '',
  materia: '',
  fecha_entrega: '',
  hora_entrega: '23:59',
  descripcion: '',
  instrucciones: '',
  color: 'azul'
}

function Tareas() {
  const { t, idioma, locale } = useAjustes()
  const { usuario } = useAuth()

  const esDocente = usuario?.es_docente === true

  const [actualizacion, setActualizacion] = useState(0)

  const resultadoTareas = useApi('/tareas/', idioma, actualizacion)
  const resultadoCursos = useApi('/cursos/', idioma)

  const tareasOriginales = resultadoTareas.datos || []
  const tareas = tareasOriginales.map(adaptarTarea)
  const cursosLeyenda = resultadoCursos.datos || []

  const [cursoSeleccionado, setCursoSeleccionado] = useState('todos')
  const [tareaSeleccionada, setTareaSeleccionada] = useState(null)

  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [tareaEditando, setTareaEditando] = useState(null)
  const [formulario, setFormulario] = useState(FORMULARIO_VACIO)

  const [guardando, setGuardando] = useState(false)
  const [mensaje, setMensaje] = useState('')
  const [errorFormulario, setErrorFormulario] = useState('')

  const [vista, setVista] = useState(() => {
    const hoy = new Date()

    return {
      anio: hoy.getFullYear(),
      mes: hoy.getMonth()
    }
  })

  const hoy = new Date()
  const { anio, mes } = vista

  const { diasDelMes, espaciosIniciales } = datosDelMes(anio, mes)

  const dias = Array.from(
    { length: diasDelMes },
    (_, indice) => indice + 1
  )

  const cursos = [
    ...new Set(tareas.map((tarea) => tarea.curso))
  ]

  const tareasFiltradas =
    cursoSeleccionado === 'todos'
      ? tareas
      : tareas.filter((tarea) => tarea.curso === cursoSeleccionado)

  const obtenerTareasDelDia = (dia) => {
    const fecha = `${anio}-${dosDigitos(mes + 1)}-${dosDigitos(dia)}`

    return tareasFiltradas.filter(
      (tarea) => tarea.fecha_entrega === fecha
    )
  }

  const esHoy = (dia) =>
    anio === hoy.getFullYear() &&
    mes === hoy.getMonth() &&
    dia === hoy.getDate()

  const moverMes = (cambio) => {
    const fecha = new Date(anio, mes + cambio, 1)

    setVista({
      anio: fecha.getFullYear(),
      mes: fecha.getMonth()
    })
  }

  const irAlMesActual = () => {
    setVista({
      anio: hoy.getFullYear(),
      mes: hoy.getMonth()
    })
  }

  const estaEnMesActual =
    anio === hoy.getFullYear() && mes === hoy.getMonth()

  const abrirTarea = (tarea) => {
    setTareaSeleccionada(tarea)
  }

  const cerrarTarea = () => {
    setTareaSeleccionada(null)
  }

  const cambiarFormulario = (event) => {
    const { name, value } = event.target

    setFormulario((anterior) => ({
      ...anterior,
      [name]: value
    }))
  }

  const abrirNuevaTarea = () => {
    setTareaEditando(null)
    setFormulario(FORMULARIO_VACIO)
    setMensaje('')
    setErrorFormulario('')
    setMostrarFormulario(true)
  }

  const abrirEdicion = (tarea) => {
    setTareaEditando(tarea)

    setFormulario({
      titulo: tarea.titulo || '',
      materia: String(tarea.materia || ''),
      fecha_entrega: tarea.fecha_entrega || '',
      hora_entrega: tarea.hora_entrega || '23:59',
      descripcion: tarea.descripcion || '',
      instrucciones: tarea.instrucciones || '',
      color: tarea.color || 'azul'
    })

    setMensaje('')
    setErrorFormulario('')
    setMostrarFormulario(true)
  }

  const cerrarFormulario = () => {
    setMostrarFormulario(false)
    setTareaEditando(null)
    setFormulario(FORMULARIO_VACIO)
    setErrorFormulario('')
  }

  const guardarTarea = async (event) => {
    event.preventDefault()

    setGuardando(true)
    setErrorFormulario('')
    setMensaje('')

    const token = localStorage.getItem('habemus.token')

    const datos = {
      ...formulario,
      materia: Number(formulario.materia)
    }

    const editando = Boolean(tareaEditando)

    const url = editando
      ? `${API_URL}/tareas/${tareaEditando.id}/`
      : `${API_URL}/tareas/`

    try {
      const respuesta = await fetch(url, {
        method: editando ? 'PATCH' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Token ${token}`
        },
        body: JSON.stringify(datos)
      })

      const resultado = await respuesta.json().catch(() => ({}))

      if (!respuesta.ok) {
        throw new Error(
          resultado.detail ||
          resultado.error ||
          'No se pudo guardar la tarea. Revisa los datos.'
        )
      }

      setMensaje(
        editando
          ? 'Tarea actualizada correctamente.'
          : 'Tarea creada correctamente.'
      )

      cerrarFormulario()
      setActualizacion((anterior) => anterior + 1)
    } catch (error) {
      setErrorFormulario(error.message)
    } finally {
      setGuardando(false)
    }
  }

  const eliminarTarea = async (tarea) => {
    const confirmar = window.confirm(
      `¿Estás seguro de eliminar la tarea "${tarea.titulo}"?`
    )

    if (!confirmar) return

    const token = localStorage.getItem('habemus.token')

    try {
      const respuesta = await fetch(
        `${API_URL}/tareas/${tarea.id}/`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Token ${token}`
          }
        }
      )

      if (!respuesta.ok) {
        throw new Error('No se pudo eliminar la tarea.')
      }

      if (tareaSeleccionada?.id === tarea.id) {
        cerrarTarea()
      }

      setMensaje('Tarea eliminada correctamente.')
      setActualizacion((anterior) => anterior + 1)
    } catch (error) {
      setErrorFormulario(error.message)
    }
  }

  return (
    <main className="tareas-page">

      <section className="tareas-top">
        <div>
          <span className="tareas-label">
            {t('tareas_organizacion')}
          </span>

          <h1>{esDocente ? 'Gestión de tareas' : t('mis_tareas')}</h1>

          <p>
            {esDocente
              ? 'Organiza las actividades de tus materias.'
              : t('tareas_sub')}
          </p>
        </div>

        <div className="tareas-filter">
          <label htmlFor="curso">
            {t('mostrar')}
          </label>

          <select
            id="curso"
            value={cursoSeleccionado}
            onChange={(event) =>
              setCursoSeleccionado(event.target.value)
            }
          >
            <option value="todos">
              {t('todos_los_cursos')}
            </option>

            {cursos.map((curso) => (
              <option key={curso} value={curso}>
                {curso}
              </option>
            ))}
          </select>
        </div>
      </section>

      {esDocente && (
        <section className="teacher-task-management">
          <div>
            <h2>Administrar actividades</h2>
            <p>
              Crea actividades y revisa el trabajo de tus alumnos.
            </p>
          </div>

          <button
            type="button"
            onClick={abrirNuevaTarea}
          >
            + Crear tarea
          </button>
        </section>
      )}

      {mensaje && (
        <div className="backend-message">
          {mensaje}
        </div>
      )}

      {errorFormulario && (
        <div className="backend-error">
          {errorFormulario}
        </div>
      )}

      {resultadoTareas.cargando && (
        <div className="backend-message">
          {t('cargando_tareas')}
        </div>
      )}

      {resultadoTareas.error && (
        <div className="backend-error">
          {t('error_conexion')}
        </div>
      )}

      {esDocente && (
        <section className="teacher-task-list">
          <h2>Mis actividades</h2>

          {tareasFiltradas.length === 0 ? (
            <p>No tienes actividades registradas en esta materia.</p>
          ) : (
            tareasFiltradas.map((tarea) => (
              <article
                className="teacher-task-item"
                key={tarea.id}
              >
                <div>
                  <strong>{tarea.titulo}</strong>
                  <p>{tarea.curso}</p>
                  <span>
                    Entrega: {fechaLarga(tarea.fecha_entrega, locale)}
                  </span>
                </div>

                <div className="teacher-task-actions">
                  <Link to={`/tareas/${tarea.id}/entregas`}>
                    Revisar entregas
                  </Link>

                  <button
                    type="button"
                    onClick={() => abrirEdicion(tarea)}
                  >
                    Editar
                  </button>

                  <button
                    type="button"
                    onClick={() => eliminarTarea(tarea)}
                  >
                    Eliminar
                  </button>
                </div>
              </article>
            ))
          )}
        </section>
      )}

      <section className="habemus-calendar">

        <div className="calendar-navigation">

          <button
            type="button"
            className="month-button"
            aria-label={t('mes_anterior')}
            onClick={() => moverMes(-1)}
          >
            ‹
          </button>

          <div className="calendar-current-month">

            <span>{t('calendario')}</span>

            <h2>
              {nombreMes(anio, mes, locale)} {anio}
            </h2>

            {!estaEnMesActual && (
              <button
                type="button"
                className="calendar-today-button"
                onClick={irAlMesActual}
              >
                {t('ir_a_hoy')}
              </button>
            )}

          </div>

          <button
            type="button"
            className="month-button"
            aria-label={t('mes_siguiente')}
            onClick={() => moverMes(1)}
          >
            ›
          </button>

        </div>

        <div className="calendar-week">
          {[0, 1, 2, 3, 4, 5, 6].map((indice) => (
            <div key={indice}>
              {nombreDiaCorto(indice, locale)}
            </div>
          ))}
        </div>

        <div className="calendar-boxes">

          {Array.from({ length: espaciosIniciales }).map((_, index) => (
            <div
              className="calendar-box calendar-box-empty"
              key={`empty-${index}`}
            />
          ))}

          {dias.map((dia) => {
            const tareasDelDia = obtenerTareasDelDia(dia)

            return (
              <div
                className={`calendar-box ${
                  tareasDelDia.length > 0
                    ? 'calendar-box-with-task'
                    : ''
                } ${esHoy(dia) ? 'calendar-box-today' : ''}`}
                key={dia}
              >

                <div className="calendar-box-header">

                  <span
                    className={`calendar-number ${
                      esHoy(dia) ? 'calendar-number-today' : ''
                    }`}
                  >
                    {dia}
                  </span>

                  {tareasDelDia.length > 0 && (
                    <span className="task-count">
                      {tareasDelDia.length}
                    </span>
                  )}

                </div>

                <div className="calendar-box-tasks">

                  {tareasDelDia.map((tarea) => (
                    <button
                      type="button"
                      className={`calendar-event event-${tarea.color}`}
                      key={tarea.id}
                      onClick={() => abrirTarea(tarea)}
                    >
                      <span className="event-course">
                        {tarea.curso}
                      </span>

                      <span className="event-title">
                        {tarea.titulo}
                      </span>

                      <span className="event-time">
                        {tarea.hora}
                      </span>
                    </button>
                  ))}

                </div>

              </div>
            )
          })}

        </div>

      </section>

      <section className="calendar-legend">

        {cursosLeyenda.map((curso) => (
          <div key={curso.id}>
            <span
              className={`legend-dot ${
                PUNTO_LEYENDA[curso.color] || 'legend-blue'
              }`}
            />
            {curso.nombre}
          </div>
        ))}

      </section>

      {tareaSeleccionada && (
        <div
          className="task-overlay"
          onClick={cerrarTarea}
        />
      )}

      {tareaSeleccionada && (
        <aside className="task-panel">

          <div className="task-course">
            <span>{t('materia')}</span>
            <h3>{tareaSeleccionada.curso}</h3>
          </div>

          <div className="task-panel-header">

            <div>
              <span className="task-type">
                {t('actividad')}
              </span>

              <h2>{tareaSeleccionada.titulo}</h2>
            </div>

            <button
              type="button"
              className="close-task"
              onClick={cerrarTarea}
              aria-label={t('cerrar_tarea')}
            >
              ×
            </button>

          </div>

          <div className="task-panel-content">

            <div className="task-date-card">

              <div className="task-date-icon">◷</div>

              <div>
                <span>{t('fecha_entrega')}</span>

                <strong>
                  {fechaLarga(tareaSeleccionada.fecha_entrega, locale)}
                </strong>

                <p>{tareaSeleccionada.hora}</p>
              </div>

            </div>

            <div className="task-information">
              <h3>{t('descripcion')}</h3>
              <p>{tareaSeleccionada.descripcion}</p>
            </div>

            <div className="task-information">
              <h3>{t('instrucciones')}</h3>

              <ul>
                {tareaSeleccionada.listaInstrucciones.map(
                  (instruccion, index) => (
                    <li key={index}>{instruccion}</li>
                  )
                )}
              </ul>
            </div>

          </div>

          <div className="task-panel-footer">
            <Link to={`/tareas/${tareaSeleccionada.id}`}>
              {t('ir_actividad')}
            </Link>
          </div>

        </aside>
      )}

      {mostrarFormulario && esDocente && (
        <div className="task-overlay">
          <section
            className="teacher-task-form"
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-formulario"
          >
            <div className="teacher-form-header">
              <h2 id="titulo-formulario">
                {tareaEditando ? 'Editar tarea' : 'Crear nueva tarea'}
              </h2>

              <button
                type="button"
                onClick={cerrarFormulario}
                aria-label="Cerrar formulario"
              >
                ×
              </button>
            </div>

            <form onSubmit={guardarTarea}>

              <label htmlFor="titulo">Título de la actividad</label>
              <input
                id="titulo"
                name="titulo"
                type="text"
                value={formulario.titulo}
                onChange={cambiarFormulario}
                required
                maxLength={200}
              />

              <label htmlFor="materia">Materia</label>
              <select
                id="materia"
                name="materia"
                value={formulario.materia}
                onChange={cambiarFormulario}
                required
              >
                <option value="">Selecciona una materia</option>

                {cursosLeyenda.map((curso) => (
                  <option key={curso.id} value={curso.id}>
                    {curso.nombre}
                  </option>
                ))}
              </select>

              <label htmlFor="fecha_entrega">Fecha de entrega</label>
              <input
                id="fecha_entrega"
                name="fecha_entrega"
                type="date"
                value={formulario.fecha_entrega}
                onChange={cambiarFormulario}
                required
              />

              <label htmlFor="hora_entrega">Hora de entrega</label>
              <input
                id="hora_entrega"
                name="hora_entrega"
                type="time"
                value={formulario.hora_entrega}
                onChange={cambiarFormulario}
                required
              />

              <label htmlFor="descripcion">Descripción</label>
              <textarea
                id="descripcion"
                name="descripcion"
                value={formulario.descripcion}
                onChange={cambiarFormulario}
                required
              />

              <label htmlFor="instrucciones">Instrucciones</label>
              <textarea
                id="instrucciones"
                name="instrucciones"
                value={formulario.instrucciones}
                onChange={cambiarFormulario}
                required
              />

              <label htmlFor="color">Color del calendario</label>
              <select
                id="color"
                name="color"
                value={formulario.color}
                onChange={cambiarFormulario}
              >
                <option value="azul">Azul</option>
                <option value="morado">Morado</option>
                <option value="verde">Verde</option>
              </select>

              {errorFormulario && (
                <div className="backend-error">
                  {errorFormulario}
                </div>
              )}

              <div className="teacher-form-actions">
                <button
                  type="button"
                  onClick={cerrarFormulario}
                  disabled={guardando}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  disabled={guardando}
                >
                  {guardando
                    ? 'Guardando...'
                    : tareaEditando
                      ? 'Guardar cambios'
                      : 'Crear tarea'}
                </button>
              </div>

            </form>
          </section>
        </div>
      )}

    </main>
  )
}

export default Tareas
