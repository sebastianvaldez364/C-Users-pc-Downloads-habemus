// NUEVO: control de clases e integrantes para el administrador.
//
// Se muestra dentro de pages/AdminPanel.jsx, debajo de "Materias registradas".
// Recibe la lista de materias que ya carga AdminPanel y usa los endpoints
// administrativos de /api/cursos/admin/ (los nuevos están en
// cursos/admin_api.py).
//
// Reglas:
// - Una clase solo tiene un docente activo.
// - Dar de baja a un docente NO elimina su cuenta.
// - Un docente aprobado puede recibir otra clase sin una nueva solicitud.
// - El código de la clase es el que los alumnos usan para inscribirse.

import { useCallback, useEffect, useState } from 'react'

import { API_URL } from '../api'
import { useAuth } from '../context/AuthContext'

function AdminGestionClases({ materias, onCambio }) {
  const { token } = useAuth()

  const [docentes, setDocentes] = useState([])
  const [abierta, setAbierta] = useState(null)
  const [integrantes, setIntegrantes] = useState({})
  const [seleccion, setSeleccion] = useState({})
  const [nuevoAlumno, setNuevoAlumno] = useState({})
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')

  // Llamada a la API administrativa con el token del administrador.
  const llamar = useCallback(async (ruta, metodo = 'GET', cuerpo) => {
    const respuesta = await fetch(`${API_URL}/cursos/admin/${ruta}`, {
      method: metodo,
      headers: {
        Authorization: `Token ${token}`,
        'Content-Type': 'application/json'
      },
      body: cuerpo ? JSON.stringify(cuerpo) : undefined
    })

    const datos = await respuesta.json().catch(() => ({}))

    if (!respuesta.ok) {
      throw new Error(
        datos.error || datos.detail || 'No se pudo completar la acción.'
      )
    }

    return datos
  }, [token])

  // Docentes aprobados y las clases que imparte cada uno.
  const recargarDocentes = useCallback(async () => {
    try {
      setDocentes(await llamar('docentes/'))
    } catch (err) {
      setError(err.message)
    }
  }, [llamar])

  useEffect(() => {
    recargarDocentes()
  }, [recargarDocentes])

  async function cargarIntegrantes(materiaId) {
    try {
      const datos = await llamar(`materias/${materiaId}/integrantes/`)
      setIntegrantes((actual) => ({ ...actual, [materiaId]: datos }))
    } catch (err) {
      setError(err.message)
    }
  }

  // Ejecuta una acción, muestra el mensaje y devuelve el resultado (o null).
  async function ejecutar(accion, textoOk) {
    setOcupado(true)
    setError('')
    setMensaje('')

    try {
      const resultado = await accion()
      setMensaje(textoOk || resultado?.mensaje || '')
      return resultado
    } catch (err) {
      setError(err.message)
      return null
    } finally {
      setOcupado(false)
    }
  }

  async function asignarDocente(materia) {
    const docenteId = seleccion[materia.id]

    if (!docenteId) {
      setError('Selecciona un docente aprobado.')
      setMensaje('')
      return
    }

    const resultado = await ejecutar(() =>
      llamar(`materias/${materia.id}/docente/`, 'POST', {
        docente_id: Number(docenteId)
      })
    )

    if (resultado) {
      setSeleccion((actual) => ({ ...actual, [materia.id]: '' }))
      await recargarDocentes()
      if (onCambio) onCambio()
      if (abierta === materia.id) await cargarIntegrantes(materia.id)
    }
  }

  async function darDeBaja(materia, nombreDocente) {
    const confirmar = window.confirm(
      `¿Dar de baja a ${nombreDocente} de "${materia.nombre}"?\n\n` +
      'Su cuenta no se elimina y podrá recibir otra clase.'
    )

    if (!confirmar) return

    const resultado = await ejecutar(() =>
      llamar(`materias/${materia.id}/docente/`, 'DELETE')
    )

    if (resultado) {
      await recargarDocentes()
      if (onCambio) onCambio()
      if (abierta === materia.id) await cargarIntegrantes(materia.id)
    }
  }

  function alternarIntegrantes(materia) {
    if (abierta === materia.id) {
      setAbierta(null)
      return
    }

    setAbierta(materia.id)
    cargarIntegrantes(materia.id)
  }

  async function agregarAlumno(event, materia) {
    event.preventDefault()

    const identificador = (nuevoAlumno[materia.id] || '').trim()

    if (!identificador) {
      setError('Escribe el correo o el usuario del alumno.')
      setMensaje('')
      return
    }

    const resultado = await ejecutar(
      () =>
        llamar(`materias/${materia.id}/integrantes/`, 'POST', { identificador }),
      'Alumno agregado a la clase.'
    )

    if (resultado) {
      setIntegrantes((actual) => ({ ...actual, [materia.id]: resultado }))
      setNuevoAlumno((actual) => ({ ...actual, [materia.id]: '' }))
    }
  }

  async function quitarAlumno(materia, alumno) {
    const confirmar = window.confirm(
      `¿Quitar a ${alumno.nombre} de "${materia.nombre}"?\n\n` +
      'Su cuenta no se elimina.'
    )

    if (!confirmar) return

    const resultado = await ejecutar(() =>
      llamar(`materias/${materia.id}/alumnos/${alumno.id}/`, 'DELETE')
    )

    if (resultado) await cargarIntegrantes(materia.id)
  }

  async function copiarCodigo(codigo) {
    try {
      await navigator.clipboard.writeText(codigo)
      setError('')
      setMensaje(`Código ${codigo} copiado.`)
    } catch {
      setMensaje('')
      setError('No se pudo copiar. Selecciona el código y cópialo a mano.')
    }
  }

  // Docente actual de cada clase, según la lista de docentes aprobados.
  const docentePorMateria = {}

  docentes.forEach((docente) => {
    docente.materias.forEach((materia) => {
      docentePorMateria[materia.id] = docente
    })
  })

  return (
    <section className="admin-section gestion-clases">
      <h2>Gestión de clases e integrantes</h2>

      <p>
        Controla quién imparte cada clase y quiénes la integran. Los alumnos
        se inscriben con el código de la clase.
      </p>

      {error && <div className="backend-error" role="alert">{error}</div>}
      {mensaje && <div className="backend-message" role="status">{mensaje}</div>}

      {materias.length === 0 && <p>No hay clases registradas.</p>}

      {materias.map((materia) => {
        const docenteActual =
          docentePorMateria[materia.id] ||
          (materia.docente ? { nombre: materia.docente } : null)

        const datos = integrantes[materia.id]

        return (
          <article className="gestion-clase" key={materia.id}>

            <header className="gestion-clase-encabezado">
              <div>
                <h3>{materia.nombre}</h3>
                <small>{materia.modalidad === 'en_linea' ? 'En línea' : 'Presencial'}</small>
              </div>

              <div className="gestion-codigo">
                <span>Código de inscripción</span>
                <code>{materia.codigo}</code>
                <button
                  type="button"
                  className="admin-reject"
                  onClick={() => copiarCodigo(materia.codigo)}
                >
                  Copiar
                </button>
              </div>
            </header>

            {/* Docente de la clase */}
            <div className="gestion-docente">
              {docenteActual ? (
                <>
                  <p>
                    Docente: <strong>{docenteActual.nombre}</strong>
                  </p>

                  <button
                    type="button"
                    className="admin-reject"
                    disabled={ocupado}
                    onClick={() => darDeBaja(materia, docenteActual.nombre)}
                  >
                    Dar de baja de la clase
                  </button>
                </>
              ) : (
                <>
                  <p>Sin docente asignado.</p>

                  <div className="gestion-asignar">
                    <select
                      aria-label={`Docente para ${materia.nombre}`}
                      value={seleccion[materia.id] || ''}
                      onChange={(event) =>
                        setSeleccion((actual) => ({
                          ...actual,
                          [materia.id]: event.target.value
                        }))
                      }
                    >
                      <option value="">Selecciona un docente aprobado</option>

                      {docentes.map((docente) => (
                        <option key={docente.id} value={docente.id}>
                          {docente.nombre} ·{' '}
                          {docente.materias.length === 0
                            ? 'sin clases'
                            : `${docente.materias.length} ${
                                docente.materias.length === 1 ? 'clase' : 'clases'
                              }`}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      disabled={ocupado}
                      onClick={() => asignarDocente(materia)}
                    >
                      Asignar
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* Integrantes */}
            <button
              type="button"
              className="gestion-ver-integrantes"
              aria-expanded={abierta === materia.id}
              onClick={() => alternarIntegrantes(materia)}
            >
              {abierta === materia.id ? 'Ocultar integrantes' : 'Ver integrantes'}
            </button>

            {abierta === materia.id && (
              <div className="gestion-integrantes">
                {!datos ? (
                  <p>Cargando integrantes...</p>
                ) : (
                  <>
                    <h4>Alumnos ({datos.total_alumnos})</h4>

                    {datos.alumnos.length === 0 ? (
                      <p>Todavía no hay alumnos en esta clase.</p>
                    ) : (
                      <ul>
                        {datos.alumnos.map((alumno) => (
                          <li key={alumno.id}>
                            <div>
                              <strong>{alumno.nombre}</strong>
                              <small>{alumno.email || alumno.username}</small>
                            </div>

                            <button
                              type="button"
                              className="admin-reject"
                              disabled={ocupado}
                              onClick={() => quitarAlumno(materia, alumno)}
                            >
                              Quitar
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}

                    <form
                      className="gestion-agregar"
                      onSubmit={(event) => agregarAlumno(event, materia)}
                    >
                      <input
                        type="text"
                        aria-label={`Correo o usuario del alumno para ${materia.nombre}`}
                        placeholder="Correo o usuario del alumno"
                        value={nuevoAlumno[materia.id] || ''}
                        onChange={(event) =>
                          setNuevoAlumno((actual) => ({
                            ...actual,
                            [materia.id]: event.target.value
                          }))
                        }
                      />

                      <button type="submit" disabled={ocupado}>
                        Agregar alumno
                      </button>
                    </form>
                  </>
                )}
              </div>
            )}

          </article>
        )
      })}
    </section>
  )
}

export default AdminGestionClases
