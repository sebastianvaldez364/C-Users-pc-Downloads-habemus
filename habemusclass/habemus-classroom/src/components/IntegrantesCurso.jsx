// NUEVO: integrantes de una clase (solo lo ve el docente de esa clase).
//
// Se muestra dentro de pages/CursoPagina.jsx. Usa el hook useApi y el
// componente EstadoCarga que ya existen en el proyecto.
// El backend (GET /api/cursos/<id>/integrantes/) solo responde al docente
// que imparte la clase.

import { useState } from 'react'

import EstadoCarga from './EstadoCarga'
import { useAjustes } from '../context/useAjustes'
import { useApi } from '../hooks/useApi'

// Iniciales para el círculo de cada persona: "Ana López" -> "AL".
function iniciales(nombre) {
  return nombre
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((palabra) => palabra[0].toUpperCase())
    .join('')
}

function IntegrantesCurso({ cursoId }) {
  const { idioma } = useAjustes()

  const resultado = useApi(`/cursos/${cursoId}/integrantes/`, idioma)
  const [busqueda, setBusqueda] = useState('')

  const datos = resultado.datos
  const alumnos = datos?.alumnos || []

  const texto = busqueda.trim().toLowerCase()

  const alumnosFiltrados = texto
    ? alumnos.filter((alumno) =>
        `${alumno.nombre} ${alumno.email} ${alumno.username}`
          .toLowerCase()
          .includes(texto)
      )
    : alumnos

  return (
    <section className="curso-card integrantes-curso">
      <div className="integrantes-encabezado">
        <h2>👥 Integrantes de la clase</h2>

        {datos && (
          <span className="integrantes-contador">
            {datos.total_alumnos}{' '}
            {datos.total_alumnos === 1 ? 'alumno' : 'alumnos'}
          </span>
        )}
      </div>

      <EstadoCarga cargando={resultado.cargando} error={resultado.error} />

      {datos && (
        <>
          {datos.docente && (
            <div className="integrante integrante-docente">
              <span className="integrante-avatar" aria-hidden="true">
                {iniciales(datos.docente.nombre)}
              </span>

              <div>
                <strong>{datos.docente.nombre}</strong>
                <small>Docente de la clase</small>
              </div>
            </div>
          )}

          {alumnos.length === 0 ? (
            <p className="curso-vacio">
              Todavía no hay alumnos inscritos. Pueden unirse con el código{' '}
              <strong>{datos.curso.codigo}</strong> que entrega el
              administrador.
            </p>
          ) : (
            <>
              <input
                type="search"
                className="integrantes-buscador"
                value={busqueda}
                onChange={(event) => setBusqueda(event.target.value)}
                placeholder="Buscar alumno por nombre o correo"
                aria-label="Buscar alumno"
              />

              <ul className="integrantes-lista">
                {alumnosFiltrados.map((alumno) => (
                  <li className="integrante" key={alumno.id}>
                    <span className="integrante-avatar" aria-hidden="true">
                      {iniciales(alumno.nombre)}
                    </span>

                    <div>
                      <strong>{alumno.nombre}</strong>
                      <small>{alumno.email || alumno.username}</small>
                    </div>
                  </li>
                ))}
              </ul>

              {alumnosFiltrados.length === 0 && (
                <p className="curso-vacio">
                  No se encontraron alumnos con esa búsqueda.
                </p>
              )}
            </>
          )}
        </>
      )}
    </section>
  )
}

export default IntegrantesCurso
