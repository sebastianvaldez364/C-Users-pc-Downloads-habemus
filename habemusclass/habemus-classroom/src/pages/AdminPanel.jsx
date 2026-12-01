import { useEffect, useState } from 'react'
import { API_URL } from '../api'
import { useAuth } from '../context/AuthContext'
import AdminGestionClases from '../components/AdminGestionClases' // NUEVO

const MATERIA_VACIA = {
  codigo: '',
  nombre: '',
  profesor: 'Por asignar',
  descripcion: '',
  modalidad: 'presencial',
  aula: '',
  color: 'azul'
}

function AdminPanel() {
  const { token } = useAuth()
  const [solicitudes, setSolicitudes] = useState([])
  const [materias, setMaterias] = useState([])
  const [asignaciones, setAsignaciones] = useState({})
  const [formulario, setFormulario] = useState(MATERIA_VACIA)
  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')

  // Todas las llamadas administrativas envían el token del administrador.
  const encabezados = {
    Authorization: `Token ${token}`,
    'Content-Type': 'application/json'
  }

  // Recupera solicitudes y materias para mantener el panel actualizado.
  async function cargarDatos() {
    setCargando(true)
    setError('')

    try {
      const [resSolicitudes, resMaterias] = await Promise.all([
        fetch(`${API_URL}/cursos/admin/solicitudes/`, { headers: encabezados }),
        fetch(`${API_URL}/cursos/admin/materias/`, { headers: encabezados })
      ])
      const datosSolicitudes = await resSolicitudes.json()
      const datosMaterias = await resMaterias.json()

      if (!resSolicitudes.ok) throw new Error(datosSolicitudes.detail || 'No se pudieron cargar las solicitudes.')
      if (!resMaterias.ok) throw new Error(datosMaterias.detail || 'No se pudieron cargar las materias.')

      setSolicitudes(datosSolicitudes)
      setMaterias(datosMaterias)
    } catch (err) {
      setError(err.message)
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    cargarDatos()
  }, [token])

  // Aprueba al docente y asigna la materia elegida por el administrador.
  async function aprobarSolicitud(id) {
    const materiaId = asignaciones[id]
    if (!materiaId) {
      setError('Selecciona una materia antes de aprobar al docente.')
      return
    }

    setGuardando(true)
    setError('')
    setMensaje('')

    try {
      const response = await fetch(`${API_URL}/cursos/admin/solicitudes/${id}/aprobar/`, {
        method: 'POST',
        headers: encabezados,
        body: JSON.stringify({ materia_id: Number(materiaId) })
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error || 'No se pudo aprobar la solicitud.')

      setMensaje(data.mensaje)
      await cargarDatos()
    } catch (err) {
      setError(err.message)
    } finally {
      setGuardando(false)
    }
  }

  // Rechaza la solicitud; la cuenta permanece inactiva.
  async function rechazarSolicitud(id) {
    if (!window.confirm('¿Deseas rechazar esta solicitud de docente?')) return

    setGuardando(true)
    setError('')
    setMensaje('')

    try {
      const response = await fetch(`${API_URL}/cursos/admin/solicitudes/${id}/rechazar/`, {
        method: 'POST',
        headers: encabezados
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error || 'No se pudo rechazar la solicitud.')

      setMensaje(data.mensaje)
      await cargarDatos()
    } catch (err) {
      setError(err.message)
    } finally {
      setGuardando(false)
    }
  }

  // Crea una materia que después puede asignarse a un docente aprobado.
  async function crearMateria(event) {
    event.preventDefault()
    setGuardando(true)
    setError('')
    setMensaje('')

    try {
      const response = await fetch(`${API_URL}/cursos/admin/materias/`, {
        method: 'POST',
        headers: encabezados,
        body: JSON.stringify(formulario)
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        const detalle = data.codigo?.[0] || data.nombre?.[0] || data.detail || 'No se pudo crear la materia.'
        throw new Error(detalle)
      }

      setFormulario(MATERIA_VACIA)
      setMensaje('Materia creada correctamente.')
      await cargarDatos()
    } catch (err) {
      setError(err.message)
    } finally {
      setGuardando(false)
    }
  }

  // Elimina una materia después de pedir confirmación.
  async function eliminarMateria(materia) {
    if (!window.confirm(`¿Eliminar la materia "${materia.nombre}"? También se eliminarán sus tareas asociadas.`)) return

    setGuardando(true)
    setError('')
    setMensaje('')

    try {
      const response = await fetch(`${API_URL}/cursos/admin/materias/${materia.id}/`, {
        method: 'DELETE',
        headers: encabezados
      })
      if (!response.ok) throw new Error('No se pudo eliminar la materia.')

      setMensaje('Materia eliminada correctamente.')
      await cargarDatos()
    } catch (err) {
      setError(err.message)
    } finally {
      setGuardando(false)
    }
  }

  const pendientes = solicitudes.filter((item) => item.estado === 'pendiente')

  return (
    <main className="admin-page">
      <header className="admin-header">
        <span>Administración de Habemus</span>
        <h1>Panel de administrador</h1>
        <p>Gestiona solicitudes de docentes y materias de la plataforma.</p>
      </header>

      {error && <div className="backend-error" role="alert">{error}</div>}
      {mensaje && <div className="backend-message" role="status">{mensaje}</div>}

      {cargando ? <p>Cargando información administrativa...</p> : (
        <>
          <section className="admin-section">
            <h2>Solicitudes de docentes</h2>
            <p>Solicitudes pendientes: {pendientes.length}</p>

            {pendientes.length === 0 ? <p>No hay solicitudes pendientes.</p> : (
              pendientes.map((solicitud) => (
                <article className="admin-item" key={solicitud.id}>
                  <div>
                    <h3>{solicitud.usuario.nombre || solicitud.usuario.username}</h3>
                    <p>{solicitud.usuario.email}</p>
                    <small>Usuario: {solicitud.usuario.username}</small>
                  </div>

                  <label>
                    Materia que impartirá
                    <select
                      value={asignaciones[solicitud.id] || ''}
                      onChange={(event) => setAsignaciones((actual) => ({
                        ...actual,
                        [solicitud.id]: event.target.value
                      }))}
                    >
                      <option value="">Selecciona una materia</option>
                      {materias.filter((materia) => !materia.docente).map((materia) => (
                        <option key={materia.id} value={materia.id}>
                          {materia.nombre} ({materia.codigo})
                        </option>
                      ))}
                    </select>
                  </label>

                  <div className="admin-actions">
                    <button type="button" disabled={guardando} onClick={() => aprobarSolicitud(solicitud.id)}>Aprobar</button>
                    <button type="button" className="admin-reject" disabled={guardando} onClick={() => rechazarSolicitud(solicitud.id)}>Rechazar</button>
                  </div>
                </article>
              ))
            )}
          </section>

          <section className="admin-section">
            <h2>Crear materia</h2>
            <form className="admin-form" onSubmit={crearMateria}>
              <label>Código
                <input name="codigo" value={formulario.codigo} onChange={(e) => setFormulario((v) => ({ ...v, codigo: e.target.value }))} required maxLength="20" />
              </label>
              <label>Nombre de la materia
                <input name="nombre" value={formulario.nombre} onChange={(e) => setFormulario((v) => ({ ...v, nombre: e.target.value }))} required maxLength="150" />
              </label>
              <label>Descripción
                <textarea name="descripcion" value={formulario.descripcion} onChange={(e) => setFormulario((v) => ({ ...v, descripcion: e.target.value }))} rows="3" />
              </label>
              <label>Modalidad
                <select name="modalidad" value={formulario.modalidad} onChange={(e) => setFormulario((v) => ({ ...v, modalidad: e.target.value }))}>
                  <option value="presencial">Presencial</option>
                  <option value="en_linea">En línea</option>
                </select>
              </label>
              <label>Aula
                <input name="aula" value={formulario.aula} onChange={(e) => setFormulario((v) => ({ ...v, aula: e.target.value }))} />
              </label>
              <label>Color
                <select name="color" value={formulario.color} onChange={(e) => setFormulario((v) => ({ ...v, color: e.target.value }))}>
                  <option value="azul">Azul</option>
                  <option value="morado">Morado</option>
                  <option value="verde">Verde</option>
                </select>
              </label>
              <button type="submit" disabled={guardando}>{guardando ? 'Guardando...' : 'Crear materia'}</button>
            </form>
          </section>

          <section className="admin-section">
            <h2>Materias registradas</h2>
            {materias.length === 0 ? <p>No hay materias registradas.</p> : materias.map((materia) => (
              <article className="admin-item" key={materia.id}>
                <div>
                  <h3>{materia.nombre}</h3>
                  <p>{materia.codigo} · {materia.modalidad}</p>
                  <small>Docente: {materia.docente || 'Sin asignar'}</small>
                </div>
                <button type="button" className="admin-reject" disabled={guardando} onClick={() => eliminarMateria(materia)}>Eliminar</button>
              </article>
            ))}
          </section>
        </>
      )}

      {/* NUEVO: control de clases e integrantes (docentes, alumnos y códigos) */}
      {materias.length > 0 && (
        <AdminGestionClases materias={materias} onCambio={cargarDatos} />
      )}
    </main>
  )
}

export default AdminPanel
