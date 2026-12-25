/* El paisaje del parque: la ilustración, de día o de noche, y encima un poco de vida, distinta en cada uno (la dice `vida` en datos/arte.js).
   Se dibuja a unos 14 cuadros por segundo, en un lienzo aparte, y descansa medio minuto después del último toque. */
import { PAISAJES } from '../datos/arte.js';
import { AVES } from './aves.js';
import { nuevoLienzo } from './fichas.js';
import { entre, mezcla } from '../movimiento.js';

const CADA = 70, DESCANSO = 30000, VUELOS = [9, 26], CAMBIO = 900;      // milisegundos entre dibujos, hasta descansar, segundos entre ave y ave, y lo que tarda en cambiar de parque
const LUZ = {
  dia: { destello: '#fffbe6', espuma: '#ffffff', niebla: [246, 249, 250], ceniza: '#5d5852', hoja: ['#7fa83a', '#c9a23a', '#4f8a34'] },
  noche: { destello: '#dcebff', espuma: '#b9d3ee', niebla: [138, 164, 200], ceniza: '#8d93a6', hoja: ['#2c4a3a', '#4a4a34', '#223f33'] },
};
/** Lo que el aire lleva despacio: cuántas, a qué velocidad caen y se van de lado, en píxeles por segundo, y cuánto se mecen. */
const FLOTA = { hojas: { n: 8, cae: [15, 28], lado: [-9, 12], vaiven: 24, tam: [4.5, 8] }, semillas: { n: 14, cae: [3, 10], lado: [9, 24], vaiven: 12, tam: [1.6, 3] }, ceniza: { n: 40, cae: [12, 28], lado: [-9, 3], vaiven: 7, tam: [0.9, 2.1] } };

/** `raiz` ocupa toda la pantalla, detrás de lo demás. */
export function crearPaisaje({ raiz, arte, calma = () => false, azar = Math.random }) {
  const lienzo = document.createElement('canvas'), c = lienzo.getContext('2d');
  let datos = null, cual = null, momento = 'dia', ancho = 0, alto = 0, e = 1, x0 = 0, y0 = 0, t = 0, antes = 0, hasta = 0, reloj = 0;
  let destellos = [], estrellas = [], flotan = [], nubes = [], luces = [], ave = null, falta = 4;
  raiz.append(lienzo);
  const X = (x) => x0 + x * e, Y = (y) => y0 + y * e, entreDos = (a, b) => a + azar() * (b - a), sinuso = (k) => Math.sin(entre(k, 0, 1) * Math.PI);

  /* ---- La ilustración ---- */

  function poner(parque) {
    const suyas = Object.values(arte.paisajes[parque] ?? {}); if (cual === parque && suyas.length && suyas.every((i) => raiz.contains(i))) return;
    const viejas = [...raiz.querySelectorAll('img')], estrena = !viejas.length || calma();
    datos = PAISAJES[parque]; cual = parque; destellos = []; estrellas = []; flotan = []; nubes = []; luces = []; ave = null; falta = 4;
    for (const m of ['noche', 'dia']) { const i = arte.paisajes[parque]?.[m]; if (i) { i.alt = ''; i.className = `paisaje ${m}${estrena ? '' : ' entra'}`; lienzo.before(i); } }
    if (estrena) viejas.forEach((i) => i.remove()); else setTimeout(() => viejas.forEach((i) => { if (!raiz.contains(i) || i !== arte.paisajes[cual]?.dia && i !== arte.paisajes[cual]?.noche) i.remove(); }), CAMBIO);
    medir();
  }
  /** Coloca la ilustración para que cubra la pantalla, sin deformarla y sin perder el punto de interés. */
  function medir() {
    if (!datos) return;
    ({ clientWidth: ancho, clientHeight: alto } = raiz);
    const [w, h] = datos.medidas, [fx, fy] = datos.foco;
    e = Math.max(ancho / w, alto / h); x0 = (ancho - w * e) * fx; y0 = (alto - h * e) * fy;
    raiz.style.setProperty('--foco', `${fx * 100}% ${fy * 100}%`);
    lienzo.width = Math.round(ancho); lienzo.height = Math.round(alto);      // lo que se dibuja aquí es suave: no necesita más nitidez
    flotan = []; pintar(0);
  }
  function luz(nueva) { momento = nueva; raiz.dataset.momento = nueva; if (datos) pintar(0); }

  /* ---- La vida ---- */

  function pintar(dt) {
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, lienzo.width, lienzo.height);
    if (calma()) return;
    t += dt;
    const { vida } = datos, noche = momento === 'noche', color = LUZ[momento];
    if (noche) { pintarEstrellas(); if (vida.crater) pintarCrater(vida.crater); }
    if (vida.niebla) pintarNiebla(dt, vida.niebla, color.niebla);
    if (vida.rayos && !noche) pintarRayos(vida.rayos);
    if (vida.destellos) pintarDestellos(dt, vida.destellos, vida.color?.[momento] ?? color.destello);
    if (datos.orilla) pintarEspuma(color.espuma);
    if (vida.ave) pintarAve(dt, AVES[vida.ave], momento);
    if (vida.flota) pintarFlota(dt, vida.flota, color);
    if (vida.luciernagas && noche) pintarLuces(vida.luciernagas);
    c.globalAlpha = 1;
  }

  /** Un punto al azar dentro del agua que se ve. */
  function enElAgua() {
    const m = datos.mar, xs = m.map((p) => p[0]), ys = m.map((p) => p[1]);
    for (let n = 0; n < 40; n++) {
      const x = entreDos(Math.min(...xs), Math.max(...xs)), y = entreDos(Math.min(...ys), Math.max(...ys));
      if (dentro(m, x, y) && X(x) > 0 && X(x) < ancho && Y(y) > 0 && Y(y) < alto) return [x, y];
    }
    return null;
  }
  function pintarDestellos(dt, cuantos, color) {
    const ys = datos.mar.map((p) => p[1]), arriba = Math.min(...ys), abajo = Math.max(...ys);
    while (destellos.length < cuantos) { const p = enElAgua(); if (!p) break; destellos.push({ x: p[0], y: p[1], edad: -azar() * 2.6, vida: 0.9 + azar() * 1.3, largo: 0.6 + azar() * 0.9 }); }
    c.fillStyle = color;
    for (const g of destellos) {
      g.edad += dt; if (g.edad < 0) continue;
      const cerca = 0.45 + 1.25 * ((g.y - arriba) / (abajo - arriba)), brilla = sinuso(g.edad / g.vida), w = 15 * g.largo * cerca * e * (0.4 + 0.6 * brilla), h = 1.5 * cerca * e;
      c.globalAlpha = 0.72 * brilla; c.beginPath(); c.ellipse(X(g.x) + Math.sin(g.edad * 1.7) * 3 * e, Y(g.y), w, Math.max(0.6, h), 0, 0, 7); c.fill();
    }
    destellos = destellos.filter((g) => g.edad < g.vida);
  }

  /** Dos láminas de agua muy finas que suben por la arena y se retiran, una detrás de otra. */
  function pintarEspuma(color) {
    c.strokeStyle = color; c.lineCap = c.lineJoin = 'round';
    for (const desfase of [0, 0.5]) {
      const k = (t / 7.2 + desfase) % 1, sube = sinuso(k), p = datos.orilla.map(([x, y], i) => [X(x + Math.sin(i * 1.9 + t * 0.5) * 3), Y(y + mezcla(-30, 5, sube) + Math.sin(i * 2.7 + t * 0.7) * 5)]);
      c.beginPath(); c.moveTo(...p[0]);
      for (let i = 1; i < p.length - 1; i++) c.quadraticCurveTo(...p[i], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2);
      for (const [grueso, alfa] of [[26, 0.05], [17, 0.07], [9, 0.10], [3, 0.16]]) { c.globalAlpha = alfa * sube * (momento === 'noche' ? 0.8 : 1.5); c.lineWidth = grueso * e; c.stroke(); }
    }
  }

  function pintarAve(dt, { bandada, dibujar }, momento) {
    if (!ave) { falta -= dt; if (falta <= 0) { const desde = azar() < 0.5 ? -1 : 1; ave = { desde, k: 0, y: entreDos(...datos.cielo), dura: entreDos(13, 18), tam: entreDos(0.75, 1.15) }; } else return; }
    ave.k += dt / ave.dura;
    if (ave.k >= 1.15) { ave = null; falta = entreDos(...VUELOS); return; }
    const s = 0.62 * ave.tam * Math.max(0.7, e);
    bandada.forEach(([atras, abajo], i) => {
      const k = ave.k - (atras * s) / (ancho + 80), x = ave.desde < 0 ? mezcla(-40, ancho + 40, k) : mezcla(ancho + 40, -40, k);
      c.save(); c.translate(x, Y(ave.y) + abajo * s + Math.sin(k * 7) * 9 * e); c.scale(-ave.desde * s, s); c.globalAlpha = 0.85; dibujar(c, t + i * 0.7, k, momento); c.restore();
    });
  }

  function pintarEstrellas() {
    if (!estrellas.length) {
      const { estrellas: hueco, montes, luna: [lx, ly, lr] } = datos, cabe = (x, y) => (hueco ? dentro(hueco, x, y) : !dentro(montes, x, y)) && Math.hypot(x - lx, y - ly) > lr + 12;
      estrellas = Array.from({ length: hueco ? 48 : 34 }, () => ({ x: azar() * datos.medidas[0], y: entreDos(8, datos.cielo[1] * 0.92), r: 0.6 + azar() * 1.1, f: azar() * 7, v: 0.8 + azar() * 1.8 })).filter((s) => cabe(s.x, s.y));
    }
    c.fillStyle = '#f4f7ff';
    for (const s of estrellas) { c.globalAlpha = 0.45 + 0.45 * Math.sin(s.f + t * s.v); c.beginPath(); c.arc(X(s.x), Y(s.y), s.r * e, 0, 7); c.fill(); }
  }

  /** Bancos de niebla que cruzan despacio, unos más cerca que otros. */
  function pintarNiebla(dt, { franja: [arriba, abajo], bancos, fuerza }, color) {
    while (nubes.length < bancos) { const z = azar(); nubes.push({ x: azar() * 1.6 - 0.3, y: mezcla(arriba, abajo, (nubes.length + azar() * 0.6) / bancos), v: (0.008 + 0.014 * z) * (azar() < 0.5 ? -1 : 1), w: 0.7 + 0.6 * azar(), h: 62 + 60 * azar(), f: azar() * 7 }); }
    const L = bruma(color);
    for (const n of nubes) {
      n.x += n.v * dt; if (n.x > 1.4) n.x = -0.4; if (n.x < -0.4) n.x = 1.4;
      const w = n.w * Math.max(ancho, 420) * 1.15, h = n.h * e * 1.9;
      c.globalAlpha = fuerza * (0.72 + 0.28 * Math.sin(n.f + t * 0.22)); c.drawImage(L, n.x * ancho - w / 2, Y(n.y) - h / 2 + Math.sin(n.f + t * 0.16) * 7, w, h);
    }
  }
  const brumas = new Map();
  function bruma(color) {
    const clave = color.join();
    if (!brumas.has(clave)) {
      const L = nuevoLienzo(256, 96), b = L.getContext('2d'); b.scale(1, 96 / 256);
      for (const [x, r, a] of [[128, 124, 0.62], [82, 78, 0.34], [172, 80, 0.34]]) { const g = b.createRadialGradient(x, 128, 0, x, 128, r); g.addColorStop(0, `rgba(${clave},${a})`); g.addColorStop(0.5, `rgba(${clave},${a * 0.42})`); g.addColorStop(1, `rgba(${clave},0)`); b.fillStyle = g; b.fillRect(0, 0, 256, 256); }
      brumas.set(clave, L);
    }
    return brumas.get(clave);
  }

  /** Haces de sol que bajan entre las copas y respiran. Cada uno: por dónde entra, su ancho y su largo, sobre la ilustración. */
  function pintarRayos(haces) {
    haces.forEach(([x, w, largo], i) => {
      const g = c.createLinearGradient(0, 0, 0, Y(largo)), a = 0.2 * (0.62 + 0.38 * Math.sin(t * (0.3 + i * 0.07) + i * 2.1));
      g.addColorStop(0, `rgba(255,246,196,${a})`); g.addColorStop(0.55, `rgba(255,244,190,${a * 0.5})`); g.addColorStop(1, 'rgba(255,244,190,0)');
      c.globalAlpha = 1; c.fillStyle = g; c.beginPath(); c.moveTo(X(x), 0); c.lineTo(X(x + w), 0); c.lineTo(X(x + w * 1.9 + largo * 0.34), Y(largo)); c.lineTo(X(x + largo * 0.34 - w * 0.5), Y(largo)); c.fill();
    });
  }

  /** Hojas, semillas de ceibo o ceniza: salen por un lado y vuelven a entrar por el otro. */
  function pintarFlota(dt, que, color) {
    const q = FLOTA[que], b = Math.max(1, Math.sqrt(ancho * alto / 330000));
    while (flotan.length < q.n * b) flotan.push({ x: azar() * ancho, y: azar() * alto, cae: entreDos(...q.cae), lado: entreDos(...q.lado), tam: entreDos(...q.tam), f: azar() * 7, v: 0.5 + azar() * 0.8, cual: Math.floor(azar() * 3) });
    for (const p of flotan) {
      p.y += p.cae * dt; p.x += p.lado * dt; p.f += p.v * dt;
      if (p.y > alto + 14) { p.y = -14; p.x = azar() * ancho; } if (p.x > ancho + 30) p.x = -30; if (p.x < -30) p.x = ancho + 30;
      const x = p.x + Math.sin(p.f) * q.vaiven;
      if (que === 'hojas') { c.save(); c.translate(x, p.y); c.rotate(Math.sin(p.f * 1.3) * 1.1 + p.cual); c.scale(1, 0.35 + 0.65 * Math.abs(Math.sin(p.f * 0.9))); c.globalAlpha = 0.85; c.fillStyle = color.hoja[p.cual]; c.beginPath(); c.moveTo(-p.tam, 0); c.quadraticCurveTo(0, -p.tam * 0.8, p.tam, 0); c.quadraticCurveTo(0, p.tam * 0.8, -p.tam, 0); c.fill(); c.restore(); continue; }
      if (que === 'semillas') { const r = p.tam * 2.4; c.globalAlpha = momento === 'noche' ? 0.5 : 0.9; c.drawImage(halo('255,252,240', '255,255,255'), x - r, p.y - r, r * 2, r * 2); continue; }      // la pelusa del ceibo
      c.globalAlpha = 0.55; c.fillStyle = color.ceniza; c.beginPath(); c.arc(x, p.y, p.tam, 0, 7); c.fill();
    }
  }

  /** Luciérnagas: pasean sin rumbo y se encienden a ratos. */
  function pintarLuces(cuantas) {
    while (luces.length < cuantas) luces.push({ x: azar(), y: mezcla(0.3, 0.98, azar()), f: azar() * 7, v: 0.25 + azar() * 0.35, r: 5 + azar() * 5 });
    const L = halo('190,255,120', '255,255,214');
    c.globalCompositeOperation = 'lighter';
    for (const l of luces) {
      const a = Math.max(0, Math.sin(l.f * 3 + t * l.v * 4)) ** 1.6; if (a < 0.02) continue;
      const x = l.x * ancho + Math.sin(l.f + t * l.v) * 34, y = l.y * alto + Math.cos(l.f * 2 + t * l.v * 0.8) * 22;
      c.globalAlpha = a * 0.95; c.drawImage(L, x - l.r, y - l.r, l.r * 2, l.r * 2);
    }
    c.globalCompositeOperation = 'source-over';
  }
  /** El resplandor de la lava, que late despacio en la cima. */
  function pintarCrater([x, y, r]) {
    const L = halo('255,104,30', '255,214,130'), k = (0.8 + 0.2 * Math.sin(t * 0.9) * Math.sin(t * 0.37 + 1)) * r * e;
    c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.5 + 0.16 * Math.sin(t * 1.1); c.drawImage(L, X(x) - k, Y(y) - k, k * 2, k * 2); c.globalCompositeOperation = 'source-over';
  }
  const halos = new Map();
  function halo(fuera, centro) {
    if (!halos.has(fuera)) { const L = nuevoLienzo(64, 64), b = L.getContext('2d'), g = b.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, `rgba(${centro},1)`); g.addColorStop(0.18, `rgba(${fuera},.8)`); g.addColorStop(0.5, `rgba(${fuera},.22)`); g.addColorStop(1, `rgba(${fuera},0)`); b.fillStyle = g; b.fillRect(0, 0, 64, 64); halos.set(fuera, L); }
    return halos.get(fuera);
  }

  /* ---- El ritmo ---- */

  function latido() {
    reloj = 0;
    const ahora = performance.now();
    if (ahora > hasta || calma() || !datos) return;
    requestAnimationFrame(() => pintar(entre((ahora - antes) / 1000, 0, 0.15)));
    antes = ahora; reloj = setTimeout(latido, CADA);
  }
  return {
    poner, medir, luz,
    get parque() { return cual; },
    /** Llámalo en cada toque: el paisaje vive medio minuto más. */
    despertar() { hasta = performance.now() + DESCANSO; if (!reloj) { antes = performance.now(); latido(); } },
    dormir() { hasta = 0; clearTimeout(reloj); reloj = 0; },
    get despierto() { return reloj !== 0; },
  };
}

/** Si un punto cae dentro de un polígono. */
export function dentro(poligono, x, y) {
  let si = false;
  for (let i = 0, j = poligono.length - 1; i < poligono.length; j = i++) { const [a, b] = poligono[i], [m, n] = poligono[j]; if (b > y !== n > y && x < ((m - a) * (y - b)) / (n - b) + a) si = !si; }
  return si;
}
