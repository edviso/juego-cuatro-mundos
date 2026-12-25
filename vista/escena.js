/* La escena: qué se ve en cada cuadro. Las reglas ya decidieron lo que pasó; aquí cada ficha viaja hasta donde las reglas dicen que está.
   Hay dos lienzos: el quieto, del que solo se rehace el trozo que cambia, y el de lo que se mueve. Todo se mide en píxeles de pantalla. */
import { EN_TABLERO, EN_BANDEJA } from '../reglas/tablero.js';
import { PARQUES } from '../datos/parques.js';
import { colocar, grosorDe } from './medidas.js';
import { fichaTocada } from './toque.js';
import { crearFichas } from './fichas.js';
import { crearParticulas } from './particulas.js';
import { crearBucle, muelle, omegaPara, duracionDeVuelo, entre, mezcla, bota } from '../movimiento.js';

const ZETA = 0.78, DENSIDAD_MAXIMA = 2, ORO = '#ffc93c', ORO_OSCURO = '#5c3b00';
const TABLERO = 'tablero', BANDEJA = 'bandeja', PAREJA = 'pareja', FUERA = 'fuera';
const CAIDA = 0.34, VOLTEO = 0.36, REALCE = 1.1, SACUDIDA = 0.32, CANDADO = 1.2, ATRACCION = 0.17, ADIOS = 0.17;
const JUNTAS = 0.62;                                      // a esta distancia del centro, en anchos, dos fichas en el aire se tocan canto con canto

/**
 * `raiz` es el elemento que ocupa toda la pantalla; `zonas.tablero` y `zonas.bandeja` dicen dónde va cada cosa, y los hijos de la bandeja son sus huecos.
 * `oir(suceso, datos)` avisa en el instante en que algo se ve: 'encaja', 'pareja', 'cae', 'fiesta'. `calma()` es true si el teléfono pide reducir el movimiento.
 */
export function crearEscena({ raiz, zonas, lienzos, arte, oir = () => {}, calma = () => false, medir: medirCuadro = null }) {
  const ct = lienzos.tablero.getContext('2d'), ce = lienzos.efectos.getContext('2d'), particulas = crearParticulas({ calma });
  let partida = null, piezas = [], capas = [], cajas = [], huecos = [], fichas = null, parejas = [], candados = [], senal = null, temblor = null;
  let encuentro = 0, ancho = 0, alto = 0, d = 1, a = 0, h = 0, grosor = { x: 0, y: 0 }, escalaBandeja = 1, talla = '', todo = false, borrar = null;
  const bucle = crearBucle({ avanzar, dibujar, medir: medirCuadro });

  const region = () => PARQUES[partida.definicion.parque]?.region;

  /* ---- Medidas ---- */

  function medir() {
    if (!partida) return;
    const r = raiz.getBoundingClientRect(), t = zonas.tablero.getBoundingClientRect(), densidad = Math.min(DENSIDAD_MAXIMA, globalThis.devicePixelRatio || 1);
    if (!r.width || !t.width) return;
    ({ width: ancho, height: alto } = r); d = densidad;
    for (const l of [lienzos.tablero, lienzos.efectos]) {
      const w = Math.round(ancho * d), k = Math.round(alto * d);
      if (l.width !== w || l.height !== k) { l.width = w; l.height = k; }
    }
    cajas = colocar(partida.geo.fichas, t.width, t.height).map((c) => ({ ...c, x: c.x + t.left - r.left, y: c.y + t.top - r.top }));
    capas = [];
    for (const c of cajas) { (capas[c.z] ??= []).push(c); piezas[c.ficha].caja = c; }
    a = cajas[0].ancho - 1; h = cajas[0].alto - 1; grosor = grosorDe(cajas[0].ancho);
    const nueva = [a, h, grosor.x, grosor.y, d].join();
    if (nueva !== talla) { fichas = crearFichas({ arte, ancho: a, alto: h, grosor, densidad: d }); talla = nueva; }
    fichas.preparar(new Set(piezas.map((p) => p.especie)));
    medirHuecos(r);
    for (const p of piezas) if (p.quieta && p.donde !== FUERA) [p.x, p.y, p.escala] = destino(p);
    todo = true; bucle.despertar();
  }
  function medirHuecos(r = raiz.getBoundingClientRect()) {
    const cuadros = [...zonas.bandeja.children].map((e) => e.getBoundingClientRect());
    if (!cuadros.length) return;
    escalaBandeja = Math.min((cuadros[0].width - 3) / (a + grosor.x), (cuadros[0].height - 3) / (h + grosor.y));
    huecos = cuadros.map((q) => ({ x: q.left - r.left + (q.width - grosor.x * escalaBandeja) / 2, y: q.top - r.top + (q.height - grosor.y * escalaBandeja) / 2 }));
  }
  /** Dónde tiene que acabar una ficha y a qué tamaño: el centro de su cara. */
  function destino(p) {
    if (p.donde === BANDEJA) { const q = huecos[Math.max(0, partida.bandeja.indexOf(p.i))] ?? huecos.at(-1); return [q.x, q.y, escalaBandeja]; }
    return [p.caja.x + a / 2, p.caja.y + h / 2, 1];
  }

  /* ---- Poner una partida y contar lo que pasa en ella ---- */

  function poner(nueva, { entrar = false } = {}) {
    partida = nueva; parejas = []; candados = []; senal = null; temblor = null; particulas.vaciar(); mecer(0, 0);
    const libres = new Set(partida.libres());
    piezas = partida.geo.fichas.map((_, i) => ({
      i, especie: partida.especieDe(i).id, donde: partida.lugar[i] === EN_TABLERO ? TABLERO : partida.lugar[i] === EN_BANDEJA ? BANDEJA : FUERA, quieta: true, caja: null,
      x: 0, y: 0, vx: 0, vy: 0, altura: 0, giro: 0, escala: 1, aplaste: 0, vAplaste: 0, alfa: 1, vuelo: null,
      luz: libres.has(i) ? 1 : 0, luzFinal: libres.has(i) ? 1 : 0, realce: 0, sacude: 0, volteo: null, caida: null, cambia: false, pintada: null,
    }));
    medir();
    if (entrar && !calma()) capas.forEach((capa, z) => capa.forEach((c, k) => { if (piezas[c.ficha].donde === TABLERO) piezas[c.ficha].caida = { t: 0, retardo: z * 0.15 + k / capa.length * 0.2, golpe: k === capa.length - 1 }; }));
    bucle.despertar();
  }

  function contar(eventos) {
    for (const e of eventos) CONTAR[e.tipo]?.(e);
    const libres = new Set(partida.libres());
    for (const p of piezas) {
      if (p.donde === TABLERO) p.luzFinal = libres.has(p.i) ? 1 : 0;
      if (p.donde === BANDEJA && p.quieta) { const [x, y] = destino(p); if (Math.abs(p.x - x) + Math.abs(p.y - y) > 0.5) p.quieta = false; }
    }
    bucle.despertar();
  }
  const CONTAR = {
    movida: ({ ficha, hueco, gemela }) => { senalar(null); terminarCaidas(); if (gemela === null) { piezas[ficha].donde = BANDEJA; lanzar(piezas[ficha]); } else encuentro = hueco; },
    pareja: juntar,
    'bandeja-crece': () => medirHuecos(),
    'bandeja-llena': () => { for (const i of partida.bandeja) piezas[i].sacude = SACUDIDA; },
    bloqueada: (e) => {
      terminarCaidas();
      if (e.motivo === 'tapada') for (const i of e.tapan) { piezas[i].realce = REALCE; piezas[i].sacude = SACUDIDA; }
      else { piezas[e.ficha].sacude = SACUDIDA; candados = candados.filter((c) => c.ficha !== e.ficha).concat({ ficha: e.ficha, t: 0 }); }
    },
    deshecho: ({ fichas: vuelven }) => {
      senalar(null); medirHuecos();
      parejas = parejas.filter((q) => !vuelven.includes(q.A.i));
      for (const i of vuelven) {
        const p = piezas[i], fuera = p.donde === FUERA;
        p.donde = partida.lugar[i] === EN_TABLERO ? TABLERO : BANDEJA; p.especie = partida.especieDe(i).id; p.luz = p.luzFinal = 1; p.volteo = null;
        if (fuera) Object.assign(p, { alfa: 0, escala: 0.4, vx: 0, vy: 0, giro: 0, aplaste: 0, vAplaste: 0 });
        lanzar(p);
      }
      cambiarEspecies(false);
    },
    mezclada: () => { senalar(null); cambiarEspecies(true); const t = zona(); particulas.soplar(t.x, t.y, t.ancho, t.alto, region()); },
    pista: (e) => senalar(e.fichas),
    derrota: () => { for (const i of partida.bandeja) piezas[i].sacude = SACUDIDA * 2; },
  };
  const zona = () => { const r = raiz.getBoundingClientRect(), t = zonas.tablero.getBoundingClientRect(); return { x: t.left - r.left, y: t.top - r.top, ancho: t.width, alto: t.height }; };
  function terminarCaidas() { for (const p of piezas) if (p.caida) { p.caida = null; p.cambia = true; } }

  /** Las fichas del tablero se dan la vuelta en una ola de izquierda a derecha y enseñan su especie nueva. */
  function cambiarEspecies(conOla) {
    for (const p of piezas) {
      const cual = partida.especieDe(p.i).id;
      if (p.donde !== TABLERO || (!conOla && cual === p.especie)) { p.especie = cual; continue; }
      if (!calma()) p.volteo = { t: 0, retardo: (p.caja.x / ancho) * 0.34, de: p.especie };
      p.especie = cual; p.cambia = true;
    }
  }

  /** Echa a volar una ficha hacia su destino. El empujón de lado hace que el camino sea una curva. */
  function lanzar(p) {
    const [x, y] = destino(p), dx = x - p.x, dy = y - p.y, lado = p.x < ancho / 2 ? -1 : 1, curva = calma() ? 0 : 2.4;
    p.quieta = false;
    p.vx += Math.abs(dy) * lado * curva; p.vy -= Math.abs(dx) * curva * 0.4;
    p.vuelo = { x0: p.x, y0: p.y, escala0: p.escala, omega: omegaPara(duracionDeVuelo(Math.hypot(dx, dy), alto), ZETA), llego: false };
  }

  /** La nueva y la que esperaba se buscan junto a su hueco, se atraen, chocan y desaparecen. */
  function juntar({ fichas: [gemela, ficha], ...datos }) {
    const A = piezas[gemela], B = piezas[ficha], hueco = huecos[encuentro] ?? huecos[0], w = a * escalaBandeja;
    const M = { x: entre(hueco.x, w * 1.7, ancho - w * 1.7), y: hueco.y + h * escalaBandeja * 0.62 };
    if (!calma()) B.vx += Math.abs(M.y - B.y) * (B.x < ancho / 2 ? -1 : 1) * 1.8;
    for (const p of [A, B]) Object.assign(p, { donde: PAREJA, quieta: false, vuelo: null, luz: 1, luzFinal: 1, alfa: 1 });
    parejas.push({ A, B, M, lado: B.x < A.x ? -1 : 1, fase: 0, t: 0, omega: omegaPara(duracionDeVuelo(Math.hypot(B.x - M.x, B.y - M.y), alto), 0.86), datos, ultima: partida.fase === 'victoria' });
  }

  /* ---- Un paso de física ---- */

  const animada = (p) => p.caida !== null || p.volteo !== null || p.realce > 0 || p.sacude > 0 || p.luz !== p.luzFinal;

  function avanzar(dt) {
    for (const p of piezas) {
      if (animada(p)) {                                   // esto se ve en el lienzo quieto: hay que rehacer su trozo en cada cuadro
        p.cambia = true;
        if (p.caida && (p.caida.t += dt) >= p.caida.retardo + CAIDA) { if (p.caida.golpe) oir('cae', { capa: p.caja.z }); p.caida = null; }
        if (p.volteo && (p.volteo.t += dt) >= p.volteo.retardo + VOLTEO) p.volteo = null;
        p.realce = Math.max(0, p.realce - dt); p.sacude = Math.max(0, p.sacude - dt);
        p.luz = p.luz < p.luzFinal ? Math.min(p.luzFinal, p.luz + dt / 0.22) : Math.max(p.luzFinal, p.luz - dt / 0.16);
      }
      if (!p.quieta && (p.donde === TABLERO || p.donde === BANDEJA)) mover(p, dt);
    }
    if (parejas.length) parejas = parejas.filter((q) => avanzarPareja(q, dt));
    particulas.avanzar(dt);
    if (temblor && (temblor.t += dt) >= temblor.dura) temblor = null;
    if (senal) senal.t += dt;
    if (candados.length) candados = candados.filter((c) => (c.t += dt) < CANDADO);
  }

  function mover(p, dt) {
    const [x, y, final] = destino(p), v = p.vuelo;
    muelle(p, 'x', 'vx', x, v ? v.omega : 18, v ? ZETA : 0.9, dt); muelle(p, 'y', 'vy', y, v ? v.omega : 18, v ? ZETA : 0.9, dt);
    muelle(p, 'aplaste', 'vAplaste', 0, 44, 0.36, dt);
    p.alfa = Math.min(1, p.alfa + dt / 0.12);
    if (v) {
      const lx = x - v.x0, ly = y - v.y0, largo = lx * lx + ly * ly || 1, k = ((p.x - v.x0) * lx + (p.y - v.y0) * ly) / largo, q = entre(k, 0, 1);
      p.altura = v.llego ? 0 : 4 * q * (1 - q);
      p.escala = mezcla(v.escala0, final, q);
      p.giro += ((calma() ? 0 : entre(p.vx / 3200, -0.26, 0.26)) * (v.llego ? 0.35 : 1) - p.giro) * Math.min(1, dt * 20);
      if (!v.llego && k >= 0.985) { v.llego = true; p.vAplaste = calma() ? 0 : -3.2; oir('encaja', { x: x / ancho, tablero: p.donde === TABLERO }); }
    } else { p.altura *= 1 - Math.min(1, dt * 14); p.escala += (final - p.escala) * Math.min(1, dt * 16); p.giro *= 1 - Math.min(1, dt * 16); }
    if ((!v || v.llego) && Math.abs(p.x - x) + Math.abs(p.y - y) < 0.35 && Math.abs(p.vx) + Math.abs(p.vy) < 12 && Math.abs(p.aplaste) < 0.006 && Math.abs(p.vAplaste) < 0.25) {
      Object.assign(p, { x, y, escala: final, vx: 0, vy: 0, giro: 0, altura: 0, aplaste: 0, vAplaste: 0, alfa: 1, vuelo: null, quieta: true });
    }
  }

  function avanzarPareja(q, dt) {
    const { A, B, M, lado } = q, w = a * escalaBandeja;
    q.t += dt;
    if (q.fase === 0) {
      for (const [p, s] of [[A, -lado], [B, lado]]) {
        muelle(p, 'x', 'vx', M.x + s * w, q.omega, 0.86, dt); muelle(p, 'y', 'vy', M.y, q.omega, 0.86, dt);
        p.altura += (1 - p.altura) * Math.min(1, dt * 12); p.escala += (escalaBandeja * 1.1 - p.escala) * Math.min(1, dt * 12);
        p.giro += ((calma() ? 0 : entre(p.vx / 3600, -0.2, 0.2) + s * 0.07) - p.giro) * Math.min(1, dt * 16);
      }
      if ((q.t > 0.16 && Math.hypot(B.x - M.x - lado * w, B.y - M.y) < w * 0.3) || q.t > 0.5) Object.assign(q, { fase: 1, t: 0, de: [A.x, A.y, B.x, B.y] });
      return true;
    }
    if (q.fase === 1) {                                   // atracción: cada vez más deprisa, hasta tocarse canto con canto
      const k = Math.min(1, q.t / ATRACCION), f = k * k * k, tira = Math.sin(k * Math.PI) * 0.1 * w;
      A.x = mezcla(q.de[0], M.x - lado * w * JUNTAS, f) - lado * tira; A.y = mezcla(q.de[1], M.y, f);
      B.x = mezcla(q.de[2], M.x + lado * w * JUNTAS, f) + lado * tira; B.y = mezcla(q.de[3], M.y, f);
      A.vx = A.vy = B.vx = B.vy = 0; A.giro *= 0.94; B.giro *= 0.94;
      if (k === 1) chocar(q);
      return true;
    }
    const k = Math.min(1, q.t / ADIOS);
    for (const [p, s] of [[A, -lado], [B, lado]]) {
      p.escala = escalaBandeja * 1.1 * (1 + 0.16 * Math.sin(Math.min(1, k * 2) * Math.PI)) * (1 - 0.55 * k * k); p.alfa = 1 - k * k;
      p.x = M.x + s * w * (JUNTAS - 0.3 * k); p.giro = calma() ? 0 : s * 0.22 * k;
    }
    if (k < 1) return true;
    for (const p of [A, B]) Object.assign(p, { donde: FUERA, quieta: true, x: M.x, y: M.y, vx: 0, vy: 0, giro: 0 });
    return false;
  }
  function chocar(q) {
    const { M, datos } = q, combo = Math.max(1, datos.combo);
    Object.assign(q, { fase: 2, t: 0 });
    particulas.estallar(M.x, M.y, datos.region, combo);
    if (combo >= 3 && !calma()) temblor = { t: 0, dura: 0.24, fuerza: Math.min(4, (combo - 1) * 1.05) };
    oir('pareja', { ...datos, x: M.x, y: M.y });
    if (q.ultima) { particulas.celebrar(ancho, alto, region()); oir('fiesta', {}); }
  }

  /* ---- Un cuadro ---- */

  function dibujar(adelanto) {
    repasarQuieto();
    if (borrar) { const [x0, y0, x1, y1] = borrar; ce.clearRect(Math.floor(x0 * d) - 2, Math.floor(y0 * d) - 2, Math.ceil((x1 - x0) * d) + 4, Math.ceil((y1 - y0) * d) + 4); borrar = null; }
    const tocar = (x, y, r) => { if (borrar) { if (x - r < borrar[0]) borrar[0] = x - r; if (y - r < borrar[1]) borrar[1] = y - r; if (x + r > borrar[2]) borrar[2] = x + r; if (y + r > borrar[3]) borrar[3] = y + r; } else borrar = [x - r, y - r, x + r, y + r]; };
    dibujarSenal(tocar); dibujarCandados(tocar);
    const aire = piezas.filter((p) => !p.quieta && p.donde !== FUERA).sort((p, q) => p.altura - q.altura);
    for (const p of aire) { fichas.sombrear(ce, p.x + p.vx * adelanto, p.y + p.vy * adelanto, p.altura, { escala: p.escala, giro: p.giro, alfa: p.alfa }); }
    for (const p of aire) {
      const escala = p.escala * (1 + 0.13 * p.altura), x = p.x + p.vx * adelanto, y = p.y + p.vy * adelanto;
      fichas.mover(ce, p.especie, true, x, y, { escala, giro: p.giro, aplaste: p.aplaste, alfa: p.alfa });
      tocar(x + 8, y + 14, (h + 44) * escala);
    }
    particulas.dibujar(ce, d, adelanto, tocar);
    if (temblor) { const k = 1 - temblor.t / temblor.dura; mecer(Math.sin(temblor.t * 95) * temblor.fuerza * k, Math.cos(temblor.t * 78) * temblor.fuerza * 0.7 * k); } else mecer(0, 0);
    return aire.length > 0 || parejas.length > 0 || particulas.vivas > 0 || temblor !== null || candados.length > 0 || (senal !== null && senal.t < SENAL)
      || piezas.some(animada);
  }

  let mecido = '';
  function mecer(x, y) {
    const t = x || y ? `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)` : '';
    if (t === mecido) return;
    mecido = t; for (const e of [lienzos.tablero, lienzos.efectos, zonas.bandeja]) e.style.transform = t;
  }

  /* El lienzo quieto se rehace por trozos: se borra el rectángulo que cambió y se vuelven a poner, en orden, las fichas que lo tocan. */

  /** El sitio que ocupa una ficha en el lienzo quieto, con su sombra y su temblor, en píxeles del lienzo. */
  function zonaDe(p) {
    if (!p.quieta || (p.donde !== TABLERO && p.donde !== BANDEJA)) return null;
    const e = p.donde === BANDEJA ? p.escala : 1, x = p.donde === BANDEJA ? p.x - a * e / 2 : p.caja.x, y = p.donde === BANDEJA ? p.y - h * e / 2 : p.caja.y, sube = p.caida ? 52 + p.caja.z * 10 : 0;
    return [Math.floor((x - 9) * d), Math.floor((y - 9 - sube) * d), Math.ceil((x + (a + grosor.x) * e + 13) * d), Math.ceil((y + (h + grosor.y) * e + 14) * d)];
  }
  const seTocan = (p, q) => p[0] < q[2] && p[2] > q[0] && p[1] < q[3] && p[3] > q[1];
  function repasarQuieto() {
    let zonas = [];
    for (const p of piezas) {
      const visible = p.quieta && (p.donde === TABLERO || p.donde === BANDEJA);
      if (!todo && !p.cambia && visible === (p.pintada !== null)) continue;
      const zona = visible ? zonaDe(p) : null;
      if (p.pintada) zonas.push(p.pintada);
      if (zona) zonas.push(zona);
      p.pintada = zona; p.cambia = false;
    }
    if (todo || zonas.length > 60) zonas = [[0, 0, ct.canvas.width, ct.canvas.height]];
    todo = false;
    const grupos = [];
    for (let z of zonas) {                                // las que se tocan se rehacen juntas
      for (let i = grupos.length - 1; i >= 0; i--) if (seTocan(z, grupos[i])) { const [g] = grupos.splice(i, 1); z = [Math.min(z[0], g[0]), Math.min(z[1], g[1]), Math.max(z[2], g[2]), Math.max(z[3], g[3])]; }
      grupos.push(z);
    }
    for (const g of grupos) dibujarQuieto(g);
  }
  function dibujarQuieto(zona) {
    const [x0, y0, x1, y1] = zona, toca = (p) => p.pintada !== null && seTocan(p.pintada, zona);
    ct.save(); ct.beginPath(); ct.rect(x0, y0, x1 - x0, y1 - y0); ct.clip(); ct.clearRect(x0, y0, x1 - x0, y1 - y0);
    for (const i of partida.bandeja) {
      const p = piezas[i]; if (p.donde !== BANDEJA || !toca(p)) continue;
      const x = p.x + vaiven(p);
      fichas.sombrear(ct, x, p.y, 0, { escala: p.escala }); fichas.mover(ct, p.especie, true, x, p.y, { escala: p.escala });
    }
    for (const capa of capas) {
      const hay = capa.filter((c) => { const p = piezas[c.ficha]; return p.donde === TABLERO && toca(p) && !(p.caida && p.caida.t < p.caida.retardo); });
      for (const c of hay) { const p = piezas[c.ficha], k = p.caida ? entre((p.caida.t - p.caida.retardo) / CAIDA, 0, 1) : 1; fichas.sombrear(ct, c.x + a / 2, c.y + h / 2, 0, { alfa: k, ancho: p.volteo ? grosorDelVolteo(p) : 1 }); }
      for (const c of hay) dibujarEnTablero(c, piezas[c.ficha]);
    }
    ct.restore();
  }
  const vaiven = (p) => (p.sacude > 0 ? Math.sin(p.sacude * 58) * 3.4 * Math.min(1, p.sacude / SACUDIDA) : 0);
  const vuelta = (p) => entre((p.volteo.t - p.volteo.retardo) / VOLTEO, 0, 1);
  const grosorDelVolteo = (p) => Math.max(0.06, Math.abs(Math.cos(vuelta(p) * Math.PI)));
  function dibujarEnTablero(c, p) {
    let y = c.y, alfa = 1;
    const x = c.x + vaiven(p);
    if (p.caida) { const k = entre((p.caida.t - p.caida.retardo) / CAIDA, 0, 1); y -= (1 - bota(k)) * (44 + c.z * 10); alfa = Math.min(1, k * 5); }
    if (p.volteo) { const k = vuelta(p); fichas.mover(ct, k < 0.5 ? p.volteo.de : p.especie, p.luz > 0.5, x + a / 2, y + h / 2, { ancho: grosorDelVolteo(p), escala: 1 + 0.08 * Math.sin(k * Math.PI) }); } else if (p.luz === 0 || p.luz === 1) fichas.poner(ct, p.especie, p.luz === 1, x, y, alfa);
    else { fichas.poner(ct, p.especie, false, x, y, alfa); fichas.poner(ct, p.especie, true, x, y, alfa * p.luz); }
    if (p.realce > 0) contorno(ct, x, y, Math.min(1, p.realce / 0.3) * (0.8 + 0.2 * Math.sin(p.realce * 14)), 3);
  }
  function contorno(c, x, y, alfa, grueso, crece = 0) {
    c.save(); c.globalAlpha = alfa; c.lineJoin = 'round';
    for (const [color, g] of [['rgba(92,59,0,.85)', grueso + 2.4], [ORO, grueso]]) { c.strokeStyle = color; c.lineWidth = g * d; c.beginPath(); c.roundRect((x - crece) * d, (y - crece) * d, (a + 2 * crece) * d, (h + 2 * crece) * d, (a * 0.12 + crece) * d); c.stroke(); }
    c.restore();
  }

  /* ---- Pistas y candados ---- */

  const SENAL = 9;                                        // la pista late unos segundos y luego se queda fija, para que el bucle descanse
  function senalar(fichasSenaladas) { senal = fichasSenaladas?.length ? { fichas: fichasSenaladas, t: 0 } : null; bucle.despertar(); }
  function dibujarSenal(tocar) {
    if (!senal) return;
    const late = senal.t < SENAL ? 0.5 - 0.5 * Math.cos(senal.t * 5.2) : 0.35;
    for (const i of senal.fichas) {
      const p = piezas[i]; if (p.donde !== TABLERO) continue;
      const { x, y } = p.caja, crece = 1.5 + late * 3;
      ce.save(); ce.shadowColor = '#ffe9a3'; ce.shadowBlur = (8 + late * 12) * d; contorno(ce, x, y, 1, 3.4, crece); ce.restore();
      tocar(x + a / 2, y + h / 2, h * 0.75 + 26);
    }
  }
  function dibujarCandados(tocar) {
    for (const { ficha, t } of candados) {
      const c = piezas[ficha].caja, k = Math.min(1, t / 0.18), alfa = Math.min(1, (CANDADO - t) / 0.25), e = (0.6 + 0.4 * k + 0.18 * Math.sin(k * Math.PI)) * a / 47;
      for (const x of [c.x + 1, c.x + a - 1]) { candado(ce, x, c.y + h / 2, e, alfa); tocar(x, c.y + h / 2, 20 * e); }
    }
  }
  function candado(c, x, y, e, alfa) {
    c.save(); c.globalAlpha = alfa; c.translate(x * d, y * d); c.scale(e * d, e * d); c.lineJoin = 'round';
    c.beginPath(); c.arc(0, -4, 4.6, Math.PI, 0); c.lineTo(4.6, 0); c.moveTo(-4.6, -4); c.lineTo(-4.6, 0);
    c.lineWidth = 5; c.strokeStyle = ORO_OSCURO; c.stroke(); c.lineWidth = 2.6; c.strokeStyle = '#ffe08a'; c.stroke();
    c.beginPath(); c.roundRect(-8, -2, 16, 13, 3); c.lineWidth = 2.4; c.strokeStyle = ORO_OSCURO; c.stroke(); c.fillStyle = ORO; c.fill();
    c.fillStyle = ORO_OSCURO; c.beginPath(); c.arc(0, 3, 2, 0, 7); c.fill(); c.fillRect(-0.9, 3, 1.8, 4.6);
    c.restore();
  }

  return {
    poner, contar, senalar, medir,
    /** Qué ficha hay bajo el dedo. (x, y) va en coordenadas de la raíz. */
    tocada(x, y) { const libres = new Set(partida.libres()); return fichaTocada(cajas.filter((c) => partida.lugar[c.ficha] === EN_TABLERO), (i) => libres.has(i), x, y); },
    /** Rectángulo de una ficha del tablero, para colocar un aviso a su lado. */
    lugarDe(i) { const { x, y } = piezas[i].caja; return { x, y, ancho: a, alto: h }; },
    /** Una ficha suelta y grande. Con `silueta`, solo la sombra del animal: es la de una especie sin descubrir. */
    dibujoDe: (id, lado, silueta = false) => crearFichas({ arte, ancho: lado, alto: Math.round(lado * 1.28), grosor: grosorDe(lado), densidad: Math.min(3, globalThis.devicePixelRatio || 1) }).ficha(id, !silueta, silueta),
    get activa() { return bucle.activo; },
  };
}
