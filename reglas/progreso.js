/* Progreso: niveles ganados, estrellas y álbum. Nunca modifica lo que recibe: devuelve un progreso nuevo. */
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

/** Junta dos progresos sin perder nada: de cada nivel, la mejor marca; del álbum, todo. */
export function juntar(uno, otro) {
  const niveles = { ...uno.niveles };
  for (const [n, { estrellas, puntos }] of Object.entries(otro.niveles)) niveles[n] = { estrellas: Math.max(estrellas, niveles[n]?.estrellas ?? 0), puntos: Math.max(puntos, niveles[n]?.puntos ?? 0) };
  return { niveles, album: [...new Set([...uno.album, ...otro.album])] };
}

/** Apunta una victoria: conserva la mejor marca y descubre una especie del parque. */
export function apuntarVictoria(progreso, { nivel, parque, estrellas, puntos }) {
  const antes = progreso.niveles[nivel] ?? { estrellas: 0, puntos: 0 }, descubierta = porDescubrir(progreso, parque);
  return {
    descubierta,
    progreso: {
      niveles: { ...progreso.niveles, [nivel]: { estrellas: Math.max(antes.estrellas, estrellas), puntos: Math.max(antes.puntos, puntos) } },
      album: descubierta ? [...progreso.album, descubierta] : progreso.album,
    },
  };
}
