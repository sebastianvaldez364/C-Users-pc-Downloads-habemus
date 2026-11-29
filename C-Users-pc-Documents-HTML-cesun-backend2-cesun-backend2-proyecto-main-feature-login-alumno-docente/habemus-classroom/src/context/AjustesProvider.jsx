import { useCallback, useEffect, useMemo, useState } from 'react'

import { AjustesContext } from './ajustes'
import { LOCALES, traducir } from '../i18n/textos'

/** Claves persistentes de las preferencias de la interfaz. */
const CLAVE_IDIOMA = 'habemus.idioma'
const CLAVE_TEMA = 'habemus.tema'
const CLAVE_DALTONISMO = 'habemus.daltonismo'

function leer(clave) {
  try {
    return localStorage.getItem(clave)
  } catch {
    // El navegador puede bloquear el almacenamiento local.
    return null
  }
}

function guardar(clave, valor) {
  try {
    localStorage.setItem(clave, valor)
  } catch {
    // Si no se puede guardar, el ajuste solo dura esta sesión.
  }
}

export function AjustesProvider({ children }) {
  const [idioma] = useState(
    () => (leer(CLAVE_IDIOMA) === 'en' ? 'en' : 'es')
  )
  const [modoNoche, setModoNoche] = useState(
    () => leer(CLAVE_TEMA) === 'oscuro'
  )
  const [daltonismo, setDaltonismo] = useState(
    () => leer(CLAVE_DALTONISMO) === 'si'
  )

  // Aplica las preferencias visuales al documento completo.
  useEffect(() => {
    const raiz = document.documentElement
    raiz.setAttribute('data-theme', modoNoche ? 'dark' : 'light')
    raiz.setAttribute('data-cb', daltonismo ? 'on' : 'off')
    raiz.lang = idioma
  }, [modoNoche, daltonismo, idioma])

  // Cada cuenta inicia con tema claro para no heredar el modo noche anterior.
  useEffect(() => {
    function reiniciarTemaPorCambioDeCuenta() {
      guardar(CLAVE_TEMA, 'claro')
      setModoNoche(false)
    }

    window.addEventListener('habemus:cuenta-cambiada', reiniciarTemaPorCambioDeCuenta)
    return () => {
      window.removeEventListener('habemus:cuenta-cambiada', reiniciarTemaPorCambioDeCuenta)
    }
  }, [])

  const t = useCallback(
    (clave, variables) => traducir(idioma, clave, variables),
    [idioma]
  )

  const cambiarIdioma = useCallback((nuevoIdioma) => {
    if (nuevoIdioma === idioma) return
    guardar(CLAVE_IDIOMA, nuevoIdioma)
    window.location.reload()
  }, [idioma])

  const cambiarModoNoche = useCallback((activo) => {
    guardar(CLAVE_TEMA, activo ? 'oscuro' : 'claro')
    setModoNoche(activo)
  }, [])

  const cambiarDaltonismo = useCallback((activo) => {
    guardar(CLAVE_DALTONISMO, activo ? 'si' : 'no')
    setDaltonismo(activo)
  }, [])

  const valor = useMemo(() => ({
    idioma,
    locale: LOCALES[idioma],
    t,
    cambiarIdioma,
    modoNoche,
    cambiarModoNoche,
    daltonismo,
    cambiarDaltonismo
  }), [
    idioma,
    t,
    cambiarIdioma,
    modoNoche,
    cambiarModoNoche,
    daltonismo,
    cambiarDaltonismo
  ])

  return (
    <AjustesContext.Provider value={valor}>
      {children}
    </AjustesContext.Provider>
  )
}
