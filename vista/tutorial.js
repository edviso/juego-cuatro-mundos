/* Enseña a jugar con tres avisos sobre el tablero. No bloquea nada: mira lo que hace quien juega y va detrás. */
import { EN_TABLERO } from '../reglas/tablero.js';
import { TEXTOS } from '../datos/textos.js';

const PROTEGIDO = 450;                                    // el globo puede salir justo bajo el dedo: el toque que lo abrió no debe pulsar su botón

export function crearTutorial({ globo, raiz, escena, terminar }) {
  let partida = null, paso = 0, ficha = null, desde = 0;
  const texto = globo.querySelector('p'), boton = globo.querySelector('button');
  boton.addEventListener('click', () => { if (performance.now() >= desde) acabar(); });
  const cual = (i) => partida.especieDe(i).id;

  function mostrar(clave, senaladas) {
    ficha = senaladas[0] ?? null; desde = performance.now() + PROTEGIDO;
    texto.textContent = TEXTOS.tutorial[clave === 'bloqueadas' && partida.modo === 'zen' ? 'bloqueadasZen' : clave]; boton.textContent = clave === 'bloqueadas' ? TEXTOS.tutorial.entendido : TEXTOS.tutorial.saltar;
    globo.classList.toggle('largo', clave === 'bloqueadas'); globo.hidden = false; escena.senalar(senaladas); medir();
  }
  /** El globo va encima o debajo de la ficha señalada, donde quepa, con la punta hacia ella. */
  function medir() {
    if (globo.hidden) return;
    const { width: W } = raiz.getBoundingClientRect(), r = ficha === null ? null : escena.lugarDe(ficha), w = globo.offsetWidth, h = globo.offsetHeight, tope = raiz.querySelector('#tablero').offsetTop;
    if (!r) { Object.assign(globo.style, { left: `${(W - w) / 2}px`, top: `${tope + 8}px` }); globo.dataset.lado = 'ninguno'; return; }
    const arriba = r.y - h - 16 >= tope - 6, x = Math.max(8, Math.min(W - w - 8, r.x + r.ancho / 2 - w / 2));
    globo.dataset.lado = arriba ? 'arriba' : 'abajo';
    globo.style.left = `${x}px`; globo.style.top = `${arriba ? r.y - h - 16 : r.y + r.alto + 18}px`;
    globo.style.setProperty('--punta', `${Math.max(18, Math.min(w - 18, r.x + r.ancho / 2 - x))}px`);
  }
  function acabar() { if (!paso) return; paso = 0; globo.hidden = true; escena.senalar(null); terminar(); }

  /** Una ficha libre que tenga su pareja también libre. */
  function primera() { const libres = partida.libres(); return libres.find((i) => libres.some((j) => j !== i && cual(j) === cual(i))) ?? libres[0]; }
  function pareja() { const esperan = partida.bandeja.map(cual); return partida.libres().find((i) => esperan.includes(cual(i))); }
  /** La bloqueada que mejor se ve: la que menos fichas tenga encima. */
  function oscura() {
    const libres = new Set(partida.libres()), { fichas, arriba } = partida.geo, hay = (i) => partida.lugar[i] === EN_TABLERO, encima = (i) => arriba[i].filter(hay).length;
    return fichas.map((_, i) => i).filter((i) => hay(i) && !libres.has(i)).sort((i, j) => encima(i) - encima(j))[0];
  }

  return {
    empezar(p) { partida = p; paso = 1; mostrar('toca', [primera()]); },
    mirar(eventos) {
      if (!paso) return;
      if (partida.fase !== 'jugando') return acabar();
      if (eventos.some((e) => e.tipo === 'pareja')) { if (paso < 3) { paso = 3; const o = oscura(); mostrar('bloqueadas', o === undefined ? [] : [o]); } else acabar(); return; }
      if (eventos.some((e) => e.tipo === 'movida')) { if (paso === 3) return acabar(); paso = 2; const b = pareja(); mostrar(b === undefined ? 'busca' : 'pareja', b === undefined ? [] : [b]); }
    },
    medir, parar() { paso = 0; globo.hidden = true; },
    get activo() { return paso > 0; },
  };
}
