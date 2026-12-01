import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { API_URL } from '../api'
import { useAuth } from '../context/AuthContext'

function EntregasDocente() {
  const { id } = useParams()
  const { token } = useAuth()
  const [tarea, setTarea] = useState(null)
  const [entregas, setEntregas] = useState([])
  const [calificaciones, setCalificaciones] = useState({})
  const [comentarios, setComentarios] = useState({})
  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(null)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')

  // Consulta la tarea y la lista de alumnos con su estado de entrega.
  async function cargarDatos() {
    setCargando(true)
    setError('')

    try {
      const headers = { Authorization: `Token ${token}` }
      const [respuestaTarea, respuestaEntregas] = await Promise.all([
        fetch(`${API_URL}/tareas/${id}/`, { headers }),
        fetch(`${API_URL}/tareas/${id}/entregas/`, { headers })
      ])

      const datosTarea = await respuestaTarea.json()
      const datosEntregas = await respuestaEntregas.json()

      if (!respuestaTarea.ok) {
        throw new Error(datosTarea.detail || 'No se pudo consultar la tarea.')
      }
      if (!respuestaEntregas.ok) {
        throw new Error(datosEntregas.error || 'No se pudieron consultar las entregas.')
      }

      setTarea(datosTarea)
      setEntregas(datosEntregas)

      // Conserva en los campos las notas y observaciones ya guardadas.
      const notas = {}
      const observaciones = {}
      datosEntregas.forEach((item) => {
        if (item.entrega) {
          notas[item.entrega.id] = item.entrega.calificacion ?? ''
          observaciones[item.entrega.id] = item.entrega.comentarios ?? ''
        }
      })
      setCalificaciones(notas)
      setComentarios(observaciones)
    } catch (err) {
      setError(err.message)
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    cargarDatos()
  }, [id, token])

  // Valida y guarda una calificación dentro del rango permitido.
  async function calificar(entregaId) {
    const nota = Number(calificaciones[entregaId])

    if (!Number.isFinite(nota) || nota < 1 || nota > 10) {
      setError('La calificación debe estar entre 1 y 10.')
      return
    }

    setGuardando(entregaId)
    setError('')
    setMensaje('')

    try {
      const response = await fetch(`${API_URL}/tareas/entregas/${entregaId}/calificar/`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Token ${token}`
        },
        body: JSON.stringify({
          calificacion: nota,
          comentarios: comentarios[entregaId] || ''
        })
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'No se pudo guardar la calificación.')

      setMensaje('Calificación guardada correctamente.')
      await cargarDatos()
    } catch (err) {
      setError(err.message)
    } finally {
      setGuardando(null)
    }
  }

  if (cargando) {
    return <main className="detalle-page"><p>Cargando entregas...</p></main>
  }

  return (
    <main className="detalle-page">
      <Link to="/tareas" className="volver-enlace">Volver a gestión de tareas</Link>

      <section className="detalle-header">
        <span className="detalle-materia">Panel del docente</span>
        <h1>{tarea?.titulo || 'Revisión de entregas'}</h1>
        <p>{tarea?.curso}</p>
      </section>

      {error && <div className="backend-error" role="alert">{error}</div>}
      {mensaje && <div className="backend-message" role="status">{mensaje}</div>}

      <section className="detalle-card">
        <h2>Entregas de alumnos</h2>
        <p>Total de alumnos: {entregas.length}</p>
        <p>Entregas recibidas: {entregas.filter((item) => item.entrega).length}</p>

        {entregas.length === 0 && <p>No hay alumnos inscritos en esta materia.</p>}

        {entregas.map((item) => {
          const entrega = item.entrega
          const calificada = entrega?.estado === 'calificada'

          return (
            <article className="teacher-delivery-card" key={item.alumno.id}>
              <h3>{item.alumno.nombre}</h3>

              {!entrega ? <p>Estado: Pendiente de entrega</p> : (
                <>
                  <p>Estado: {calificada ? 'Calificado' : 'Enviado'}</p>
                  <p>Fecha de envío: {new Date(entrega.fecha_envio).toLocaleString('es-MX')}</p>

                  {entrega.archivo && (
                    <p>
                      <a href={entrega.archivo} target="_blank" rel="noreferrer">
                        Abrir archivo recibido
                      </a>
                    </p>
                  )}

                  {calificada ? (
                    <>
                      <p><strong>Calificación: {entrega.calificacion}/10</strong></p>
                      {entrega.comentarios && <p>Observaciones: {entrega.comentarios}</p>}
                    </>
                  ) : (
                    <div className="teacher-grade-form">
                      <label htmlFor={`nota-${entrega.id}`}>Calificación (1 al 10)</label>
                      <input
                        id={`nota-${entrega.id}`}
                        type="number"
                        min="1"
                        max="10"
                        step="0.1"
                        value={calificaciones[entrega.id] ?? ''}
                        onChange={(event) => setCalificaciones((actual) => ({
                          ...actual,
                          [entrega.id]: event.target.value
                        }))}
                      />

                      <label htmlFor={`comentario-${entrega.id}`}>Comentarios para el alumno</label>
                      <textarea
                        id={`comentario-${entrega.id}`}
                        rows="3"
                        value={comentarios[entrega.id] ?? ''}
                        onChange={(event) => setComentarios((actual) => ({
                          ...actual,
                          [entrega.id]: event.target.value
                        }))}
                      />

                      <button
                        type="button"
                        onClick={() => calificar(entrega.id)}
                        disabled={guardando === entrega.id}
                      >
                        {guardando === entrega.id ? 'Guardando...' : 'Guardar calificación'}
                      </button>
                    </div>
                  )}
                </>
              )}
            </article>
          )
        })}
      </section>
    </main>
  )
}

export default EntregasDocente
