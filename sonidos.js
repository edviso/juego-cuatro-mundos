/* Mesa de sonidos: cada efecto del juego en un botón, para escucharlos y ajustarlos con calma. */
import { crearSonido } from './sonido.js';
import { crearGuardado } from './guardado.js';
import { nuevo } from './vista/hojas.js';

const GRUPOS = [
  ['Las fichas', [['Tocar una ficha', 'toma'], ['Encaja en su sitio', 'ficha'], ['Cae una capa', 'cae'], ['Ficha bloqueada', 'bloqueo'], ['Bandeja llena', 'llena']]],
  ['Las parejas: el combo sube una nota cada vez', [1, 2, 3, 4, 5].map((combo) => [combo === 1 ? 'Pareja' : `Combo ×${combo}`, 'pareja', { combo }])],
  ['Las ayudas', [['Deshacer', 'deshacer'], ['Mezclar', 'mezclar'], ['Pista', 'pista'], ['Botón', 'boton']]],
  ['El final', [...[1, 2, 3].map((cual) => [`Estrella ${cual}`, 'estrella', { cual }]), ['Especie descubierta', 'descubierta'], ['Victoria', 'victoria'], ['Derrota', 'derrota']]],
];

const FONDOS = [['galapagos', 'Mar de Galápagos'], ['cajas', 'Viento de Cajas'], ['yasuni', 'Selva de Yasuní'], ['machalilla', 'Playa de Machalilla'], ['podocarpus', 'Bosque de Podocarpus'], ['sangay', 'Viento del Sangay']];

const guardado = crearGuardado({ getItem: (k) => localStorage.getItem(k), setItem() {} }, 'cuatro-mundos-juego'), { tema } = guardado.cargar().datos.ajustes;
if (tema !== 'auto') document.documentElement.dataset.tema = tema;

const sonido = crearSonido({ ambiente: false }), raiz = document.getElementById('grupos');
for (const [titulo, botones] of GRUPOS) {
  const fila = nuevo('div', 'fila');
  for (const [texto, efecto, opciones] of botones) {
    const b = nuevo('button', 'boton', texto); b.type = 'button';
    b.addEventListener('click', () => { sonido.activar(); sonido.tocar(efecto, opciones); });
    fila.append(b);
  }
  raiz.append(nuevo('h2', '', titulo), fila);
}
/* El fondo de cada parque: se escucha uno a la vez, y tocar el que suena lo calla. */
let suena = null;
const fila = nuevo('div', 'fila');
for (const [parque, texto] of FONDOS) {
  const b = nuevo('button', 'boton', texto); b.type = 'button'; b.setAttribute('aria-pressed', false);
  b.addEventListener('click', () => { suena = suena === parque ? null : parque; for (const o of fila.children) o.setAttribute('aria-pressed', o === b && suena !== null); sonido.activar(); sonido.ajustar(suena ? { parque, ambiente: true } : { ambiente: false }); });
  fila.append(b);
}
raiz.append(nuevo('h2', '', 'El fondo de cada parque: toca otra vez para callarlo'), fila);
for (const a of document.querySelectorAll('a[href="./"]')) a.href = `./${location.search}`;      // si se vino con el medidor de fluidez, se vuelve con él
document.addEventListener('visibilitychange', () => (document.hidden ? sonido.dormir() : sonido.despertar()));
