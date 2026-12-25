/* Fichas de madera. Cada una se dibuja una sola vez, al cargar o cuando cambia el tamaño; después solo se copia.
   La luz viene de arriba a la izquierda: el grosor y las sombras caen a la derecha y abajo, como en vista/medidas.js. */
import { REGION_DE } from '../datos/especies.js';

/** Cada región tiene un marco de color y de forma distintos, para no depender solo del color. */
export const MARCOS = {
  galapagos: { claro: '#43b9c9', oscuro: '#0d5b6e', ventana: chaflan },
  andes: { claro: '#9785e6', oscuro: '#43328c', ventana: escalon },
  amazonia: { claro: '#64b84d', oscuro: '#215c1d', ventana: hoja },
  costa: { claro: '#f5934f', oscuro: '#a63f16', ventana: ola },
};
/** Con qué desenfoque cae la sombra según lo alta que esté la ficha, en píxeles de pantalla. */
const DESENFOQUES = [2.2, 5, 9, 14];

export const nuevoLienzo = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.ceil(w), height: Math.ceil(h) });
const caja = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };

function chaflan(c, x, y, w, h) {                         // Galápagos: esquinas cortadas, como la roca volcánica
  const k = w * 0.17, X = x + w, Y = y + h;
  for (const [px, py] of [[x + k, y], [X - k, y], [X, y + k], [X, Y - k], [X - k, Y], [x + k, Y], [x, Y - k], [x, y + k]]) c.lineTo(px, py);
}
function escalon(c, x, y, w, h) {                         // Andes: esquinas en escalón, como la chakana
  const m = w * 0.095, X = x + w, Y = y + h;
  for (const [px, py] of [[x + 2 * m, y], [X - 2 * m, y], [X - 2 * m, y + m], [X - m, y + m], [X - m, y + 2 * m], [X, y + 2 * m], [X, Y - 2 * m], [X - m, Y - 2 * m], [X - m, Y - m], [X - 2 * m, Y - m],
    [X - 2 * m, Y], [x + 2 * m, Y], [x + 2 * m, Y - m], [x + m, Y - m], [x + m, Y - 2 * m], [x, Y - 2 * m], [x, y + 2 * m], [x + m, y + 2 * m], [x + m, y + m], [x + 2 * m, y + m]]) c.lineTo(px, py);
}
function hoja(c, x, y, w, h) {                            // Amazonía: dos esquinas muy redondas y dos en punta
  const g = w * 0.42, k = w * 0.04, X = x + w, Y = y + h;
  c.moveTo(x + g, y); c.lineTo(X - k, y); c.quadraticCurveTo(X, y, X, y + k); c.lineTo(X, Y - g); c.quadraticCurveTo(X, Y, X - g, Y);
  c.lineTo(x + k, Y); c.quadraticCurveTo(x, Y, x, Y - k); c.lineTo(x, y + g); c.quadraticCurveTo(x, y, x + g, y);
}
function ola(c, x, y, w, h) {                             // Costa: esquinas mordidas en curva, como olas
  const k = w * 0.17, X = x + w, Y = y + h, q = Math.PI / 2;
  c.moveTo(x + k, y); c.lineTo(X - k, y); c.arc(X, y, k, 2 * q, q, true); c.lineTo(X, Y - k); c.arc(X, Y, k, -q, 2 * q, true);
  c.lineTo(x + k, Y); c.arc(x, Y, k, 0, -q, true); c.lineTo(x, y + k); c.arc(x, y, k, q, 0, true);
}

/** Extiende la foto de una tabla sobre toda la forma recortada. `desde` cambia el trozo, para que no se repitan las vetas. */
function tabla(c, textura, w, h, alfa, modo = 'source-over', desde = 0) {
  if (!textura) return;
  const lado = Math.min(textura.width, textura.height), corte = lado * 0.62, x = (textura.width - corte) * ((desde * 0.37) % 1), y = (textura.height - corte) * ((desde * 0.61) % 1);
  c.save(); c.globalAlpha = alfa; c.globalCompositeOperation = modo;
  c.drawImage(textura, x, y, corte, Math.min(corte * h / w, textura.height - y), 0, 0, w, h);
  c.restore();
}

/**
 * Dibuja una ficha entera. Todas las medidas van en píxeles del lienzo: w y h son la cara; gx y gy, el grosor que asoma a la derecha y abajo.
 */
function tallar({ arte, id, w, h, gx, gy, d, margen, libre, silueta }) {
  const L = nuevoLienzo(w + gx + 2 * margen, h + gy + 2 * margen), c = L.getContext('2d'), { claro, oscuro, ventana } = MARCOS[REGION_DE[id]];
  const r = w * 0.12, pasos = Math.max(2, Math.ceil(Math.max(gx, gy))), vetas = id.length + id.charCodeAt(0);
  c.translate(margen, margen); c.imageSmoothingQuality = 'high';

  // el grosor: la misma tabla, en sombra; más oscura cuanto más abajo
  for (let i = pasos; i >= 1; i--) {
    const t = i / pasos;
    caja(c, gx * t, gy * t, w, h, r);
    const g = c.createLinearGradient(w * 0.7, 0, w * 0.55, h + gy);
    g.addColorStop(0, t > 0.75 ? '#7d4f28' : '#a8723d'); g.addColorStop(1, t > 0.75 ? '#3f2410' : '#6d4320');
    c.fillStyle = g; c.fill();
  }

  // la cara: marco pintado con el color de la región, dejando ver la veta
  c.save(); caja(c, 0, 0, w, h, r); c.clip();
  let g = c.createLinearGradient(0, 0, w * 0.55, h);
  g.addColorStop(0, claro); g.addColorStop(1, oscuro); c.fillStyle = g; c.fillRect(0, 0, w, h);
  tabla(c, arte.maderaOscura, w, h, 0.55, 'overlay', vetas);
  tabla(c, arte.maderaClara, w, h, 0.35, 'soft-light', vetas + 3);

  // el panel hundido donde va el animal: madera clara, teñida para distinguir unas especies de otras
  const b = w * 0.068, vx = b, vy = b, vw = w - 2 * b, vh = h - 2 * b;
  const panel = () => { c.beginPath(); ventana(c, vx, vy, vw, vh); c.closePath(); };
  c.save(); panel(); c.clip();
  c.fillStyle = '#fbf0d9'; c.fillRect(0, 0, w, h);
  tabla(c, arte.maderaClara, w, h, 0.5, 'multiply', vetas + 7);
  g = c.createRadialGradient(w * 0.42, h * 0.4, w * 0.1, w * 0.5, h * 0.5, h * 0.72);
  g.addColorStop(0, '#fffdf6'); g.addColorStop(1, arte.fondos[id] ?? '#ecd5a8');
  c.globalCompositeOperation = 'multiply'; c.fillStyle = g; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'source-over';
  c.lineWidth = 3 * d; c.strokeStyle = 'rgba(45,22,6,.4)'; c.save(); c.translate(0.9 * d, 1.1 * d); c.beginPath(); ventana(c, vx - d, vy - d, vw + 2 * d, vh + 2 * d); c.closePath(); c.stroke(); c.restore();
  c.restore();
  c.lineWidth = 0.9 * d; c.strokeStyle = 'rgba(30,14,4,.7)'; panel(); c.stroke();

  // el animal, en relieve: asoma un poco sobre el marco y deja su sombra en el panel
  const dibujo = silueta ? sombraDe(arte.animales[id]) : arte.animales[id];
  if (dibujo) {
    const lugar = { x: w * 0.045, y: h * 0.04, w: w * 0.91, h: h * 0.92 }, e = Math.min(lugar.w / dibujo.width, lugar.h / dibujo.height), aw = dibujo.width * e, ah = dibujo.height * e;
    c.save(); c.shadowColor = 'rgba(35,16,4,.6)'; c.shadowBlur = 2.4 * d * w / (47 * d); c.shadowOffsetX = 1.1 * w / 47; c.shadowOffsetY = 1.6 * w / 47;
    c.drawImage(dibujo, lugar.x + (lugar.w - aw) / 2, lugar.y + (lugar.h - ah) / 2, aw, ah); c.restore();
  } else {                                                // si faltara el dibujo, al menos se puede leer y jugar
    c.fillStyle = '#2b1a0c'; c.font = `800 ${w * 0.3}px system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(id.slice(0, 3).toUpperCase(), w / 2, h / 2);
  }

  // canto biselado y barniz
  c.lineWidth = 1.7 * d; c.strokeStyle = 'rgba(255,250,232,.6)'; caja(c, 0.5 * d, 0.5 * d, w + 3 * d, h + 3 * d, r); c.stroke();
  c.strokeStyle = 'rgba(20,8,0,.4)'; caja(c, -3 * d, -3 * d, w + 2.7 * d, h + 2.7 * d, r); c.stroke();
  g = c.createLinearGradient(0, 0, w * 0.8, h * 0.62);
  g.addColorStop(0, 'rgba(255,255,255,.3)'); g.addColorStop(0.4, 'rgba(255,255,255,.06)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.restore();

  if (libre) { c.lineWidth = 1.3 * d; c.strokeStyle = '#fff3cd'; caja(c, 0.6 * d, 0.6 * d, w - 1.2 * d, h - 1.2 * d, r * 0.95); c.stroke(); }
  else {                                                  // bloqueada: más oscura y con menos color, sin borde claro
    c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(52,44,58,.3)'; c.fillRect(-margen, -margen, L.width, L.height);
    c.globalCompositeOperation = 'multiply'; c.save(); caja(c, 0, 0, w, h, r); c.clip(); c.fillStyle = 'rgba(132,126,152,.42)'; c.fillRect(0, 0, w, h); c.restore(); c.globalCompositeOperation = 'source-over';
  }
  // contorno por fuera, para separar maderas del mismo color
  c.globalCompositeOperation = 'destination-over'; c.lineWidth = 1.3 * d; c.strokeStyle = 'rgba(26,12,3,.9)';
  for (let i = 0; i <= pasos; i++) { caja(c, gx * i / pasos, gy * i / pasos, w, h, r); c.stroke(); }
  return L;
}

/** El animal en una sola tinta, para el álbum. */
function sombraDe(dibujo) {
  if (!dibujo) return null;
  const L = nuevoLienzo(dibujo.width, dibujo.height), c = L.getContext('2d');
  c.drawImage(dibujo, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = '#4a3322'; c.fillRect(0, 0, L.width, L.height);
  return L;
}

/** Juego de fichas para un tamaño: `ancho`, `alto` y `grosor` van en píxeles de pantalla. */
export function crearFichas({ arte, ancho, alto, grosor, densidad: d }) {
  const w = Math.round(ancho * d), h = Math.round(alto * d), gx = Math.max(1, Math.round(grosor.x * d)), gy = Math.max(1, Math.round(grosor.y * d)), margen = Math.ceil(2 * d);
  const hechas = new Map(), sombras = [];
  const ficha = (id, libre, silueta = false) => {
    const clave = `${id}${libre}${silueta}${Boolean(arte.animales[id])}`;       // si el dibujo llega tarde, la ficha se vuelve a tallar
    if (!hechas.has(clave)) hechas.set(clave, tallar({ arte, id, w, h, gx, gy, d, margen, libre, silueta }));
    return hechas.get(clave);
  };
  const sombra = (nivel) => {
    if (sombras[nivel]) return sombras[nivel];
    const s = DESENFOQUES[nivel] * d, borde = Math.ceil(s * 2.2), L = nuevoLienzo(w + gx + 2 * borde, h + gy + 2 * borde), c = L.getContext('2d');
    c.shadowColor = '#000'; c.shadowBlur = s * 2; c.shadowOffsetX = 10000;      // solo se ve la sombra: la forma queda fuera del lienzo
    caja(c, borde - 10000, borde, w + gx, h + gy, w * 0.13); c.fill();
    L.borde = borde;
    return (sombras[nivel] = L);
  };
  return {
    ficha,
    /** Talla de antemano lo que se va a usar, para que el primer vuelo no vaya a tirones. */
    preparar(ids) { for (const id of ids) { ficha(id, true); ficha(id, false); } DESENFOQUES.forEach((_, nivel) => sombra(nivel)); },
    /** Ficha quieta, sin girar: se copia píxel a píxel. (x, y) es la esquina de la cara. */
    poner(c, id, libre, x, y, alfa = 1) { c.globalAlpha = alfa; c.drawImage(ficha(id, libre), Math.round(x * d) - margen, Math.round(y * d) - margen); c.globalAlpha = 1; },
    /** Ficha en movimiento. (x, y) es el centro de la cara. */
    mover(c, id, libre, x, y, { escala = 1, giro = 0, ancho: ex = 1, aplaste = 0, alfa = 1 } = {}) {
      const s = ficha(id, libre), cos = Math.cos(giro), sen = Math.sin(giro), a = escala * ex * (1 - aplaste * 0.5), b = escala * (1 + aplaste);
      c.globalAlpha = alfa; c.setTransform(cos * a, sen * a, -sen * b, cos * b, x * d, y * d);
      c.drawImage(s, -w / 2 - margen, -h / 2 - margen); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1;
    },
    /** Sombra de una ficha con el centro de la cara en (x, y). `altura` va de 0, apoyada, a 1. */
    sombrear(c, x, y, altura = 0, { escala = 1, giro = 0, alfa = 1, ancho: ex = 1 } = {}) {
      const nivel = Math.min(DESENFOQUES.length - 1, Math.floor(altura * DESENFOQUES.length)), L = sombra(nivel), cos = Math.cos(giro) * escala, sen = Math.sin(giro) * escala;
      const dx = (1.6 + altura * 13) * d, dy = (2.4 + altura * 22) * d;
      c.globalAlpha = alfa * (0.5 - altura * 0.22); c.setTransform(cos * ex, sen * ex, -sen, cos, x * d + dx, y * d + dy);
      c.drawImage(L, -w / 2 - L.borde, -h / 2 - L.borde); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1;
    },
  };
}
