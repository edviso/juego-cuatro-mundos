/* Mezcla segura: el tablero que queda siempre se puede terminar, contando las fichas que esperan en la bandeja. */
import { fichasLibres, EN_TABLERO, EMPAREJADA } from './tablero.js';
import { barajar, elegir } from './azar.js';
import { repartir } from './generador.js';

export function mezclaSegura(geo, especie, lugar, bandeja, azar) {
  const nueva = Array.from(especie), simulado = Uint8Array.from(lugar), quedan = new Map();
  for (let i = 0; i < geo.n; i++) if (lugar[i] === EN_TABLERO) quedan.set(especie[i], (quedan.get(especie[i]) || 0) + 1);
  // primero, la gemela de cada ficha que espera, en un sitio libre o que lo estará al quitar la anterior
  for (const esperando of barajar(bandeja.map((i) => especie[i]), azar)) {
    const sitio = elegir(fichasLibres(geo, simulado), azar);
    nueva[sitio] = esperando;
    simulado[sitio] = EMPAREJADA;
    quedan.set(esperando, quedan.get(esperando) - 1);
  }
  // después, el resto por parejas
  const parejas = [];
  for (const [cual, cuantas] of quedan) for (let k = 0; k < cuantas / 2; k++) parejas.push(cual);
  return repartir(geo, barajar(parejas, azar), azar, 1, { lugar: simulado, especie: nueva });
}
