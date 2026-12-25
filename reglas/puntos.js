/* Puntos, combo y estrellas del modo Clásico. Los tiempos son milisegundos de juego, sin contar las pausas. */
export const PUNTOS = { pareja: 100, mismaRegion: 50, capa: 200 };
export const COMBO = { maximo: 5, ventana: 4000, animacion: 600 };

/** El combo sigue si la pareja llega antes de que se vacíe el anillo; si no, vuelve a empezar en 1. */
export const siguienteCombo = (combo, limite, tiempo) => (combo > 0 && tiempo < limite ? Math.min(COMBO.maximo, combo + 1) : 1);

/** 1 por terminar; 2 con tres ayudas o menos; 3 con una como máximo y menos de 2 segundos por ficha. */
export const TIEMPO_POR_FICHA = 2000;
export function contarEstrellas({ ayudas, tiempo, fichas }) {
  if (ayudas <= 1 && tiempo < fichas * TIEMPO_POR_FICHA) return 3;
  return ayudas <= 3 ? 2 : 1;
}
