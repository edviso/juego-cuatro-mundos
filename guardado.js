/* Guardado en el teléfono y respaldo en archivo. El almacén se recibe de fuera para poder probarlo sin navegador.
   Leer nunca falla: lo que esté dañado se descarta y lo demás se conserva. */
import { Partida, empezada } from './reglas/partida.js';
import { juntar, progresoVacio } from './reglas/progreso.js';
import { REGION_DE } from './datos/especies.js';

export const CLAVE = 'cuatro-mundos', VERSION = 1;
const AJUSTES = { efectos: true, ambiente: true, vibracion: true, tema: 'auto', tutorialVisto: false };
const TEMAS = ['auto', 'claro', 'oscuro'];

export const datosNuevos = () => ({ modo: 'clasico', nivel: 1, progreso: progresoVacio(), ajustes: { ...AJUSTES }, partida: null });

const entero = (n, desde, hasta) => Number.isInteger(n) && n >= desde && n <= hasta;
const objeto = (o) => o !== null && typeof o === 'object' && !Array.isArray(o);

/** Revisa lo leído pieza por pieza. Devuelve los datos buenos y la lista de piezas que hubo que descartar. */
function revisar(crudo) {
  const datos = datosNuevos(), malas = [];
  const pieza = (nombre, bien, poner) => { try { if (bien()) poner(); else malas.push(nombre); } catch { malas.push(nombre); } };
  pieza('modo', () => crudo.modo === 'clasico' || crudo.modo === 'zen', () => { datos.modo = crudo.modo; });
  pieza('nivel', () => entero(crudo.nivel, 1, 1e6), () => { datos.nivel = crudo.nivel; });
  pieza('niveles', () => objeto(crudo.progreso.niveles) && Object.entries(crudo.progreso.niveles).every(([n, v]) => entero(Number(n), 1, 1e6) && objeto(v) && entero(v.estrellas, 0, 3) && entero(v.puntos, 0, 1e9)),
    () => { for (const [n, v] of Object.entries(crudo.progreso.niveles)) datos.progreso.niveles[Number(n)] = { estrellas: v.estrellas, puntos: v.puntos, ...(entero(v.tiempo, 1, 1e12) && { tiempo: v.tiempo }) }; });      // un tiempo que no se entiende se pierde él solo, no el nivel
  pieza('album', () => Array.isArray(crudo.progreso.album) && new Set(crudo.progreso.album).size === crudo.progreso.album.length && crudo.progreso.album.every((id) => Object.hasOwn(REGION_DE, id)),
    () => { datos.progreso.album = [...crudo.progreso.album]; });
  pieza('ajustes', () => objeto(crudo.ajustes) && Object.keys(AJUSTES).every((k) => (k === 'tema' ? TEMAS.includes(crudo.ajustes[k]) : typeof crudo.ajustes[k] === 'boolean')),
    () => { for (const k of Object.keys(AJUSTES)) datos.ajustes[k] = crudo.ajustes[k]; });
  pieza('partida', () => crudo.partida === null || Partida.restaurar(crudo.partida, REGION_DE), () => { datos.partida = crudo.partida; });
  return { datos, malas };
}

/** `clave` separa los datos del juego de los de la mesa de reglas, que comparten dirección. */
export function crearGuardado(almacen, clave = CLAVE) {
  return {
    /** { datos, malas }: `malas` es la lista de piezas descartadas, o ['todo'] si no se entendía nada. */
    cargar() {
      let texto = null;
      try { texto = almacen.getItem(clave); } catch { return { datos: datosNuevos(), malas: ['todo'] }; }
      if (texto === null) return { datos: datosNuevos(), malas: [] };
      try {
        const crudo = JSON.parse(texto);
        if (!objeto(crudo) || crudo.version !== VERSION) throw new Error('no es de esta versión');
        return revisar(crudo);
      } catch {
        try { almacen.setItem(`${clave}-danado`, texto); } catch { /* sin sitio: no se puede conservar la copia */ }
        return { datos: datosNuevos(), malas: ['todo'] };
      }
    },
    /** false si el teléfono no deja guardar, por falta de sitio o por el modo privado. */
    guardar(datos) {
      try { almacen.setItem(clave, JSON.stringify({ version: VERSION, ...datos })); return true; } catch { return false; }
    },
  };
}

/** Recibe el progreso de quien viene de la dirección que el juego tenía antes (mudanza/). Si aquí no había nada, lo toma todo; si ya se había jugado,
    conserva lo de aquí y le suma lo mejor de lo otro. Lo que ya vino no se junta otra vez, salvo que allí se haya ganado algo más: puede quedar abierta
    una pestaña con la versión de antes. Devuelve si llegó algo. */
export function recibirMudanza(almacen, clave, texto) {
  const marca = `${CLAVE}-mudanza`, guardado = crearGuardado(almacen, clave);
  try {
    const vino = almacen.getItem(marca), { datos: traidos, malas } = crearGuardado({ getItem: () => texto, setItem() {} }).cargar(), trae = JSON.stringify(traidos.progreso);
    if (malas.includes('todo') || vino === trae) return false;
    let datos = traidos;
    if (almacen.getItem(clave) !== null) {
      ({ datos } = guardado.cargar()); datos.progreso = juntar(datos.progreso, traidos.progreso);
      if (vino === null && !empezada(datos.partida) && empezada(traidos.partida)) datos.partida = traidos.partida;
    }
    if (!guardado.guardar(datos)) return false;
    almacen.setItem(marca, trae); return true;
  } catch { return false; }
}

/** Texto del archivo de respaldo. */
export const exportar = (datos, fecha) => JSON.stringify({ juego: CLAVE, version: VERSION, fecha, ...datos }, null, 1);

/** Revisa un respaldo sin tocar nada: { datos } si sirve entero o { error: 'vacio' | 'version' | 'danado' }. */
export function leerRespaldo(texto) {
  let crudo;
  try { crudo = JSON.parse(texto); } catch { return { error: 'vacio' }; }
  if (!objeto(crudo) || crudo.juego !== CLAVE) return { error: 'vacio' };
  if (crudo.version !== VERSION) return { error: 'version' };
  const { datos, malas } = revisar(crudo);
  return malas.length ? { error: 'danado' } : { datos };
}
