/* Trae las ilustraciones a medida que hacen falta: para empezar un nivel bastan su paisaje y sus animales; lo demás llega después, sin prisa.
   Si alguna no llega, el juego sigue sin ella (la ficha enseña las primeras letras del nombre) y la pide de nuevo, pero nadie la vuelve a esperar. */
import { ESPECIES } from '../datos/especies.js';
import { FONDOS } from '../datos/arte.js';

const PACIENCIA = [15000, 25000], RESPIRO = 900;          // cuánto se espera a una ilustración la primera vez y la segunda, y cuánto se deja pasar antes de repetir si la red falló
/** Dirección de un archivo de arte, con la misma versión que este programa. */
export const direccionDe = (ruta) => new URL(`../arte/${ruta}${new URL(import.meta.url).search}`, import.meta.url);

/** Si una ilustración falla o no llega a tiempo, se pide otra vez; si tampoco llega, el juego empieza sin ella. */
const cargar = (ruta, prisa, intento = 0) => new Promise((listo) => {
  const i = new Image(), direccion = direccionDe(ruta);
  const rendirse = (pausa) => { clearTimeout(reloj); i.onload = i.onerror = null; i.src = 'data:,'; if (intento + 1 < PACIENCIA.length) setTimeout(() => listo(cargar(ruta, prisa, intento + 1)), pausa); else listo(null); };
  const reloj = setTimeout(rendirse, PACIENCIA[intento], 0);
  if (intento) direccion.searchParams.set('intento', intento + 1);
  i.decoding = 'async'; i.fetchPriority = prisa ? 'high' : 'low';
  i.onload = () => { clearTimeout(reloj); i.decode().catch(() => {}).then(() => listo(i)); };      // ya descifrada: aparece de golpe, sin un instante en blanco
  i.onerror = () => rendirse(RESPIRO);
  i.src = direccion;
});

export function crearArte() {
  const arte = { animales: {}, fondos: FONDOS, maderaClara: null, maderaOscura: null, paisajes: {} }, pedidas = new Map(), esperadas = new Set();      // `esperadas`: las que ya se esperaron una vez y no llegaron
  let turno = 0;
  function pedir(ruta, poner, prisa = true) {
    if (!pedidas.has(ruta)) pedidas.set(ruta, cargar(ruta, prisa).then((i) => { if (i) { poner(i); esperadas.delete(ruta); } else { pedidas.delete(ruta); esperadas.add(ruta); } }));
    return { ruta, llega: pedidas.get(ruta) };
  }
  const animal = (id, prisa) => pedir(`animales/${id}.webp`, (i) => { arte.animales[id] = i; }, prisa);
  const paisaje = (parque, momento, prisa) => pedir(`paisajes/${parque}-${momento}.webp`, (i) => { (arte.paisajes[parque] ??= {})[momento] = i; }, prisa);
  const pedirTodo = ({ especies = [], parque = null }) => [pedir('madera-clara.webp', (i) => { arte.maderaClara = i; }), pedir('madera-oscura.webp', (i) => { arte.maderaOscura = i; }), ...especies.map((id) => animal(id, true)), ...(parque ? [paisaje(parque, 'dia', true), paisaje(parque, 'noche', true)] : [])];

  return Object.assign(arte, {
    tiene: ({ especies = [], parque = null }) => especies.every((id) => arte.animales[id]) && (!parque || Boolean(arte.paisajes[parque]?.dia && arte.paisajes[parque]?.noche)),
    /** Espera a tener esto: { especies, parque }. `alAvanzar` recibe la parte ya cargada, de 0 a 1. */
    async traer(que, alAvanzar = () => {}) {
      const tareas = pedirTodo(que).filter(({ ruta }) => !esperadas.has(ruta)); let hechas = 0;
      await Promise.all(tareas.map(({ llega }) => llega.then(() => alAvanzar(++hechas / tareas.length))));
    },
    /** Pide otra vez lo que no llegó. Termina cuando todo llega o vuelve a fallar. */
    insistir: (que) => Promise.all(pedirTodo(que).map(({ llega }) => llega)),
    /** Se queda solo con el paisaje de estos parques: cada uno ocupa unos 10 MB de memoria una vez abierto. */
    soltar(quedan) {
      for (const parque of Object.keys(arte.paisajes)) if (!quedan.includes(parque)) { delete arte.paisajes[parque]; for (const m of ['dia', 'noche']) pedidas.delete(`paisajes/${parque}-${m}.webp`); }
    },
    /** Adelanta, de uno en uno, el paisaje que viene y los animales que falten. */
    async adelantar(parque) {
      const mio = ++turno;
      for (const m of ['dia', 'noche']) if (mio === turno) await paisaje(parque, m, false).llega;
      for (const { id } of ESPECIES) if (mio === turno) await animal(id, false).llega;
    },
  });
}
