/* Dónde va cada ficha en la pantalla. Llena el hueco disponible: manda el ancho, y si falta alto las fichas se hacen menos altas. */
const RELIEVE = { x: 0.075, y: 0.105 };                   // cuánto se desplaza cada capa, en anchos de ficha
const PROPORCION = { minima: 1.1, maxima: 1.3 }, ANCHO_MAXIMO = 96;

/** Cuánto asoma el grosor de una ficha a la derecha y abajo: lo mismo que sube cada capa. */
export const grosorDe = (ancho) => ({ x: Math.round(ancho * RELIEVE.x), y: Math.round(ancho * RELIEVE.y) });

export function colocar(fichas, ancho, alto) {
  const extremos = (eje) => [Math.min(...fichas.map((f) => f[eje])), Math.max(...fichas.map((f) => f[eje])) + 2];
  const [x0, x1] = extremos('x'), [y0, y1] = extremos('y'), subidas = Math.max(...fichas.map((f) => f.z));
  const columnas = (x1 - x0) / 2, filas = (y1 - y0) / 2, sobra = RELIEVE.y * (subidas + 1);
  const a = Math.floor(Math.min(ANCHO_MAXIMO, ancho / (columnas + RELIEVE.x * subidas), alto / (filas * PROPORCION.minima + sobra)));
  const h = Math.floor(a * Math.min(PROPORCION.maxima, (alto / a - sobra) / filas));
  const { x: dx, y: dy } = grosorDe(a);
  const izquierda = Math.round((ancho - columnas * a + subidas * dx) / 2), arriba = Math.round((alto - filas * h + subidas * dy - dy) / 2);
  const cajas = fichas.map((f, ficha) => ({ ficha, x: izquierda + (f.x - x0) * a / 2 - f.z * dx, y: arriba + (f.y - y0) * h / 2 - f.z * dy, ancho: a, alto: h, z: f.z, fila: f.y }));
  return cajas.sort((p, q) => p.z - q.z || p.fila - q.fila || p.x - q.x);
}
