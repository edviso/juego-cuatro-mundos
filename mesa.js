/* Mesa de reglas (fase 1): junta las reglas, el guardado y una pantalla sencilla. Las reglas deciden; aquí solo se cuenta lo que pasó. */
import { Partida } from './reglas/partida.js';
import { EN_TABLERO } from './reglas/tablero.js';
import { COMBO } from './reglas/puntos.js';
import { apuntarVictoria } from './reglas/progreso.js';
import { definirNivel } from './datos/niveles.js';
import { PARQUES } from './datos/parques.js';
import { ESPECIES, REGION_DE } from './datos/especies.js';
import { TEXTOS } from './datos/textos.js';
import { crearGuardado, exportar, leerRespaldo } from './guardado.js';
import { colocar } from './vista/medidas.js';
import { fichaTocada } from './vista/toque.js';

const SIGLAS = { tortuga: 'TOR', iguana: 'IGU', piquero: 'PIQ', lobo: 'LOB', pinguino: 'PIN', pinzon: 'ZON', condor: 'CÓN', oso: 'OSO', colibri: 'COL', venado: 'VEN', curiquingue: 'CUR', gallito: 'GAL', danta: 'DAN', jaguar: 'JAG', guacamayo: 'GUA', tucan: 'TUC', delfin: 'DEL', rana: 'RAN', ballena: 'BAL', fragata: 'FRA', zayapa: 'ZAY', mono: 'MON' };
const TONO = Object.fromEntries(ESPECIES.map((e, i) => [e.id, (i * 131) % 360]));
const especie = (id) => ESPECIES.find((e) => e.id === id);
const $ = (id) => document.getElementById(id);
const nuevo = (etiqueta, clase, texto = '') => Object.assign(document.createElement(etiqueta), { className: clase, textContent: texto });

const guardado = crearGuardado({ getItem: (k) => localStorage.getItem(k), setItem: (k, v) => localStorage.setItem(k, v) });
let { datos, malas } = guardado.cargar();
let partida, piezas = [], cajas = [], apagarAviso, sinSitio = false;

/* El tiempo de juego se detiene al salir de la app o al abrir el menú. */
const reloj = {
  base: 0, desde: null,
  get t() { return Math.round(this.base + (this.desde === null ? 0 : performance.now() - this.desde)); },
  seguir() { this.desde ??= performance.now(); },
  parar() { this.base = this.t; this.desde = null; },
};

function empezar(nivel, modo) {
  datos.nivel = nivel; datos.modo = modo;
  partida = new Partida(definirNivel(nivel), { modo });
  Object.assign(reloj, { base: 0, desde: null });
  montar(); guardar(); cerrar();
}

function guardar() {
  datos.partida = partida.fase === 'victoria' ? null : { ...partida.guardar(), tiempo: reloj.t, restante: partida.restanteDelCombo(reloj.t) };
  const bien = guardado.guardar(datos);
  if (!bien && !sinSitio) avisar(TEXTOS.guardado.sinSitio, 5000);
  sinSitio = !bien;
}

/* ---- Pantalla ---- */

function montar() {
  piezas.forEach((p) => p.remove());
  piezas = partida.geo.fichas.map((_, i) => { const p = nuevo('div', 'ficha'); p.dataset.ficha = i; return p; });
  medir(); pintar();
}
function medir() {
  const { clientWidth, clientHeight } = $('tablero');
  cajas = colocar(partida.geo.fichas, clientWidth, clientHeight);
  for (const c of cajas) {
    Object.assign(piezas[c.ficha].style, { left: `${c.x}px`, top: `${c.y}px`, width: `${c.ancho - 1}px`, height: `${c.alto - 1}px`, fontSize: `${Math.max(12, c.ancho * 0.33)}px` });
    $('tablero').append(piezas[c.ficha]);                  // el orden de dibujo es el orden en la página
  }
}
function vestir(pieza, ficha) {
  const { id, region } = partida.especieDe(ficha);
  pieza.textContent = SIGLAS[id];
  pieza.style.setProperty('--tono', TONO[id]);
  pieza.style.setProperty('--region', `var(--${region})`);
  return pieza;
}
function pintar(juntas = null) {
  const libres = new Set(partida.libres()), zen = partida.modo === 'zen', { nivel, parque } = partida.definicion;
  piezas.forEach((p, i) => { p.hidden = partida.lugar[i] !== EN_TABLERO; if (!p.hidden) { vestir(p, i).className = libres.has(i) ? 'ficha libre' : 'ficha bloqueada'; } });
  const huecos = Array.from({ length: partida.capacidad }, () => nuevo('div', 'hueco'));
  partida.bandeja.forEach((i, k) => { const f = vestir(nuevo('div', 'ficha libre'), i); f.dataset.espera = i; huecos[k].append(f); });
  if (juntas) { const libre = huecos[partida.bandeja.length]; libre.classList.add('junta'); libre.append(vestir(nuevo('div', 'ficha libre'), juntas)); }
  $('bandeja').replaceChildren(...huecos);
  $('bandeja').style.fontSize = partida.capacidad > 5 ? '.78rem' : '1rem';
  $('bandeja').classList.toggle('apurada', !zen && partida.bandeja.length === partida.capacidad - 1);
  $('parque').textContent = PARQUES[parque].nombre;
  $('cual').textContent = `Nivel ${nivel} · ${TEXTOS.modos[partida.modo]}`;
  $('cuenta').hidden = zen;
  $('puntos').textContent = partida.puntos.toLocaleString('es');
  for (const b of document.querySelectorAll('[data-ayuda]')) {
    const quedan = partida.quedan(b.dataset.ayuda);
    b.disabled = !partida.puede(b.dataset.ayuda);
    b.lastElementChild.textContent = quedan === Infinity ? 'sin límite' : `quedan ${quedan}`;
  }
  latir();
}
const minutos = (ms) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;
function latir() {
  $('reloj').textContent = minutos(reloj.t);
  const queda = partida.modo === 'zen' ? (partida.combo ? 1 : 0) : Math.min(1, partida.restanteDelCombo(reloj.t) / COMBO.ventana);
  $('combo').style.setProperty('--queda', queda);
  $('combo-numero').textContent = queda > 0 ? `×${partida.combo}` : '';
  return queda;
}
/* Mientras corre el anillo del combo se actualiza en cada cuadro; el resto del tiempo basta con cuatro veces por segundo. */
(function bucle() { if (partida && latir() > 0 && partida.modo !== 'zen' && reloj.desde !== null) requestAnimationFrame(bucle); else setTimeout(bucle, 250); })();

function avisar(texto, ms = 2200) {
  clearTimeout(apagarAviso);
  $('aviso').textContent = texto; $('aviso').classList.add('visible');
  apagarAviso = setTimeout(() => $('aviso').classList.remove('visible'), ms);
}
function marcar(fichas, clase, ms = 900) {
  for (const i of fichas) { const { classList } = piezas[i]; classList.remove(clase); void piezas[i].offsetWidth; classList.add(clase); setTimeout(() => classList.remove(clase), ms); }
}

/* ---- Lo que cuentan las reglas ---- */

const CONTAR = {
  movida: (e) => avisar(especie(partida.especieDe(e.ficha).id).nombre, 1200),
  pareja: (e) => avisar(partida.modo === 'zen' ? '¡Pareja!' : `¡Pareja! +${e.puntos}${e.mismaRegion ? ' (misma región)' : ''}`, 1500),
  capa: (e) => avisar(e.puntos ? `Capa ${e.capa} despejada: +${e.puntos}` : `Capa ${e.capa} despejada`),
  bloqueada: (e) => { avisar(TEXTOS[e.motivo]); if (e.motivo === 'tapada') marcar(e.tapan, 'tapa'); else marcar([e.ficha], 'candados'); },
  'bandeja-llena': () => avisar(TEXTOS.bandejaLlena),
  'bandeja-crece': () => avisar(TEXTOS.bandejaCrece),
  mezclada: (e) => avisar(e.brisa ? TEXTOS.brisa : TEXTOS.mezclada, 3000),
  deshecho: () => avisar(TEXTOS.deshecho),
  zen: () => avisar(TEXTOS.zen, 3500),
  'sin-salida': () => avisar(partida.modo === 'zen' ? TEXTOS.sinSalidaZen : TEXTOS.sinSalida, 5000),
  pista: (e) => { avisar(`${TEXTOS.pista[e.clase]}${e.ms === undefined ? '' : ` · calculada en ${e.ms} ms`}`, 5000); marcar(e.fichas, 'pista', 60000); },
  victoria: () => ganar(),
  derrota: () => mostrarDerrota(),
};
function contar(eventos) {
  if (!eventos.length) return;
  const pareja = eventos.find((e) => e.tipo === 'pareja'), cambia = eventos.some((e) => !['bloqueada', 'bandeja-llena'].includes(e.tipo));
  if (cambia) { pintar(pareja && partida.fase !== 'victoria' ? pareja.fichas[0] : null); guardar(); }
  for (const e of eventos) CONTAR[e.tipo]?.(e);
}

$('tablero').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  const { left, top } = $('tablero').getBoundingClientRect(), libres = new Set(partida.libres());
  const ficha = fichaTocada(cajas.filter((c) => partida.lugar[c.ficha] === EN_TABLERO), (i) => libres.has(i), e.clientX - left, e.clientY - top);
  if (ficha !== null) contar(partida.tocar(ficha, reloj.t));
});
const ayudar = (ayuda) => { const t = performance.now(), eventos = partida[ayuda](reloj.t), ms = Math.round(performance.now() - t); contar(eventos.map((e) => (e.tipo === 'pista' ? { ...e, ms } : e))); };
for (const b of document.querySelectorAll('[data-ayuda]')) b.addEventListener('pointerdown', () => { if (!b.disabled) ayudar(b.dataset.ayuda); });

/* ---- Hojas: pausa, derrota y victoria ---- */

/* La hoja aparece mientras se está tocando deprisa: durante medio segundo no acepta toques, para no pulsar «Reiniciar» sin querer. */
let abierta = 0;
const boton = (texto, accion, clase = '') => { const b = nuevo('button', clase, texto); b.type = 'button'; b.addEventListener('click', () => { if (performance.now() - abierta > 500) accion(); }); return b; };
const fila = (...botones) => { const f = nuevo('div', 'fila'); f.append(...botones); return f; };
function abrir(...contenido) {
  if ($('capa').hidden) abierta = performance.now();
  reloj.parar();
  $('hoja').replaceChildren(...contenido);
  $('capa').hidden = false;
  $('hoja').scrollTop = 0;
}
function cerrar() { $('capa').hidden = true; reloj.seguir(); }

function mostrarDerrota() {
  const { derrota, ayudas } = TEXTOS, salir = (accion) => () => { cerrar(); contar(partida[accion](reloj.t)); }, opciones = [];
  for (const a of ['deshacer', 'mezclar']) if (partida.puede(a)) opciones.push(boton(`${ayudas[a]} (quedan ${partida.quedan(a)})`, salir(a), 'principal'));
  abrir(nuevo('h1', '', derrota.titulo), nuevo('p', '', derrota.texto), fila(...opciones, boton(derrota.reiniciar, () => empezar(partida.definicion.nivel, datos.modo)), boton(derrota.zen, salir('seguirEnZen'))));
}
function ganar() {
  const r = partida.resumen(), { progreso, descubierta } = apuntarVictoria(datos.progreso, r), { victoria } = TEXTOS, e = descubierta && especie(descubierta);
  datos.progreso = progreso; datos.nivel = r.nivel + 1; guardar();
  const hoja = [nuevo('h1', '', victoria.titulo)];
  if (!partida.sinEstrellas) hoja.push(nuevo('div', 'estrellas', '★'.repeat(r.estrellas) + '☆'.repeat(3 - r.estrellas)), nuevo('p', '', `${r.puntos.toLocaleString('es')} puntos en ${minutos(r.tiempo)}, con ${r.ayudas} ${r.ayudas === 1 ? 'ayuda' : 'ayudas'}`));
  hoja.push(nuevo('p', '', e ? `${victoria.descubierta}: ${e.nombre}. ${e.dato}.` : victoria.completo));
  hoja.push(fila(boton(victoria.siguiente, () => empezar(r.nivel + 1, datos.modo), 'principal'), boton(victoria.repetir, () => empezar(r.nivel, datos.modo))));
  abrir(...hoja);
}
function mostrarMenu() {
  const { pausa, modos } = TEXTOS, { nivel } = partida.definicion, { niveles, album } = datos.progreso;
  const elegirModo = (m) => { const b = boton(modos[m], () => empezar(nivel, m)); b.setAttribute('aria-pressed', datos.modo === m); return b; };
  const lista = nuevo('div', 'niveles');
  for (let n = 1; n <= Math.max(16, nivel + 1); n++) {
    const b = boton(`${n}`, () => empezar(n, datos.modo)), v = niveles[n];
    b.append(nuevo('small', '', v ? (v.estrellas ? '★'.repeat(v.estrellas) : 'hecho') : PARQUES[definirNivel(n).parque].nombre));
    b.setAttribute('aria-pressed', n === nivel); lista.append(b);
  }
  const siglas = nuevo('ul', 'siglas');
  for (const e of ESPECIES) { const li = nuevo('li', ''); li.append(nuevo('b', '', SIGLAS[e.id]), `${e.nombre}${album.includes(e.id) ? ' ✓' : ''}`); siglas.append(li); }
  const temas = { auto: 'Tema: el del teléfono', claro: 'Tema: claro', oscuro: 'Tema: oscuro' }, orden = Object.keys(temas);
  const tema = boton(temas[datos.ajustes.tema], () => { datos.ajustes.tema = orden[(orden.indexOf(datos.ajustes.tema) + 1) % 3]; tema.textContent = temas[datos.ajustes.tema]; ponerTema(); guardar(); });
  abrir(
    nuevo('h1', '', pausa.titulo),
    fila(boton(pausa.continuar, () => volver(), 'principal'), boton('Reiniciar este tablero', () => empezar(nivel, datos.modo))),
    nuevo('h2', '', 'Modo (empieza de nuevo)'), fila(elegirModo('clasico'), elegirModo('zen')),
    nuevo('h2', '', 'Nivel'), lista,
    nuevo('h2', '', `Especies (${album.length} de 22 descubiertas)`), siglas,
    nuevo('h2', '', 'Respaldo y pantalla'), fila(boton('Exportar', descargar), boton('Importar', () => $('archivo').click()), tema),
    nuevo('p', 'nota', 'Mesa de reglas de la fase 1: sin dibujos, sonido ni animaciones. En esta mesa todos los niveles están abiertos.'),
  );
}
function volver() { cerrar(); if (partida.fase === 'derrota') mostrarDerrota(); }
function pausar() { if ($('capa').hidden) { reloj.parar(); guardar(); mostrarMenu(); } else guardar(); }
$('menu').addEventListener('click', pausar);
document.addEventListener('visibilitychange', () => { if (document.hidden) pausar(); });

/* ---- Respaldo, tema y arranque ---- */

function descargar() {
  guardar();
  const fecha = new Date().toISOString().slice(0, 10), url = URL.createObjectURL(new Blob([exportar(datos, fecha)], { type: 'application/json' }));
  Object.assign(document.createElement('a'), { href: url, download: `cuatro-mundos-${fecha}.json` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
$('archivo').addEventListener('change', async () => {
  const [archivo] = $('archivo').files; $('archivo').value = '';
  if (!archivo) return;
  const { respaldo } = TEXTOS, leido = leerRespaldo(await archivo.text());
  if (leido.error) return abrir(nuevo('h1', '', respaldo[leido.error]), fila(boton('Entendido', mostrarMenu, 'principal')));
  const { niveles, album } = leido.datos.progreso;
  abrir(nuevo('h1', '', respaldo.confirmar), nuevo('p', '', `Niveles ganados en el respaldo: ${Object.keys(niveles).length}. Especies descubiertas: ${album.length}.`),
    fila(boton('Reemplazar', () => { datos = leido.datos; guardado.guardar(datos); ponerTema(); arrancar(); avisar(respaldo.hecho, 3000); }, 'principal'), boton('Cancelar', mostrarMenu)));
});
function ponerTema() { const { tema } = datos.ajustes; if (tema === 'auto') delete document.documentElement.dataset.tema; else document.documentElement.dataset.tema = tema; }
function arrancar() {
  if (!datos.partida) return empezar(datos.nivel, datos.modo);
  partida = Partida.restaurar(datos.partida, REGION_DE);
  Object.assign(reloj, { base: partida.tiempo, desde: null });
  montar(); mostrarMenu();
}
new ResizeObserver(() => { if (partida) medir(); }).observe($('tablero'));
ponerTema();
arrancar();
if (malas.includes('todo')) avisar(TEXTOS.guardado.danado, 5000); else if (malas.includes('partida')) avisar(TEXTOS.guardado.partida, 5000);
