/* Partículas y ondas. Cada región suelta las suyas; todas llevan además astillas, porque lo que choca es madera. */
import { nuevoLienzo } from './fichas.js';

const D = 2;                                              // los dibujos se preparan al doble, para que se vean nítidos
function dibujo(lado, pintar) { const L = nuevoLienzo(lado * D, lado * D), c = L.getContext('2d'); c.scale(D, D); c.translate(lado / 2, lado / 2); pintar(c); L.lado = lado; return L; }
const circulo = (c, x, y, r, color) => { c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
/** Una hoja o un pétalo: dos curvas que se juntan en las puntas, con su nervio. */
const lamina = (lado, largo, ancho, color, borde) => dibujo(lado, (c) => {
  c.fillStyle = color; c.beginPath(); c.moveTo(-largo, 0); c.quadraticCurveTo(0, -ancho, largo, 0); c.quadraticCurveTo(0, ancho, -largo, 0); c.fill();
  c.strokeStyle = borde; c.lineWidth = 0.8; c.stroke(); c.beginPath(); c.moveTo(-largo * 0.8, 0); c.lineTo(largo * 0.9, 0); c.stroke();
});

const FORMAS = {
  astilla: (color) => dibujo(14, (c) => { c.fillStyle = color; c.beginPath(); c.moveTo(-6, -1); c.lineTo(1, -3); c.lineTo(6, 0); c.lineTo(2, 2); c.lineTo(-5, 2.4); c.fill(); c.strokeStyle = 'rgba(60,30,8,.55)'; c.lineWidth = 0.7; c.stroke(); }),
  gota: () => dibujo(14, (c) => {
    c.fillStyle = '#2fb3cf'; c.beginPath(); c.moveTo(0, -6); c.quadraticCurveTo(5, 1, 0, 5.5); c.quadraticCurveTo(-5, 1, 0, -6); c.fill(); c.strokeStyle = 'rgba(10,70,95,.6)'; c.lineWidth = 0.8; c.stroke(); circulo(c, -1.2, 1.4, 1.2, 'rgba(255,255,255,.85)');
  }),
  burbuja: () => dibujo(16, (c) => { circulo(c, 0, 0, 6.5, 'rgba(190,240,250,.42)'); c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 1.2; c.beginPath(); c.arc(0, 0, 6.5, 0, 7); c.stroke(); circulo(c, -2.2, -2.4, 1.6, '#fff'); }),
  espuma: () => dibujo(16, (c) => { for (const [x, y, r] of [[-3, 1, 3.6], [2.6, 1.6, 3.2], [0, -2, 3.4]]) circulo(c, x, y, r, 'rgba(255,255,255,.88)'); }),
  arena: () => dibujo(6, (c) => circulo(c, 0, 0, 2.2, '#f0cf8a')),
  brillo: () => dibujo(20, (c) => { c.fillStyle = '#fff6cf'; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 1.7 : 9; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.fill(); }),
  hoja: () => lamina(18, 8, 7.5, '#5fae3c', 'rgba(24,66,14,.75)'),
  helecho: () => lamina(18, 8, 5, '#a9d65a', 'rgba(56,92,16,.7)'),
  petalo: () => lamina(16, 7, 5, '#ff8a2b', 'rgba(150,50,6,.7)'),                 // chuquiragua, la flor del páramo
  paja: () => lamina(20, 9, 2.4, '#f2d27c', 'rgba(130,86,22,.7)'),
  pluma: () => dibujo(18, (c) => { c.fillStyle = 'rgba(255,255,255,.95)'; c.beginPath(); c.moveTo(-8, 1); c.quadraticCurveTo(-1, -6, 8, -2); c.quadraticCurveTo(1, 4, -8, 1); c.fill(); c.strokeStyle = 'rgba(80,70,90,.6)'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(-9, 2); c.quadraticCurveTo(0, -2, 8, -2); c.stroke(); }),
};
/** Por región: qué suelta un choque y cuánto pesa cada cosa (negativo: sube, como las burbujas), qué trae el viento y de qué es la fiesta. */
const REGION = {
  galapagos: { suelta: [['gota', 760], ['burbuja', -90], ['brillo', 60]], viento: ['espuma', 'gota'], fiesta: ['burbuja', 'gota'], onda: '#7fe3f0' },
  costa: { suelta: [['espuma', 420], ['arena', 820], ['brillo', 60]], viento: ['espuma', 'arena'], fiesta: ['espuma', 'burbuja'], onda: '#ffc48f' },
  andes: { suelta: [['petalo', 300], ['pluma', 90], ['brillo', 60]], viento: ['paja', 'pluma'], fiesta: ['petalo', 'pluma'], onda: '#cdbfff' },
  amazonia: { suelta: [['hoja', 300], ['gota', 760], ['brillo', 60]], viento: ['hoja', 'helecho'], fiesta: ['hoja', 'helecho'], onda: '#bdf0a2' },
};

export function crearParticulas({ calma = () => false, azar = Math.random } = {}) {
  let vivas = [], ondas = [];
  const hechas = new Map();
  const forma = (n) => { if (!hechas.has(n)) hechas.set(n, n.startsWith('#') ? FORMAS.astilla(n) : FORMAS[n]()); return hechas.get(n); };
  const nueva = (n, x, y, angulo, rapidez, peso, vida, tam) => vivas.push({ L: forma(n), x, y, vx: Math.cos(angulo) * rapidez, vy: Math.sin(angulo) * rapidez, giro: azar() * 6, vGiro: (azar() - 0.5) * 14, peso, vida, edad: 0, tam });
  return {
    get vivas() { return vivas.length + ondas.length; },
    /** El choque de una pareja. `fuerza` es el combo, de 1 a 5. */
    estallar(x, y, region, fuerza = 1) {
      const total = calma() ? 6 : 26 + fuerza * 7, { suelta, onda } = REGION[region] ?? REGION.galapagos;
      for (let i = 0; i < total; i++) {
        const a = azar() * Math.PI * 2, r = 110 + azar() * (250 + fuerza * 32), [n, peso] = i % 3 === 0 ? [['#e2b274', '#b98147', '#8a5a2c'][i % 9 / 3], 900] : suelta[Math.floor(azar() * suelta.length)];
        nueva(n, x + Math.cos(a) * 14, y + Math.sin(a) * 14, a, r, peso, 0.5 + azar() * 0.5, 0.85 + azar() * 0.95);
      }
      ondas.push({ x, y, edad: 0, vida: 0.44, hasta: 54 + fuerza * 11, color: onda, ancho: 6 + fuerza * 1.4 });
    },
    /** Un soplo de viento que cruza el tablero, para Mezclar: lleva lo que haya en ese parque. */
    soplar(x0, y0, ancho, alto, region) {
      const [mucho, poco] = (REGION[region] ?? REGION.galapagos).viento;
      for (let i = 0, n = calma() ? 6 : 26; i < n; i++) nueva(i % 3 ? mucho : poco, x0 - 20 - azar() * ancho * 0.5, y0 + azar() * alto, -0.15 + azar() * 0.3, 420 + azar() * 260, 40, 0.9 + azar() * 0.5, 0.6 + azar() * 0.7);
    },
    /** Lluvia de fiesta al completar el parque. */
    celebrar(ancho, alto, region) {
      const [una, otra] = (REGION[region] ?? REGION.galapagos).fiesta;
      for (let i = 0, n = calma() ? 10 : 110; i < n; i++) nueva([una, 'brillo', otra, '#e2b274', 'brillo'][i % 5], azar() * ancho, alto * (0.5 + azar() * 0.55), -Math.PI / 2 + (azar() - 0.5) * 0.7, 300 + azar() * 560, 330, 1.2 + azar() * 1.1, 0.9 + azar() * 1.2);
    },
    avanzar(dt) {
      for (const p of vivas) {
        p.edad += dt; p.vy += p.peso * dt;
        const roce = 1 - 1.5 * dt; p.vx *= roce; p.vy *= roce;
        p.x += p.vx * dt; p.y += p.vy * dt; p.giro += p.vGiro * dt;
      }
      for (const o of ondas) o.edad += dt;
      vivas = vivas.filter((p) => p.edad < p.vida); ondas = ondas.filter((o) => o.edad < o.vida);
    },
    /** `tocar` apunta la zona pintada, para borrar solo eso en el cuadro siguiente. */
    dibujar(c, d, adelanto, tocar) {
      for (const o of ondas) {
        const k = o.edad / o.vida, r = 10 + (o.hasta - 10) * (1 - (1 - k) ** 2);
        c.globalAlpha = (1 - k) * 0.85; c.strokeStyle = o.color; c.lineWidth = o.ancho * (1 - k * 0.75) * d; c.beginPath(); c.arc(o.x * d, o.y * d, r * d, 0, 7); c.stroke();
        tocar(o.x, o.y, r + o.ancho);
      }
      for (const p of vivas) {
        const k = p.edad / p.vida, s = p.tam * (1 - k * 0.35) * d / D, cos = Math.cos(p.giro) * s, sen = Math.sin(p.giro) * s, x = p.x + p.vx * adelanto, y = p.y + p.vy * adelanto, m = p.L.width / 2;
        c.globalAlpha = k < 0.6 ? 1 : (1 - k) / 0.4; c.setTransform(cos, sen, -sen, cos, x * d, y * d); c.drawImage(p.L, -m, -m);
        tocar(x, y, p.L.lado * 0.75);
      }
      c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1;
    },
    vaciar() { vivas = []; ondas = []; },
  };
}
