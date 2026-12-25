/* Sonido hecho con código, sin archivos. Cada efecto recibe el contexto, la salida y el momento en que suena: así vale igual para
   el altavoz que para comprobarlo sin él. Las alturas salen de la escala pentatónica menor de los Andes: la, do, re, mi, sol. */
const VOLUMEN_AMBIENTE = 0.2;                           // el fondo va muy por debajo de las fichas
const LA = 220, SEMITONOS = [0, 3, 5, 7, 10], TECHO = 0.88;
/** Nota de la escala: 0 es el la grave; cada cinco, una octava más. */
export const nota = (n) => LA * 2 ** (Math.floor(n / 5) + SEMITONOS[((n % 5) + 5) % 5] / 12);
const temperada = (semitonosDesdeLa) => 440 * 2 ** (semitonosDesdeLa / 12);

/* ---- Piezas ---- */

const ruidos = new WeakMap();
/** Dos segundos de ruido blanco, siempre el mismo. */
function ruido(ctx) {
  if (!ruidos.has(ctx)) {
    const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), x = b.getChannelData(0);
    let s = 20261223;
    for (let i = 0; i < x.length; i++) { s = (Math.imul(s, 1664525) + 1013904223) | 0; x[i] = s / 2147483648; }
    ruidos.set(ctx, b);
  }
  return ruidos.get(ctx);
}
/** Volumen que sube en `sube` segundos y se apaga solo. `cae` es lo que tarda en bajar a un tercio. */
function sobre(ctx, t, nivel, sube, cae) {
  const g = ctx.createGain(), fin = t + sube + cae * 7;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(nivel, t + sube); g.gain.setTargetAtTime(0, t + sube, cae); g.gain.setValueAtTime(nivel * 0.0009, fin - 0.002); g.gain.linearRampToValueAtTime(0, fin);
  return [g, fin];
}
function parcial(ctx, sale, t, tono, nivel, cae, { sube = 0.0015, hasta = 0 } = {}) {
  const o = ctx.createOscillator(), [g, fin] = sobre(ctx, t, nivel, sube, cae);
  o.frequency.setValueAtTime(tono, t);
  if (hasta) o.frequency.exponentialRampToValueAtTime(hasta, t + sube + cae * 2);
  o.connect(g).connect(sale); o.start(t); o.stop(fin);
}
function soplo(ctx, sale, t, { tipo = 'bandpass', tono, hasta = 0, dura = 0, q = 1, nivel, sube, cae }) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), [g, fin] = sobre(ctx, t, nivel, sube, cae);
  s.buffer = ruido(ctx); s.loop = true; f.type = tipo; f.Q.value = q; f.frequency.setValueAtTime(tono, t);
  if (hasta) f.frequency.exponentialRampToValueAtTime(hasta, t + dura);
  s.connect(f).connect(g).connect(sale); s.start(t, (tono * 0.37) % 1.5); s.stop(fin);
}

/** Golpe seco de madera: 7 ms de ruido y cuatro resonancias cortas que no guardan proporción, como en una tablilla. */
function madera(ctx, sale, t, { tono = 900, fuerza = 0.5, cuerpo = 0 }) {
  soplo(ctx, sale, t, { tono: tono * 2.7, q: 0.7, nivel: fuerza * 0.75, sube: 0.001, cae: 0.0035 });
  for (const [razon, nivel, cae] of [[1, 0.5, 0.026], [1.52, 0.28, 0.018], [2.41, 0.18, 0.011], [3.87, 0.09, 0.007]]) parcial(ctx, sale, t, tono * razon, fuerza * nivel, cae, { sube: 0.001 });
  if (cuerpo) parcial(ctx, sale, t, tono * 0.27, fuerza * cuerpo, 0.034, { sube: 0.002 });
}
/** Tecla de marimba: los parciales 1, 4 y 10, y el golpe blando de la baqueta. */
function marimba(ctx, sale, t, tono, fuerza, largo = 1) {
  parcial(ctx, sale, t, tono, fuerza * 0.72, 0.24 * largo, { sube: 0.002 }); parcial(ctx, sale, t, tono * 3.98, fuerza * 0.15, 0.07); parcial(ctx, sale, t, tono * 9.9, fuerza * 0.045, 0.022);
  soplo(ctx, sale, t, { tipo: 'lowpass', tono: 900, nivel: fuerza * 0.16, sube: 0.001, cae: 0.006 });
}
/** Flauta parecida a la quena: entra un poco baja, con aire, y vibra al sostener la nota. */
function quena(ctx, sale, t, tono, dura, fuerza) {
  const g = ctx.createGain(), fin = t + dura + 0.14, vibra = ctx.createOscillator(), hondo = ctx.createGain();
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(fuerza, t + 0.045); g.gain.linearRampToValueAtTime(fuerza * 0.8, t + dura); g.gain.linearRampToValueAtTime(0, fin); g.connect(sale);
  vibra.frequency.value = 5.3; hondo.gain.setValueAtTime(0, t); hondo.gain.linearRampToValueAtTime(dura > 0.4 ? 14 : 0, t + Math.min(dura, 0.5)); vibra.connect(hondo); vibra.start(t); vibra.stop(fin);
  for (const [razon, nivel] of [[1, 0.8], [2, 0.2], [3, 0.09]]) {
    const o = ctx.createOscillator(), n = ctx.createGain();
    o.frequency.value = tono * razon; o.detune.setValueAtTime(-45, t); o.detune.linearRampToValueAtTime(0, t + 0.06); hondo.connect(o.detune);
    n.gain.value = nivel; o.connect(n).connect(g); o.start(t); o.stop(fin);
  }
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), n = ctx.createGain();
  s.buffer = ruido(ctx); s.loop = true; f.type = 'bandpass'; f.frequency.value = tono * 2; f.Q.value = 2.5; n.gain.value = 0.16; s.connect(f).connect(n).connect(g); s.start(t); s.stop(fin);
}
const burbuja = (ctx, sale, t, tono, fuerza) => parcial(ctx, sale, t, tono, fuerza, 0.03, { sube: 0.006, hasta: tono * 2.3 });

/* ---- Efectos ----  `vario()` da un número al azar entre −1 y 1, para que ningún golpe suene igual que el anterior. */

export const EFECTOS = {
  toma: (ctx, sale, t, { vario }) => madera(ctx, sale, t, { tono: 1420 * (1 + 0.04 * vario()), fuerza: 0.4 }),
  ficha: (ctx, sale, t, { vario }) => madera(ctx, sale, t, { tono: 860 * (1 + 0.06 * vario()), fuerza: 0.95 * (1 + 0.14 * vario()), cuerpo: 0.42 }),
  cae: (ctx, sale, t, { vario, capa = 0 }) => { for (let i = 0; i < 3; i++) madera(ctx, sale, t + i * 0.034 + 0.008 * (1 + vario()), { tono: (600 + capa * 90) * (1 + 0.08 * vario()), fuerza: 0.44 - i * 0.1, cuerpo: 0.4 }); },
  pareja: (ctx, sale, t, { vario, combo = 1 }) => {
    const n = 4 + Math.min(5, combo);                     // el combo sube una nota cada vez
    madera(ctx, sale, t, { tono: 760 * (1 + 0.05 * vario()), fuerza: 0.5, cuerpo: 0.5 });
    marimba(ctx, sale, t + 0.012, nota(n), 0.5); marimba(ctx, sale, t + 0.085, nota(n + 2), 0.46); parcial(ctx, sale, t + 0.012, nota(n - 5), 0.2, 0.16, { sube: 0.004 });
    if (combo >= 3) marimba(ctx, sale, t + 0.16, nota(n + 4), 0.4);
    if (combo >= 5) { marimba(ctx, sale, t + 0.235, nota(n + 5), 0.4, 1.4); parcial(ctx, sale, t + 0.24, nota(n + 10), 0.07, 0.2, { sube: 0.01 }); }
    burbuja(ctx, sale, t + 0.05, 520 * (1 + 0.2 * vario()), 0.1); burbuja(ctx, sale, t + 0.13, 760 * (1 + 0.2 * vario()), 0.07);
  },
  bloqueo: (ctx, sale, t, { vario }) => {
    parcial(ctx, sale, t, 178 * (1 + 0.03 * vario()), 0.55, 0.055, { sube: 0.002, hasta: 128 }); parcial(ctx, sale, t, 402, 0.22, 0.034); parcial(ctx, sale, t, 655, 0.1, 0.02);
    soplo(ctx, sale, t, { tipo: 'lowpass', tono: 620, nivel: 0.4, sube: 0.001, cae: 0.007 });
  },
  llena: (ctx, sale, t, o) => { EFECTOS.bloqueo(ctx, sale, t, o); EFECTOS.bloqueo(ctx, sale, t + 0.12, o); },
  mezclar: (ctx, sale, t, { vario }) => {
    soplo(ctx, sale, t, { tono: 340, hasta: 2100, dura: 0.5, q: 0.9, nivel: 0.42, sube: 0.32, cae: 0.13 }); soplo(ctx, sale, t + 0.1, { tono: 900, hasta: 420, dura: 0.7, q: 1.4, nivel: 0.2, sube: 0.3, cae: 0.12 });
    for (let i = 0; i < 14; i++) madera(ctx, sale, t + 0.08 + i * 0.04 + 0.018 * vario(), { tono: 980 * (1 + 0.22 * vario()), fuerza: 0.13 + 0.05 * vario() });
  },
  pista: (ctx, sale, t) => [15, 17, 19, 22].forEach((n, i) => { parcial(ctx, sale, t + i * 0.06, nota(n), 0.16, 0.2, { sube: 0.006 }); parcial(ctx, sale, t + i * 0.06, nota(n) * 2.003, 0.05, 0.12, { sube: 0.006 }); }),
  deshacer: (ctx, sale, t, { vario }) => { soplo(ctx, sale, t, { tono: 1700, hasta: 520, dura: 0.16, q: 1.6, nivel: 0.26, sube: 0.07, cae: 0.03 }); marimba(ctx, sale, t + 0.02, nota(8), 0.2, 0.5); marimba(ctx, sale, t + 0.1, nota(6), 0.2, 0.5); madera(ctx, sale, t + 0.2, { tono: 700 * (1 + 0.05 * vario()), fuerza: 0.2 }); },
  boton: (ctx, sale, t, { vario }) => madera(ctx, sale, t, { tono: 1180 * (1 + 0.03 * vario()), fuerza: 0.6, cuerpo: 0.2 }),
  estrella: (ctx, sale, t, { cual = 1 }) => { const f = [temperada(-2), temperada(0), temperada(3)][cual - 1] * 2; parcial(ctx, sale, t, f, 0.26, 0.26, { sube: 0.003 }); parcial(ctx, sale, t, f * 2.76, 0.07, 0.12); parcial(ctx, sale, t, f * 5.4, 0.03, 0.05); marimba(ctx, sale, t, f / 2, 0.3); },
  descubierta: (ctx, sale, t) => [10, 11, 13, 14, 15, 17].forEach((n, i) => { parcial(ctx, sale, t + i * 0.05, nota(n), 0.17, 0.26, { sube: 0.004 }); parcial(ctx, sale, t + i * 0.05, nota(n) * 2, 0.05, 0.12, { sube: 0.004 }); }),
  victoria: (ctx, sale, t) => {
    // do, fa, sol y do otra vez: la melodía de quena sube hasta el re y descansa en el do
    for (const [cuando, tono, dura] of [[0, 7, 0.13], [0.17, 10, 0.13], [0.34, 12, 0.28], [0.68, 10, 0.13], [0.85, 17, 0.13], [1.02, 15, 1.15]]) quena(ctx, sale, t + cuando, temperada(tono), dura, 0.24);
    for (const [cuando, tonos] of [[0, [-21, -9, -5]], [0.34, [-16, -9, -4]], [0.68, [-14, -7, -2]], [1.02, [-21, -9, -5, -2, 3, 7]]]) tonos.forEach((s, i) => marimba(ctx, sale, t + cuando + i * (cuando > 1 ? 0.045 : 0.012), temperada(s), 0.34, cuando > 1 ? 2.2 : 1));
    for (let i = 0; i < 8; i++) soplo(ctx, sale, t + i * 0.17, { tipo: 'highpass', tono: 5200, nivel: i % 2 ? 0.05 : 0.09, sube: 0.004, cae: 0.02 });     // semillas
  },
  derrota: (ctx, sale, t, o) => { [7, 6, 5].forEach((n, i) => marimba(ctx, sale, t + i * 0.19, nota(n - 2), 0.34, 0.9)); marimba(ctx, sale, t + 0.6, nota(0), 0.42, 1.8); EFECTOS.bloqueo(ctx, sale, t + 0.6, o); },
};

/* ---- Ambientes ---- */

/** Una capa de aire o de agua: ruido en bucle, con su filtro, su volumen y su sitio entre los dos oídos. `mecer` le suma vaivenes lentos: [segundos, cuánto cambia el volumen, cuánto el tono]. */
function capa(ctx, sale, nodos, { de = marea, tipo = 'lowpass', tono, q = 0.3, nivel, lado = 0, mecer = [], forma = null, empieza = 0 }) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), p = ctx.createStereoPanner();
  s.buffer = de(ctx); s.loop = true; f.type = tipo; f.frequency.value = tono; f.Q.value = q; g.gain.value = nivel; p.pan.value = lado;
  s.connect(f).connect(g).connect(p).connect(sale); s.start(0, empieza % s.buffer.duration); nodos.push(s);
  for (const [periodo, volumen, agudo] of mecer) {
    const o = ctx.createOscillator(), aG = ctx.createGain(), aF = ctx.createGain();
    if (forma) o.setPeriodicWave(forma);
    o.frequency.value = 1 / periodo; aG.gain.value = nivel * volumen; aF.gain.value = tono * agudo; o.connect(aG).connect(g.gain); o.connect(aF).connect(f.frequency); o.start(); nodos.push(o);
  }
}
const callar = (nodos) => () => nodos.forEach((n) => { try { n.stop(); } catch { /* ya estaba parado */ } });

/** Oleaje: dos olas de ritmo distinto, que nunca coinciden igual, y un rumor grave de fondo. Con `playa`, olas más largas y claras. */
function oleaje(ctx, sale, { playa = 1 } = {}) {
  const nodos = [], forma = ctx.createPeriodicWave(new Float32Array([0, 0, 0]), new Float32Array([0, 1, 0.38]));
  capa(ctx, sale, nodos, { tono: 620 * playa, nivel: 0.34, lado: -0.35, mecer: [[9.7 * playa, 0.62, 0.45]], forma, empieza: 4.7 });
  capa(ctx, sale, nodos, { tono: 1050 * playa, nivel: 0.2, lado: 0.4, mecer: [[13.3 * playa, 0.62, 0.45]], forma, empieza: 3.3 });
  capa(ctx, sale, nodos, { tono: 190, nivel: 0.22 });
  return callar(nodos);
}
/** Viento de páramo: dos rachas que suben de tono cuando soplan más fuerte, y un silbido fino entre las rocas. Con `retumbo`, el volcán suena muy lejos. */
function viento(ctx, sale, { retumbo = 0, silbido = 1 } = {}) {
  const nodos = [];
  capa(ctx, sale, nodos, { tipo: 'bandpass', tono: 250, q: 0.5, nivel: 0.5, lado: -0.35, mecer: [[11.3, 0.42, 0.24], [4.7, 0.2, 0.12]], empieza: 1.1 });
  capa(ctx, sale, nodos, { tipo: 'bandpass', tono: 560, q: 0.9, nivel: 0.4, lado: 0.4, mecer: [[7.9, 0.48, 0.28], [3.3, 0.2, 0.12]], empieza: 3.9 });
  capa(ctx, sale, nodos, { de: ruido, tipo: 'bandpass', tono: 1080, q: 14, nivel: 0.046 * silbido, lado: 0.1, mecer: [[13.7, 0.6, 0.16], [5.1, 0.32, 0.07]] });
  if (retumbo) capa(ctx, sale, nodos, { tono: 74, q: 0.7, nivel: 0.62 * retumbo, mecer: [[17.9, 0.6, 0.1], [6.1, 0.28, 0]], empieza: 2.2 });
  return callar(nodos);
}

/* Las voces del bosque se escriben en dos cintas de distinto largo, que se repiten sin coincidir: así no hacen falta relojes. */
const VOCES = {
  /** Silbo largo y puro, como el de una perdiz de monte: dos notas. */
  silbo: { dura: 1.5, onda: (t) => { const n = t < 0.62 ? 0 : 1, u = n ? (t - 0.74) / 0.7 : t / 0.6; return u < 0 || u > 1 ? null : [n ? 1240 : 1390, Math.sin(u * Math.PI) ** 0.8 * 0.5, 24 * Math.sin(u * 3)]; } },
  /** Trino que baja, a golpecitos. */
  trino: { dura: 1.1, onda: (t) => { const n = Math.floor(t / 0.088), u = (t % 0.088) / 0.06; return u > 1 || n > 11 ? null : [3250 - n * 95, Math.sin(u * Math.PI) * 0.3 * (1 - n / 16), 260 * u]; } },
  /** Ranita: tres notas rasposas. */
  rana: { dura: 0.8, onda: (t) => { const u = (t % 0.26) / 0.15; return u > 1 || t > 0.76 ? null : [940, Math.sin(u * Math.PI) * 0.3 * (0.55 + 0.45 * Math.sin(t * 2 * Math.PI * 52)), 60 * u]; } },
  /** Gorgoteo de oropéndola, que cae y rebota. */
  gorgoteo: { dura: 0.9, onda: (t) => { const n = Math.floor(t / 0.12), u = (t % 0.12) / 0.1; return u > 1 || n > 6 ? null : [980 - n * 90, Math.sin(u * Math.PI) * 0.34, 420 * u * u]; } },
  /** Una burbuja del arroyo. */
  agua: { dura: 0.09, onda: (t) => [520, Math.sin((t / 0.09) * Math.PI) ** 2 * 0.16, 420 * (t / 0.09)] },
};
const cintas = new WeakMap();
/** `quienes` es una lista de [voz, cuántas veces]. Con `eco`, cada canto vuelve dos veces, más débil. */
function cinta(ctx, clave, segundos, quienes, eco = 0) {
  if (!cintas.has(ctx)) cintas.set(ctx, new Map());
  const hechas = cintas.get(ctx);
  if (!hechas.has(clave)) {
    const F = ctx.sampleRate, n = Math.round(segundos * F), b = ctx.createBuffer(1, n, F), x = b.getChannelData(0);
    let s = clave * 7919 + 17; const azar = () => { s = (Math.imul(s, 1664525) + 1013904223) | 0; return (s >>> 8) / 16777216; };
    for (const [voz, veces] of quienes) for (let k = 0; k < veces; k++) {
      const { dura, onda } = VOCES[voz], largo = Math.round(dura * F), en = Math.floor(((k + azar() * 0.8) / veces) * n), alto = 0.9 + azar() * 0.22, fuerza = 0.6 + azar() * 0.4;
      let fase = 0;
      for (let i = 0; i < largo; i++) {
        const v = onda(i / F); if (!v) continue;
        fase += (2 * Math.PI * (v[0] + v[2]) * alto) / F;
        const y = Math.sin(fase) * v[1] * fuerza;
        x[(en + i) % n] += y; if (eco) { x[(en + i + Math.round(0.31 * F)) % n] += y * eco; x[(en + i + Math.round(0.67 * F)) % n] += y * eco * 0.45; }
      }
    }
    hechas.set(clave, b);
  }
  return hechas.get(clave);
}
/** Un segundo de grillos: tríos de golpecitos muy agudos, con dos cantores que no van a la vez. */
const GRILLOS = 0;
function grillos(ctx) {
  if (!cintas.has(ctx)) cintas.set(ctx, new Map());
  const hechas = cintas.get(ctx);
  if (!hechas.has(GRILLOS)) {
    const F = ctx.sampleRate, n = Math.round(1.26 * F), b = ctx.createBuffer(1, n, F), x = b.getChannelData(0);
    for (const [tono, cada, desfase, fuerza] of [[4310, 0.42, 0, 0.5], [4890, 0.63, 0.2, 0.34]]) for (let i = 0; i < n; i++) {
      const t = (i / F + desfase) % cada, g = Math.floor(t / 0.032), u = (t % 0.032) / 0.021;
      if (g < 3 && u < 1) x[i] += Math.sin((2 * Math.PI * tono * i) / F) * Math.sin(u * Math.PI) ** 2 * fuerza;
    }
    hechas.set(GRILLOS, b);
  }
  return hechas.get(GRILLOS);
}
function voces(ctx, sale, nodos, buffer, nivel, lado, empieza = 0) {
  const s = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner();
  s.buffer = buffer; s.loop = true; g.gain.value = nivel; p.pan.value = lado; s.connect(g).connect(p).connect(sale); s.start(0, empieza); nodos.push(s);
}
/** Murmullo de selva: aire espeso, grillos a oleadas, y aves y ranas de cuando en cuando. */
function selva(ctx, sale) {
  const nodos = [];
  capa(ctx, sale, nodos, { tono: 330, nivel: 0.3, mecer: [[14.3, 0.3, 0.2]] });
  capa(ctx, sale, nodos, { de: grillos, tipo: 'highpass', tono: 2600, nivel: 0.13, lado: 0.45, mecer: [[19.1, 0.55, 0]] }); capa(ctx, sale, nodos, { de: grillos, tipo: 'highpass', tono: 2600, nivel: 0.09, lado: -0.5, mecer: [[23.3, 0.6, 0]], empieza: 0.55 });
  voces(ctx, sale, nodos, cinta(ctx, 1, 17, [['silbo', 2], ['rana', 3], ['trino', 1]], 0.22), 0.5, -0.45); voces(ctx, sale, nodos, cinta(ctx, 2, 23, [['gorgoteo', 3], ['trino', 2], ['rana', 2]], 0.22), 0.42, 0.5);
  return callar(nodos);
}
/** Bosque nublado: un arroyo cerca, gotas y silbos que devuelve la montaña. */
function bosque(ctx, sale) {
  const nodos = [];
  capa(ctx, sale, nodos, { de: ruido, tipo: 'bandpass', tono: 1500, q: 0.5, nivel: 0.05, lado: 0.3, mecer: [[3.7, 0.25, 0.12], [1.3, 0.14, 0.08]] }); capa(ctx, sale, nodos, { tono: 520, nivel: 0.3, lado: -0.15, mecer: [[9.1, 0.25, 0.2]] });
  voces(ctx, sale, nodos, cinta(ctx, 3, 5.3, [['agua', 46]]), 0.42, 0.3); voces(ctx, sale, nodos, cinta(ctx, 4, 19, [['silbo', 3], ['trino', 2]], 0.4), 0.4, -0.4, 6); voces(ctx, sale, nodos, cinta(ctx, 5, 29, [['silbo', 2], ['gorgoteo', 2]], 0.4), 0.3, 0.5);
  return callar(nodos);
}
const mareas = new WeakMap();
/** Seis segundos de ruido más grave que el blanco, con el final fundido en el principio para que la vuelta no se oiga. */
function marea(ctx) {
  if (!mareas.has(ctx)) {
    const n = ctx.sampleRate * 6, solape = ctx.sampleRate, blanco = ruido(ctx).getChannelData(0), largo = new Float32Array(n + solape);
    for (let i = 0, v = 0, w = 0; i < largo.length; i++) { const b = blanco[(i * 7 + (i >> 11)) % blanco.length]; v = 0.985 * v + 0.07 * b; w = 0.7 * w + 0.3 * b; largo[i] = v * 1.5 + w * 0.1; }
    const b = ctx.createBuffer(1, n, ctx.sampleRate), x = b.getChannelData(0);
    for (let i = 0; i < n; i++) x[i] = i < solape ? largo[i] * Math.sqrt(i / solape) + largo[n + i] * Math.sqrt(1 - i / solape) : largo[i];
    mareas.set(ctx, b);
  }
  return mareas.get(ctx);
}
/** El sonido de fondo de cada parque. */
export const AMBIENTES = {
  galapagos: oleaje, machalilla: (ctx, sale) => oleaje(ctx, sale, { playa: 1.25 }), cajas: viento, sangay: (ctx, sale) => viento(ctx, sale, { retumbo: 1, silbido: 0.5 }), yasuni: selva, podocarpus: bosque,
};

/* ---- Salida ---- */

/** Compresor para los efectos y, al final de todo, un techo suave que nunca deja pasar de −1 dB. */
export function crearSalida(ctx) {
  const efectos = ctx.createGain(), ambiente = ctx.createGain(), compresor = ctx.createDynamicsCompressor(), techo = ctx.createWaveShaper(), curva = new Float32Array(4097), codo = 0.68;
  for (let i = 0; i < curva.length; i++) { const x = i / 2048 - 1, m = Math.abs(x); curva[i] = Math.sign(x) * (m < codo ? m : codo + (TECHO - codo) * Math.tanh((m - codo) / (TECHO - codo))); }
  techo.curve = curva; efectos.gain.value = 0.62; ambiente.gain.value = VOLUMEN_AMBIENTE;
  Object.entries({ threshold: -18, knee: 14, ratio: 5, attack: 0.003, release: 0.18 }).forEach(([k, v]) => { compresor[k].value = v; });
  efectos.connect(compresor).connect(techo); ambiente.connect(techo); techo.connect(ctx.destination);
  return { efectos, ambiente };
}

/** El sonido del juego. No crea nada hasta el primer toque, que es cuando el navegador lo permite. */
export function crearSonido({ efectos = true, ambiente = true, parque = 'galapagos' } = {}) {
  let ctx = null, salida, fondo = null, dormido = false;
  const quiere = { efectos, ambiente, parque }, vario = () => Math.random() * 2 - 1;
  /** Cada parque tiene su fondo: el que se va se apaga despacio mientras entra el otro. */
  function ambientar() {
    if (!ctx) return;
    const t = ctx.currentTime, irse = (f) => { f.g.gain.cancelScheduledValues(t); f.g.gain.setValueAtTime(f.g.gain.value, t); f.g.gain.linearRampToValueAtTime(0, t + 0.5); setTimeout(() => { f.parar(); f.g.disconnect(); }, 700); };
    if (fondo && (!quiere.ambiente || fondo.parque !== quiere.parque)) { irse(fondo); fondo = null; }
    if (!quiere.ambiente || fondo || !AMBIENTES[quiere.parque]) return;
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 2.5); g.connect(salida.ambiente);
    fondo = { parque: quiere.parque, g, parar: AMBIENTES[quiere.parque](ctx, g) };
  }
  return {
    /** Llámalo en cada toque: crea el sonido la primera vez y lo despierta si el teléfono lo durmió. */
    activar() {
      const Contexto = globalThis.AudioContext ?? globalThis.webkitAudioContext;
      if (!ctx) { if (!Contexto) return; ctx = new Contexto({ latencyHint: 'interactive' }); salida = crearSalida(ctx); setTimeout(ambientar, 60); }      // preparar el fondo lleva un momento: que no retrase el primer toque
      if (!dormido && ctx.state !== 'running') ctx.resume().catch(() => {});
    },
    tocar(nombre, opciones = {}) { if (ctx && quiere.efectos && !dormido) EFECTOS[nombre](ctx, salida.efectos, ctx.currentTime + 0.002, { vario, ...opciones }); },
    /** Cambia los interruptores o el parque. */
    ajustar(cambios) { Object.assign(quiere, cambios); ambientar(); },
    dormir() { dormido = true; ctx?.suspend().catch(() => {}); },
    despertar() { dormido = false; if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {}); },
    get estado() { return ctx?.state ?? 'sin crear'; },
    get suena() { return fondo?.parque ?? null; },
  };
}
