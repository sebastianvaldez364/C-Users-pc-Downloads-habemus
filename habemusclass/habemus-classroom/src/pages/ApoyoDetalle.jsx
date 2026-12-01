// NUEVO: página de un material de apoyo (se abre desde la lista de Apoyo).
//
// La pueden abrir alumnos y docentes. Muestra la descripción completa y,
// si el material tiene un enlace, un botón para abrirlo en otra pestaña.
// Usa el hook useApi y el componente EstadoCarga que ya existen.

import { Link, useParams } from 'react-router-dom'

import EstadoCarga from '../components/EstadoCarga'
import { useAjustes } from '../context/useAjustes'
import { useApi } from '../hooks/useApi'
import { infoCategoria } from '../utils/apoyo'

function ApoyoDetalle() {
  const { id } = useParams()
  const { t, idioma } = useAjustes()

  const resultado = useApi(`/apoyo/${id}/`, idioma)

  const volver = (
    <Link to="/apoyo" className="volver-enlace">
      {t('apoyo_volver')}
    </Link>
  )

  if (resultado.cargando) {
    return (
      <main className="apoyo-page apoyo-detalle">
        {volver}
        <EstadoCarga cargando={true} error={false} />
      </main>
    )
  }

  if (resultado.error || !resultado.datos) {
    return (
      <main className="apoyo-page apoyo-detalle">
        {volver}
        <div className="no-courses">
          <h3>{t('apoyo_no_encontrado')}</h3>
          <p>{t('apoyo_no_encontrado_sub')}</p>
        </div>
      </main>
    )
  }

  const recurso = resultado.datos
  const info = infoCategoria(recurso.categoria)

  return (
    <main className="apoyo-page apoyo-detalle">
      {volver}

      <section className={`apoyo-detalle-encabezado apoyo-item-${info.color}`}>
        <span className="apoyo-detalle-icono" aria-hidden="true">
          {info.icono}
        </span>

        <div>
          <div className="apoyo-item-top">
            <span className="apoyo-item-categoria">{t(info.clave)}</span>
            <span className="apoyo-item-formato">
              {t(`apoyo_formato_${recurso.tipo}`)}
            </span>
          </div>

          <h1>{recurso.titulo}</h1>
        </div>
      </section>

      <section className="detalle-card">
        <h2>{t('apoyo_resumen')}</h2>
        <p className="apoyo-detalle-texto">{recurso.descripcion}</p>

        <dl className="apoyo-datos">
          {recurso.dirigido_a && (
            <div>
              <dt>{t('dirigido_a')}</dt>
              <dd>{recurso.dirigido_a}</dd>
            </div>
          )}

          {recurso.duracion && (
            <div>
              <dt>{t('duracion')}</dt>
              <dd>{recurso.duracion}</dd>
            </div>
          )}

          {recurso.materia && (
            <div>
              <dt>{t('materia_relacionada')}</dt>
              <dd>{recurso.materia}</dd>
            </div>
          )}
        </dl>

        {recurso.url ? (
          <a
            className="apoyo-enlace apoyo-detalle-abrir"
            href={recurso.url}
            target="_blank"
            rel="noreferrer"
          >
            {t('apoyo_abrir_material')}
          </a>
        ) : (
          <p className="apoyo-detalle-sin-enlace">
            {t('apoyo_sin_enlace')}
          </p>
        )}
      </section>
    </main>
  )
}

export default ApoyoDetalle
