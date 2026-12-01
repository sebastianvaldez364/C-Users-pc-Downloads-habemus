/**
 * NUEVO: categorías del material de apoyo.
 *
 * Los valores coinciden con RecursoApoyo.CATEGORIAS del backend
 * (cursos/models.py). El color usa las mismas variantes que ya tiene
 * el proyecto (azul, morado y verde), y cada categoría tiene un ícono
 * y un nombre, así que no depende solo del color.
 */
export const CATEGORIAS_APOYO = [
  { valor: 'materias', icono: '📚', color: 'azul', clave: 'apoyo_materias' },
  { valor: 'accesibilidad', icono: '♿', color: 'morado', clave: 'apoyo_accesibilidad' },
  { valor: 'libros', icono: '📖', color: 'verde', clave: 'apoyo_libros' },
  { valor: 'videos', icono: '🎬', color: 'azul', clave: 'apoyo_videos' },
  { valor: 'otros', icono: '🔗', color: 'morado', clave: 'apoyo_otros' }
]

/** Devuelve los datos de una categoría (o "otros" si no se reconoce). */
export function infoCategoria(valor) {
  return (
    CATEGORIAS_APOYO.find((item) => item.valor === valor) ||
    CATEGORIAS_APOYO[CATEGORIAS_APOYO.length - 1]
  )
}
