/* Movimiento: física en pasos fijos de 1/120 de segundo y un bucle que descansa cuando no queda nada que mover. */
export const PASO = 1 / 120, CUADRO_MAXIMO = 0.05;

/**
 * `avanzar(dt)` mueve todo un paso. `dibujar(adelanto)` pinta y devuelve true si queda algo por mover; `adelanto` son los
 * segundos que faltan por simular, para que el dibujo no vaya a tirones. Si un cuadro llega tarde, por ejemplo al volver
 * a la app, solo se simulan 50 ms: nada salta. `medir(ms)` recibe lo que tardó cada cuadro.
 */
export function crearBucle({ avanzar, dibujar, medir = null, pedir = (f) => requestAnimationFrame(f) }) {
  let antes = null, pendiente = 0, activo = false;
  function cuadro(ahora) {
    if (antes !== null) medir?.(ahora - antes);
    pendiente += antes === null ? 2 * PASO : Math.min(CUADRO_MAXIMO, Math.max(0, (ahora - antes) / 1000));
    antes = ahora;
    for (; pendiente > PASO - 1e-9; pendiente -= PASO) avanzar(PASO);
    if (dibujar(Math.max(0, pendiente))) pedir(cuadro);
    else { activo = false; antes = null; pendiente = 0; }
  }
  return {
    despertar() { if (!activo) { activo = true; pedir(cuadro); } },
    get activo() { return activo; },
  };
}

/** Un paso de muelle amortiguado hacia `destino`. Con zeta menor que 1 se pasa un poco y vuelve: es el rebote al encajar. */
export function muelle(cosa, eje, velocidad, destino, omega, zeta, dt) {
  cosa[velocidad] += ((destino - cosa[eje]) * omega * omega - 2 * zeta * omega * cosa[velocidad]) * dt;
  cosa[eje] += cosa[velocidad] * dt;
}

/** La rapidez que necesita un muelle parado para llegar por primera vez a su destino en ese tiempo. */
export const omegaPara = (segundos, zeta) => (Math.PI - Math.acos(zeta)) / (segundos * Math.sqrt(1 - zeta * zeta));

/** Entre 260 y 380 ms, según lo lejos que esté la bandeja. */
export const duracionDeVuelo = (distancia, largo) => 0.26 + 0.12 * Math.min(1, distancia / largo);

export const entre = (n, minimo, maximo) => Math.max(minimo, Math.min(maximo, n));
export const mezcla = (a, b, k) => a + (b - a) * k;
/** Sale deprisa y llega despacio. */
export const frena = (k) => 1 - (1 - k) ** 3;
/** Cae y da un bote pequeño al final. */
export const bota = (k) => (k < 0.72 ? (k / 0.72) ** 2 : 1 - 0.1 * (1 - ((k - 0.86) / 0.14) ** 2));
