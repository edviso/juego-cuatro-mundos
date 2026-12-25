/* Qué ficha toca el dedo. `cajas` va en el orden en que se dibujan: la última es la que se ve encima.
   Si cae en una bloqueada, o al lado, y hay una libre a menos de 10 px, gana la libre. */
export function fichaTocada(cajas, esLibre, x, y, margen = 10) {
  let encima = null, vecina = null, distancia = margen;
  for (const { ficha, x: cx, y: cy, ancho, alto } of cajas) {
    const d = Math.hypot(Math.max(cx - x, 0, x - cx - ancho), Math.max(cy - y, 0, y - cy - alto));
    if (d === 0) encima = ficha;
    if (d < distancia && esLibre(ficha)) { distancia = d; vecina = ficha; }
  }
  return encima !== null && (vecina === null || esLibre(encima)) ? encima : vecina;
}
