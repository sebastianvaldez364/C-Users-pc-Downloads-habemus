// NUEVO: formulario moderno para crear y editar tareas (docente).
//
// Reemplaza únicamente el bloque visual del formulario que estaba en
// pages/Tareas.jsx. No tiene lógica propia de guardado: usa las mismas
// funciones y el mismo estado que ya existían en Tareas.jsx
// (formulario, cambiarFormulario, guardarTarea, cerrarFormulario...).

import { useEffect, useRef } from 'react'

import { useAjustes } from '../context/useAjustes'
import { crearFecha, fechaATexto, fechaLarga } from '../utils/fechas'

// Colores disponibles en el calendario (los mismos que ya usa el proyecto).
const COLORES = [
  { valor: 'azul', nombre: 'Azul' },
  { valor: 'morado', nombre: 'Morado' },
  { valor: 'verde', nombre: 'Verde' }
]

// Devuelve la fecha de hoy más N días en formato AAAA-MM-DD.
function fechaEnDias(dias) {
  const fecha = new Date()
  fecha.setDate(fecha.getDate() + dias)
  return fechaATexto(fecha)
}

function FormularioTarea({
  tareaEditando,
  formulario,
  cursos,
  guardando,
  error,
  alCambiar,
  alGuardar,
  alCerrar
}) {
  const { locale } = useAjustes()
  const campoTitulo = useRef(null)

  const editando = Boolean(tareaEditando)

  // Al abrir el formulario el cursor queda en el título.
  useEffect(() => {
    campoTitulo.current?.focus()
  }, [])

  // La tecla Escape cierra el formulario.
  useEffect(() => {
    const alPresionar = (event) => {
      if (event.key === 'Escape' && !guardando) alCerrar()
    }

    window.addEventListener('keydown', alPresionar)
    return () => window.removeEventListener('keydown', alPresionar)
  }, [alCerrar, guardando])

  // Las fechas rápidas reutilizan el mismo manejador de cambios.
  const elegirFecha = (valor) => {
    alCambiar({ target: { name: 'fecha_entrega', value: valor } })
  }

  const hayFecha = Boolean(formulario.fecha_entrega)

  const fechaPasada =
    hayFecha &&
    Boolean(formulario.hora_entrega) &&
    crearFecha(formulario.fecha_entrega, formulario.hora_entrega) < new Date()

  const cantidadInstrucciones = formulario.instrucciones
    .split('\n')
    .filter((linea) => linea.trim() !== '').length

  return (
    <div
      className="task-overlay formtarea-overlay"
      onMouseDown={(event) => {
        // Un clic en el fondo oscuro cierra el formulario.
        if (event.target === event.currentTarget && !guardando) alCerrar()
      }}
    >
      <section
        className="formtarea"
        role="dialog"
        aria-modal="true"
        aria-labelledby="formtarea-titulo"
      >
        <header className="formtarea-header">
          <div>
            <span className="formtarea-etiqueta">
              {editando ? 'Editar actividad' : 'Nueva actividad'}
            </span>

            <h2 id="formtarea-titulo">
              {editando ? tareaEditando.titulo : 'Crear tarea'}
            </h2>

            <p>
              Completa los datos de la actividad. Los alumnos la verán
              en su calendario y en su lista de tareas.
            </p>
          </div>

          <button
            type="button"
            className="formtarea-cerrar"
            onClick={alCerrar}
            disabled={guardando}
            aria-label="Cerrar formulario"
          >
            ×
          </button>
        </header>

        <form className="formtarea-form" onSubmit={alGuardar}>
          <div className="formtarea-cuerpo">

            {/* ---------- 1. Información general ---------- */}
            <fieldset className="formtarea-grupo">
              <legend>
                <span className="formtarea-paso">1</span>
                Información general
              </legend>

              <div className="formtarea-campo">
                <label htmlFor="titulo">Título de la actividad</label>
                <input
                  id="titulo"
                  name="titulo"
                  type="text"
                  ref={campoTitulo}
                  value={formulario.titulo}
                  onChange={alCambiar}
                  placeholder="Ej. Práctica 3: Modelos en Django"
                  required
                  maxLength={200}
                />
                <small className="formtarea-ayuda">
                  {formulario.titulo.length}/200 caracteres
                </small>
              </div>

              <div className="formtarea-campo">
                <label htmlFor="materia">Materia</label>
                <select
                  id="materia"
                  name="materia"
                  value={formulario.materia}
                  onChange={alCambiar}
                  required
                >
                  <option value="">Selecciona una materia</option>

                  {cursos.map((curso) => (
                    <option key={curso.id} value={curso.id}>
                      {curso.nombre}
                    </option>
                  ))}
                </select>
              </div>
            </fieldset>

            {/* ---------- 2. Fecha y hora de entrega ---------- */}
            <fieldset className="formtarea-grupo">
              <legend>
                <span className="formtarea-paso">2</span>
                Fecha y hora de entrega
              </legend>

              <div className="formtarea-rapidas" role="group" aria-label="Fechas rápidas">
                <button type="button" onClick={() => elegirFecha(fechaEnDias(0))}>
                  Hoy
                </button>
                <button type="button" onClick={() => elegirFecha(fechaEnDias(1))}>
                  Mañana
                </button>
                <button type="button" onClick={() => elegirFecha(fechaEnDias(7))}>
                  En una semana
                </button>
              </div>

              <div className="formtarea-fila">
                <div className="formtarea-campo">
                  <label htmlFor="fecha_entrega">Fecha</label>
                  <input
                    id="fecha_entrega"
                    name="fecha_entrega"
                    type="date"
                    value={formulario.fecha_entrega}
                    onChange={alCambiar}
                    required
                  />
                </div>

                <div className="formtarea-campo">
                  <label htmlFor="hora_entrega">Hora límite</label>
                  <input
                    id="hora_entrega"
                    name="hora_entrega"
                    type="time"
                    value={formulario.hora_entrega}
                    onChange={alCambiar}
                    required
                  />
                </div>
              </div>

              {hayFecha && (
                <p
                  className={`formtarea-resumen ${
                    fechaPasada ? 'formtarea-resumen-alerta' : ''
                  }`}
                >
                  {fechaPasada
                    ? 'Esta fecha ya pasó: los alumnos verán la actividad como vencida.'
                    : `Los alumnos entregan hasta el ${fechaLarga(
                        formulario.fecha_entrega,
                        locale
                      )} a las ${formulario.hora_entrega}.`}
                </p>
              )}
            </fieldset>

            {/* ---------- 3. Contenido ---------- */}
            <fieldset className="formtarea-grupo">
              <legend>
                <span className="formtarea-paso">3</span>
                Contenido de la actividad
              </legend>

              <div className="formtarea-campo">
                <label htmlFor="descripcion">Descripción</label>
                <textarea
                  id="descripcion"
                  name="descripcion"
                  rows={3}
                  value={formulario.descripcion}
                  onChange={alCambiar}
                  placeholder="Explica brevemente de qué trata la actividad."
                  required
                />
              </div>

              <div className="formtarea-campo">
                <label htmlFor="instrucciones">Instrucciones</label>
                <textarea
                  id="instrucciones"
                  name="instrucciones"
                  rows={5}
                  value={formulario.instrucciones}
                  onChange={alCambiar}
                  placeholder={'Escribe un paso por línea:\nLee el material de la clase.\nResuelve los ejercicios.\nSube tu archivo en PDF.'}
                  required
                />
                <small className="formtarea-ayuda">
                  Escribe una instrucción por línea; el alumno las verá como
                  una lista numerada
                  {cantidadInstrucciones > 0
                    ? ` (${cantidadInstrucciones} ${
                        cantidadInstrucciones === 1 ? 'paso' : 'pasos'
                      }).`
                    : '.'}
                </small>
              </div>
            </fieldset>

            {/* ---------- 4. Color ---------- */}
            <fieldset className="formtarea-grupo">
              <legend>
                <span className="formtarea-paso">4</span>
                Color en el calendario
              </legend>

              <div className="formtarea-colores">
                {COLORES.map((color) => (
                  <label
                    key={color.valor}
                    className={`formtarea-color formtarea-color-${color.valor} ${
                      formulario.color === color.valor
                        ? 'formtarea-color-activo'
                        : ''
                    }`}
                  >
                    <input
                      type="radio"
                      name="color"
                      value={color.valor}
                      checked={formulario.color === color.valor}
                      onChange={alCambiar}
                    />
                    <span className="formtarea-muestra" aria-hidden="true" />
                    {color.nombre}
                  </label>
                ))}
              </div>
            </fieldset>

          </div>

          <footer className="formtarea-pie">
            {error && (
              <div className="backend-error" role="alert">
                {error}
              </div>
            )}

            <div className="formtarea-acciones">
              <button
                type="button"
                className="formtarea-cancelar"
                onClick={alCerrar}
                disabled={guardando}
              >
                Cancelar
              </button>

              <button
                type="submit"
                className="formtarea-guardar"
                disabled={guardando}
              >
                {guardando
                  ? 'Guardando...'
                  : editando
                    ? 'Guardar cambios'
                    : 'Crear tarea'}
              </button>
            </div>
          </footer>
        </form>
      </section>
    </div>
  )
}

export default FormularioTarea
