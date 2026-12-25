/* Progreso: niveles ganados, con sus estrellas, puntos y tiempo, y álbum. Nunca modifica lo que recibe: devuelve un progreso nuevo. */
import { ESPECIES } from '../datos/especies.js';

export const progresoVacio = () => ({ niveles: {}, album: [] });

const ganado = (progreso, nivel) => Object.hasOwn(progreso.niveles, nivel);
/** El nivel 1 siempre está abierto; los demás se abren al ganar el anterior, en cualquiera de los dos modos. Uno ya ganado no se vuelve a cerrar. */
export const estaAbierto = (progreso, nivel) => nivel === 1 || ganado(progreso, nivel - 1) || ganado(progreso, nivel);

/** El primer nivel que falta por ganar. */
export function porJugar(progreso) { let n = 1; while (ganado(progreso, n)) n++; return n; }

/** Cuántos niveles enseñar: los doce, y después uno más de los ganados. */
export const cuantosNiveles = (progreso) => Math.max(12, ...Object.keys(progreso.niveles).map((n) => Number(n) + 1));

/** Siguiente especie del parque que falta en el álbum, o null si ya están todas. */
export const porDescubrir = (progreso, parque) => ESPECIES.find((e) => e.parques.includes(parque) && !progreso.album.includes(e.id))?.id ?? null;

/** Lo mejor de dos marcas del mismo nivel: más estrellas, más puntos y menos tiempo. `tiempo` falta en lo que se ganó en Zen, que va sin reloj, y en lo que se ganó
    antes de que el juego lo guardara. */
function mejor(una, otra = una) {
  const tiempo = Math.min(una.tiempo ?? Infinity, otra.tiempo ?? Infinity);
  return { estrellas: Math.max(una.estrellas, otra.estrellas), puntos: Math.max(una.puntos, otra.puntos), ...(tiempo < Infinity && { tiempo }) };
}

/** Junta dos progresos sin perder nada: de cada nivel, la mejor marca; del álbum, todo. */
export function juntar(uno, otro) {
  const niveles = { ...uno.niveles };
  for (const [n, marca] of Object.entries(otro.niveles)) niveles[n] = mejor(marca, niveles[n]);
  return { niveles, album: [...new Set([...uno.album, ...otro.album])] };
}

/** Apunta una victoria: conserva la mejor marca y descubre una especie del parque. */
export function apuntarVictoria(progreso, { nivel, parque, estrellas, puntos, tiempo }) {
  const descubierta = porDescubrir(progreso, parque), marca = { estrellas, puntos, tiempo: estrellas ? tiempo : undefined };      // en Zen, sin estrellas, el tiempo no cuenta
  return {
    descubierta,
    progreso: {
      niveles: { ...progreso.niveles, [nivel]: mejor(marca, progreso.niveles[nivel]) },
      album: descubierta ? [...progreso.album, descubierta] : progreso.album,
    },
  };
}
