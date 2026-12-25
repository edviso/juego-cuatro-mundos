/* Busca una forma de terminar el tablero desde donde está. Lo usa la Pista. */
import { fichasLibres, estaLibre, EN_TABLERO, EMPAREJADA } from './tablero.js';

/**
 * Devuelve { resultado: 'si' | 'no' | 'limite', pasos, nodos }. «no» está demostrado; «limite» es que se acabó el tiempo.
 * `esperan` son las fichas de la bandeja. Con la bandeja llena solo valen las gemelas de las que esperan.
 */
export function resolver(geo, especie, lugarInicial, esperan, capacidad, { limiteMs = 50, maxNodos = Infinity } = {}) {
  const { n } = geo, lugar = Uint8Array.from(lugarInicial), numero = 1 + Math.max(...especie);
  const espera = new Uint8Array(numero), restan = new Int16Array(numero), pasos = [];
  let quedan = 0, enBandeja = esperan.length, nodos = 0, cortado = false;
  for (const i of esperan) espera[especie[i]] = 1;
  for (let i = 0; i < n; i++) if (lugar[i] === EN_TABLERO) { restan[especie[i]]++; quedan++; }

  // huella de cada conjunto de fichas quitadas, para no estudiar dos veces la misma situación
  const h1 = new Uint32Array(n), h2 = new Uint32Array(n);
  let s = 123456789;
  const sig = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return s >>> 0; };
  for (let i = 0; i < n; i++) { h1[i] = sig(); h2[i] = sig(); }
  const vistos = new Set(), fin = limiteMs === Infinity ? Infinity : performance.now() + limiteMs;

  const quitar = (i) => { const e = especie[i]; lugar[i] = EMPAREJADA; quedan--; restan[e]--; espera[e] ^= 1; enBandeja += espera[e] ? 1 : -1; pasos.push(i); };
  const devolver = () => { const i = pasos.pop(), e = especie[i]; enBandeja += espera[e] ? -1 : 1; espera[e] ^= 1; restan[e]++; quedan++; lugar[i] = EN_TABLERO; };

  /** Fichas que quedarían libres al quitar i. */
  const destapa = (i) => {
    const nuevas = [];
    lugar[i] = EMPAREJADA;
    for (const lista of [geo.abajo[i], geo.izquierda[i], geo.derecha[i]]) for (const j of lista) if (estaLibre(geo, lugar, j)) nuevas.push(j);
    lugar[i] = EN_TABLERO;
    return nuevas;
  };

  function buscar(a, b) {
    if (quedan === 0) return true;
    const huella = (a >>> 0) * 2097152 + (b & 2097151);
    if (vistos.has(huella)) return false;
    vistos.add(huella);
    if (++nodos > maxNodos || ((nodos & 31) === 0 && performance.now() > fin)) { cortado = true; return false; }
    const libres = fichasLibres(geo, lugar), porEspecie = new Map();
    for (const i of libres) { const e = especie[i]; if (porEspecie.has(e)) porEspecie.get(e).push(i); else porEspecie.set(e, [i]); }
    const llena = enBandeja >= capacidad;
    if (llena && !libres.some((i) => espera[especie[i]])) return false;

    // jugadas que nunca perjudican: la última gemela de una que espera, o las dos últimas de una especie
    for (const [e, v] of porEspecie) if (espera[e] && restan[e] === 1) {
      const i = v[0]; quitar(i);
      if (buscar(a ^ h1[i], b ^ h2[i])) return true;
      devolver(); return false;
    }
    if (!llena) for (const [e, v] of porEspecie) if (!espera[e] && restan[e] === 2 && v.length === 2) {
      const [i, j] = v; quitar(i); quitar(j);
      if (buscar(a ^ h1[i] ^ h1[j], b ^ h2[i] ^ h2[j])) return true;
      devolver(); devolver(); return false;
    }

    // orden de la tarea: gemela de una que espera, pareja libre y ficha que conviene destapar
    const candidatas = [];
    for (const i of libres) {
      const e = especie[i];
      if (llena && !espera[e]) continue;
      let valor = espera[e] ? 1000 : porEspecie.get(e).length > 1 ? 500 : 0;
      for (const j of destapa(i)) { const f = especie[j]; valor += 4; if (espera[f] || f === e) valor += 20; else if (porEspecie.has(f)) valor += 8; }
      candidatas.push([valor, i]);
    }
    candidatas.sort((p, q) => q[0] - p[0] || p[1] - q[1]);
    for (const [, i] of candidatas) {
      quitar(i);
      if (buscar(a ^ h1[i], b ^ h2[i])) return true;
      devolver();
      if (cortado) return false;
    }
    return false;
  }
  const ok = buscar(0, 0);
  return { resultado: ok ? 'si' : cortado ? 'limite' : 'no', pasos: ok ? pasos : [], nodos };
}

/**
 * El siguiente paso que conviene dar: { tipo: 'gemela' | 'pareja' | 'destapar', fichas, seguro }.
 * `seguro` dice si sale de una solución completa. { tipo: 'sin-salida' } si está demostrado que no la hay.
 */
export function siguientePaso(geo, especie, lugar, esperan, capacidad, opciones) {
  const { resultado, pasos } = resolver(geo, especie, lugar, esperan, capacidad, opciones);
  if (resultado === 'no') return { tipo: 'sin-salida', fichas: [], seguro: true };
  const libres = fichasLibres(geo, lugar), enEspera = new Set(esperan.map((i) => especie[i]));
  if (resultado === 'si') {
    const [i, j] = pasos;
    if (enEspera.has(especie[i])) return { tipo: 'gemela', fichas: [i], seguro: true };
    if (especie[i] === especie[j] && libres.includes(j)) return { tipo: 'pareja', fichas: [i, j], seguro: true };
    return { tipo: 'destapar', fichas: [i], seguro: true };
  }
  // sin tiempo para la solución completa: el mismo orden, mirando solo lo que hay a la vista
  const gemela = libres.find((i) => enEspera.has(especie[i]));
  if (gemela !== undefined) return { tipo: 'gemela', fichas: [gemela], seguro: false };
  for (const i of libres) { const j = libres.find((k) => k !== i && especie[k] === especie[i]); if (j !== undefined) return { tipo: 'pareja', fichas: [i, j], seguro: false }; }
  const prueba = Uint8Array.from(lugar);
  let mejor = libres[0], alto = -1;
  for (const i of libres) {
    prueba[i] = EMPAREJADA;
    let valor = 0;
    for (const lista of [geo.abajo[i], geo.izquierda[i], geo.derecha[i]]) for (const j of lista) if (estaLibre(geo, prueba, j)) valor += enEspera.has(especie[j]) || especie[j] === especie[i] ? 10 : 1;
    prueba[i] = EN_TABLERO;
    if (valor > alto) { alto = valor; mejor = i; }
  }
  return { tipo: 'destapar', fichas: [mejor], seguro: false };
}
