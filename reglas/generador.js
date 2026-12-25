/* Reparto de especies por generación inversa: se quitan las fichas de una en una y se anota qué especie sale.
   Ese orden ya es una solución, así que todo tablero se puede terminar. */
import { fichasLibres, EMPAREJADA } from './tablero.js';
import { barajar, elegir } from './azar.js';

/** Parejas por especie, lo más igualadas posible. Las que sobran son para las primeras, que son las del parque. */
export function bolsaDeParejas(numeroDeFichas, numeroDeEspecies, azar) {
  const parejas = [];
  for (let k = 0; k < numeroDeFichas / 2; k++) parejas.push(k % numeroDeEspecies);
  return barajar(parejas, azar);
}

/**
 * Devuelve la especie de cada ficha. `abiertas` es cuántas parejas a medias puede haber a la vez en la solución:
 * con 1, cada ficha encuentra enseguida a su gemela; con 3, hay que guardar varias en la bandeja.
 */
export function repartir(geo, parejas, azar, abiertas = 1, inicio = null) {
  const lugar = inicio ? Uint8Array.from(inicio.lugar) : new Uint8Array(geo.n);
  const especie = inicio ? Array.from(inicio.especie) : new Array(geo.n).fill(-1);
  const cola = parejas.slice(), pendientes = [];
  while (cola.length || pendientes.length) {
    // siempre hay al menos una libre: la de más a la izquierda en la capa más alta
    const ficha = elegir(fichasLibres(geo, lugar), azar);
    const abrir = cola.length > 0 && (pendientes.length === 0 || (pendientes.length < abiertas && azar() < 0.65));
    let cual;
    if (abrir) {
      cual = cola.pop();
      const k = pendientes.indexOf(cual);
      if (k >= 0) { pendientes.splice(k, 1); cola.unshift(cual); } else pendientes.push(cual);
    } else cual = pendientes.splice(Math.floor(azar() * pendientes.length), 1)[0];
    especie[ficha] = cual;
    lugar[ficha] = EMPAREJADA;
  }
  return especie;
}
