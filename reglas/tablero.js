/* Geometría del tablero. Todo se mide en medias casillas: cada ficha ocupa 2×2 y pertenece a una capa. */
export const LIMITES = { columnas: 7, filas: 7, capas: 5 };
export const EN_TABLERO = 0, EN_BANDEJA = 1, EMPAREJADA = 2;

/**
 * Lee una forma escrita como texto, una cadena por capa, de abajo arriba.
 * «4:0-12» es una fila en y=4 con fichas en x=0, 2, 4… 12. «4:0-2,8» añade otra suelta en x=8.
 */
export function leerForma(capas) {
  const fichas = [];
  capas.forEach((capa, z) => {
    for (const fila of capa.trim().split(/\s+/)) {
      const [y, tramos] = fila.split(':');
      for (const tramo of tramos.split(',')) {
        const [desde, hasta = desde] = tramo.split('-').map(Number);
        for (let x = desde; x <= hasta; x += 2) fichas.push({ x, y: Number(y), z });
      }
    }
  });
  return fichas;
}

const seTocan = (a, b) => Math.abs(a.x - b.x) < 2 && Math.abs(a.y - b.y) < 2;

/** Devuelve la lista de errores de una forma. Vacía significa que está bien. */
export function revisarForma(fichas) {
  const errores = [];
  const donde = (f) => `(${f.x},${f.y},capa ${f.z + 1})`;
  if (!fichas.length) errores.push('no tiene fichas');
  if (fichas.length % 2) errores.push(`número impar de fichas: ${fichas.length}`);
  for (const f of fichas) {
    if (![f.x, f.y, f.z].every(Number.isInteger)) { errores.push(`posición no entera ${donde(f)}`); continue; }
    if (f.x < 0 || f.y < 0 || f.x > LIMITES.columnas * 2 - 2 || f.y > LIMITES.filas * 2 - 2) errores.push(`se sale del tablero ${donde(f)}`);
    if (f.z < 0 || f.z >= LIMITES.capas) errores.push(`capa no permitida ${donde(f)}`);
  }
  for (let i = 0; i < fichas.length; i++) for (let j = i + 1; j < fichas.length; j++) {
    if (fichas[i].z === fichas[j].z && seTocan(fichas[i], fichas[j])) errores.push(`se pisan ${donde(fichas[i])} y ${donde(fichas[j])}`);
  }
  const ocupadas = new Set();
  for (const f of fichas) for (const dx of [0, 1]) for (const dy of [0, 1]) ocupadas.add(`${f.x + dx},${f.y + dy},${f.z}`);
  for (const f of fichas) {
    if (f.z === 0) continue;
    for (const dx of [0, 1]) for (const dy of [0, 1]) {
      if (!ocupadas.has(`${f.x + dx},${f.y + dy},${f.z - 1}`)) { errores.push(`no se apoya entera ${donde(f)}`); break; }
    }
  }
  return [...new Set(errores)];
}

/** Calcula una sola vez qué fichas tapan y cuáles cierran los lados de cada una. */
export function crearGeometria(fichas) {
  const n = fichas.length;
  const lista = () => Array.from({ length: n }, () => []);
  const arriba = lista(), abajo = lista(), izquierda = lista(), derecha = lista();
  for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
    if (a === b) continue;
    const A = fichas[a], B = fichas[b];
    if (B.z > A.z && seTocan(A, B)) { arriba[a].push(b); abajo[b].push(a); }
    if (B.z === A.z && Math.abs(A.y - B.y) < 2) {        // una vecina a media altura también cierra el lado
      if (B.x === A.x - 2) izquierda[a].push(b);
      if (B.x === A.x + 2) derecha[a].push(b);
    }
  }
  return { n, fichas, arriba, abajo, izquierda, derecha, capas: 1 + Math.max(...fichas.map((f) => f.z)) };
}

const quedaAlguna = (lista, lugar) => lista.some((i) => lugar[i] === EN_TABLERO);

/** Libre: nada encima, en ninguna capa superior, y un lado despejado en su propia capa. */
export function estaLibre(geo, lugar, i) {
  if (lugar[i] !== EN_TABLERO || quedaAlguna(geo.arriba[i], lugar)) return false;
  return !quedaAlguna(geo.izquierda[i], lugar) || !quedaAlguna(geo.derecha[i], lugar);
}

export function fichasLibres(geo, lugar) {
  const libres = [];
  for (let i = 0; i < geo.n; i++) if (estaLibre(geo, lugar, i)) libres.push(i);
  return libres;
}

/** Por qué no se puede tocar. Si está tapada y además cerrada, manda la tapada. */
export function motivoDeBloqueo(geo, lugar, i) {
  if (lugar[i] !== EN_TABLERO) return null;
  const siguen = (lista) => lista.filter((j) => lugar[j] === EN_TABLERO);
  const tapan = siguen(geo.arriba[i]);
  if (tapan.length) return { motivo: 'tapada', tapan };
  const izquierda = siguen(geo.izquierda[i]), derecha = siguen(geo.derecha[i]);
  if (izquierda.length && derecha.length) return { motivo: 'cerrada', izquierda, derecha };
  return null;
}
