import { useState } from 'react'
import { Link } from 'react-router-dom'

import EstadoCarga from '../components/EstadoCarga'
import { useAjustes } from '../context/useAjustes'
import { useApi } from '../hooks/useApi'
import { CATEGORIAS_APOYO, infoCategoria } from '../utils/apoyo' // NUEVO

const MAX_RESUMEN = 170

// Recorta la descripción para mostrarla como un breve resumen.
function resumir(texto) {
  if (!texto) return ''
  return texto.length > MAX_RESUMEN
    ? `${texto.slice(0, MAX_RESUMEN).trim()}…`
    : texto
}

/**
 * Página de Apoyo.
 *
 * Muestra solo material de apoyo, clasificado por categorías
 * (temas de materias, ayuda para discapacidades, libros virtuales...).
 * Cada material es una tarjeta en una lista vertical con un breve
 * resumen; al abrirlo se ve el detalle completo.
 *
 * Alumnos y docentes ven lo mismo. La información viene del backend
 * (/api/apoyo/).
 */
function Apoyo() {

  const { t, idioma } = useAjustes()

  const resultado = useApi('/apoyo/', idioma)

  // Filtros de la página.
  const [categoria, setCategoria] = useState('todos')
  const [busqueda, setBusqueda] = useState('')

  const todos = resultado.datos || []
  const texto = busqueda.trim().toLowerCase()

  const recursos = todos.filter((recurso) =>
    (categoria === 'todos' || recurso.categoria === categoria) &&
    (!texto ||
      `${recurso.titulo} ${recurso.descripcion}`.toLowerCase().includes(texto))
  )

  // Cantidad de materiales de cada categoría para las pestañas.
  const cantidad = (valor) =>
    todos.filter((recurso) => recurso.categoria === valor).length

  const pestanas = [
    { valor: 'todos', texto: t('apoyo_todos'), total: todos.length },
    ...CATEGORIAS_APOYO.map((item) => ({
      valor: item.valor,
      texto: t(item.clave),
      total: cantidad(item.valor)
    }))
  ]

  return (
    <main className="apoyo-page">

      <section className="welcome">
        <h1>{t('apoyo_titulo')}</h1>
        <p>{t('apoyo_sub')}</p>
      </section>

      {/* Filtro por categoría y buscador */}
      <section className="apoyo-tools">

        <div className="apoyo-tabs" role="group" aria-label={t('apoyo_categorias')}>

          {pestanas.map((pestana) => (
            <button
              type="button"
              key={pestana.valor}
              className={`apoyo-tab ${
                categoria === pestana.valor ? 'apoyo-tab-activa' : ''
              }`}
              aria-pressed={categoria === pestana.valor}
              onClick={() => setCategoria(pestana.valor)}
            >
              {pestana.texto} ({pestana.total})
            </button>
          ))}

        </div>

        <input
          type="search"
          className="apoyo-buscador"
          value={busqueda}
          onChange={(event) => setBusqueda(event.target.value)}
          placeholder={t('apoyo_buscar')}
          aria-label={t('apoyo_buscar')}
        />

      </section>

      {categoria === 'accesibilidad' && (
        <div className="backend-message">
          {t('apoyo_nota_accesibilidad')}
        </div>
      )}

      <EstadoCarga
        cargando={resultado.cargando}
        error={resultado.error}
      />

      {/* Lista vertical de materiales */}
      <ul className="apoyo-lista">

        {recursos.map((recurso) => {

          const info = infoCategoria(recurso.categoria)

          return (
            <li
              className={`apoyo-item apoyo-item-${info.color}`}
              key={recurso.id}
            >

              <div className="apoyo-item-icono" aria-hidden="true">
                {info.icono}
              </div>

              <div className="apoyo-item-cuerpo">

                <div className="apoyo-item-top">
                  <span className="apoyo-item-categoria">
                    {t(info.clave)}
                  </span>

                  <span className="apoyo-item-formato">
                    {t(`apoyo_formato_${recurso.tipo}`)}
                  </span>
                </div>

                <h2>
                  <Link to={`/apoyo/${recurso.id}`}>{recurso.titulo}</Link>
                </h2>

                <p className="apoyo-item-resumen">
                  {resumir(recurso.descripcion)}
                </p>

                {(recurso.dirigido_a || recurso.materia) && (
                  <p className="apoyo-item-datos">
                    {recurso.dirigido_a && (
                      <span>{t('dirigido_a')}: {recurso.dirigido_a}</span>
                    )}
                    {recurso.materia && (
                      <span>{t('materia_relacionada')}: {recurso.materia}</span>
                    )}
                  </p>
                )}

              </div>

              <Link
                className="apoyo-item-boton"
                to={`/apoyo/${recurso.id}`}
              >
                {t('apoyo_ver_material')}
              </Link>

            </li>
          )
        })}

      </ul>

      {!resultado.cargando &&
        !resultado.error &&
        recursos.length === 0 && (
        <div className="no-courses">
          <h3>{t('apoyo_vacio')}</h3>
        </div>
      )}

    </main>
  )
}

export default Apoyo
