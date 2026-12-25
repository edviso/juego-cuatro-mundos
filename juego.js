/* El juego. Une las reglas, la escena, el sonido y el guardado: las reglas deciden, y aquí se cuenta lo que pasó. */
import { Partida, empezada } from './reglas/partida.js';
import { apuntarVictoria, estaAbierto, porJugar, cuantosNiveles } from './reglas/progreso.js';
import { TIEMPO_POR_FICHA } from './reglas/puntos.js';
import { definirNivel, parqueDelNivel } from './datos/niveles.js';
import { PARQUES } from './datos/parques.js';
import { ESPECIES, REGIONES, REGION_DE } from './datos/especies.js';
import { TEXTOS } from './datos/textos.js';
import { crearAplicacion } from './aplicacion.js';
import { crearGuardado, exportar, leerRespaldo, recibirMudanza } from './guardado.js';
import { crearSonido } from './sonido.js';
import { crearArte } from './vista/arte.js';
import { crearEscena } from './vista/escena.js';
import { crearPaisaje } from './vista/paisaje.js';
import { crearBandeja } from './vista/bandeja.js';
import { crearMarcador, minutos } from './vista/marcador.js';
import { crearAvisos } from './vista/avisos.js';
import { crearTutorial } from './vista/tutorial.js';
import { crearHojas } from './vista/hojas.js';
import { crearMedidor } from './vista/medidor.js';

const $ = (id) => document.getElementById(id), especie = (id) => ESPECIES.find((e) => e.id === id), delParque = (parque) => ESPECIES.filter((e) => e.parques.includes(parque));
const pide = (que) => matchMedia(que), oscuro = pide('(prefers-color-scheme: dark)'), quieto = pide('(prefers-reduced-motion: reduce)'), calma = () => quieto.matches;
const CLAVE = 'cuatro-mundos-juego', almacen = { getItem: (k) => localStorage.getItem(k), setItem: (k, v) => localStorage.setItem(k, v) }, guardado = crearGuardado(almacen, CLAVE);
/* La dirección que el juego tenía antes manda aquí (mudanza/) y trae el progreso detrás de la almohadilla, que no sale del teléfono. */
const traido = new URLSearchParams(location.hash.slice(1)).get('mudanza'), mudado = traido !== null && recibirMudanza(almacen, CLAVE, traido);
if (traido !== null) history.replaceState(history.state, '', location.pathname + location.search);
const { datos, malas } = guardado.cargar();

const sonido = crearSonido(datos.ajustes), sonar = (nombre, opciones) => sonido.tocar(nombre, opciones);
const vibrar = (patron) => { if (datos.ajustes.vibracion) navigator.vibrate?.(patron); };
const hojas = crearHojas({ capa: $('capa'), hoja: $('hoja'), sonar });
const bandeja = crearBandeja({ marco: $('bandeja'), huecos: $('huecos') });
const marcador = crearMarcador({ cuenta: $('cuenta'), puntos: $('puntos'), reloj: $('reloj'), combo: $('combo'), numero: $('combo-numero'), aro: $('aro') });
const avisos = crearAvisos({ franja: $('aviso'), raiz: $('juego') });
const aplicacion = crearAplicacion({ ocupado: () => hojas.cual !== 'portada', cambio: decirAplicacion });
const medidor = new URLSearchParams(location.search).has('medir') ? crearMedidor($('medidor')) : null;
const arte = crearArte(), avance = (parte) => $('capa').style.setProperty('--carga', parte);
let partida = null, escena = null, paisaje = null, tutorial = null, sinSitio = false, cierre = 0, entrada = 0;

/* El tiempo de juego se detiene al salir de la app, al abrir una hoja y durante la ayuda del principio. */
const reloj = {
  base: 0, desde: null,
  get t() { return Math.round(this.base + (this.desde === null ? 0 : performance.now() - this.desde)); },
  seguir() { this.desde ??= performance.now(); },
  parar() { this.base = this.t; this.desde = null; },
};
setInterval(() => { if (reloj.desde !== null) marcador.reloj(reloj.t); }, 500);

/* ---- Empezar, seguir y guardar ---- */

/** Trae lo que el nivel necesita y lo enseña. Devuelve false si, mientras cargaba, se pidió otro. */
async function entrar({ nueva = false } = {}) {
  const mia = ++entrada, { parque, especies, nivel } = partida.definicion, falta = { especies: especies.map((e) => e.id), parque };
  clearTimeout(cierre); tutorial.parar(); reloj.desde = null;
  if (!arte.tiene(falta)) { hojas.cargando(); await arte.traer(falta, avance); if (mia !== entrada) return false; }
  paisaje.poner(parque); sonido.ajustar({ parque }); mostrar({ entrar: nueva });
  const viene = parqueDelNivel(nivel + 1); arte.soltar([parque, viene]);
  if (arte.tiene(falta)) setTimeout(() => { if (mia === entrada) arte.adelantar(viene); }, 4000); else insistir(mia, falta);
  return true;
}
/** Con mala red, el nivel empieza sin alguna ilustración: se sigue pidiendo mientras se juega y, cuando llega, aparece. */
async function insistir(mia, falta) {
  for (const pausa of [1000, 5000, 15000, 30000, 60000]) {
    await new Promise((ok) => setTimeout(ok, pausa)); if (mia !== entrada) return;
    await arte.insistir(falta); if (mia !== entrada) return;
    paisaje.poner(falta.parque); escena.medir();
    if (arte.tiene(falta)) return;
  }
}
async function empezar(nivel) {
  datos.nivel = nivel;
  partida = new Partida(definirNivel(nivel), { modo: datos.modo }); reloj.base = 0; reloj.desde = null; guardar();
  if (!await entrar({ nueva: true })) return;
  if (document.hidden) return pausar({ sola: true });      // salió de la app mientras cargaba
  if (nivel === 1 && !datos.ajustes.tutorialVisto) cierre = setTimeout(() => tutorial.empezar(partida), calma() ? 200 : 1100); else reloj.seguir();
}
/** Vuelve a la partida guardada. */
async function retomar() {
  partida = Partida.restaurar(datos.partida, REGION_DE); reloj.base = partida.tiempo; reloj.desde = null;
  if (await entrar()) continuar();
}
/** Empieza un nivel, pero si hay otra partida a medias pregunta antes: se perdería. Si es la de ese mismo nivel, la continúa. */
function escoger(nivel, volver) {
  const a = datos.partida;
  if (!empezada(a)) return empezar(nivel);
  if (a.nivel === nivel) return partida ? continuar() : retomar();
  preguntar(nivel, () => empezar(nivel), volver);
}
function preguntar(nivel, si, no) {
  const { nivel: suyo, parque } = datos.partida;
  hojas.confirmar({ titulo: TEXTOS.dejar.titulo, texto: `El nivel ${suyo} (${PARQUES[parque].nombre}) está a medias y se perderá.`, si: { texto: `Empezar el nivel ${nivel}`, accion: si }, no: { texto: TEXTOS.dejar.volver, accion: no } });
}
function mostrar({ entrar = false } = {}) {
  hojas.cerrar(); avisos.callar(); medidor?.vaciar();
  $('juego').classList.remove('escondido');
  pintar({ deGolpe: true }); escena.poner(partida, { entrar }); marcador.reloj(reloj.t); vivir();
}
/** Escribe en el teléfono. Avisa una sola vez si no deja. */
function escribir() {
  const bien = guardado.guardar(datos);
  if (!bien && !sinSitio) avisos.decir(TEXTOS.guardado.sinSitio, 5000);
  sinSitio = !bien;
}
function guardar() {
  datos.partida = partida.fase === 'victoria' ? null : { ...partida.guardar(), tiempo: reloj.t, restante: partida.restanteDelCombo(reloj.t) };
  escribir();
}
/** Un toque despierta el paisaje, y el sonido si el teléfono lo durmió. */
function vivir() { paisaje?.despertar(); sonido.despertar(); }

function pintar({ deGolpe = false } = {}) {
  const zen = partida.modo === 'zen', { nivel, parque } = partida.definicion;
  bandeja.pintar(partida);
  $('parque').textContent = PARQUES[parque].nombre; $('cual').textContent = `Nivel ${nivel}${zen ? ' · Zen' : ''}`;
  marcador.zen(zen); marcador.puntos(partida.puntos, { deGolpe });
  marcador.combo(partida.combo, partida.restanteDelCombo(reloj.t), { corre: reloj.desde !== null, zen });
  for (const b of document.querySelectorAll('[data-ayuda]')) {
    const { ayuda } = b.dataset, quedan = partida.quedan(ayuda);
    b.disabled = !partida.puede(ayuda); b.lastElementChild.textContent = quedan === Infinity ? '∞' : quedan;
    b.setAttribute('aria-label', `${TEXTOS.ayudas[ayuda]}, ${quedan === Infinity ? 'sin límite' : `quedan ${quedan}`}`);
  }
}

/* ---- Lo que cuentan las reglas ---- */

const CONTAR = {
  movida: ({ ficha, gemela }) => { sonar('toma'); if (gemela === null) { vibrar(8); avisos.decir(especie(partida.especieDe(ficha).id).nombre, 1400); } },
  pareja: (e) => { vibrar(12); avisos.decir(`¡Pareja! ${especie(partida.especieDe(e.fichas[0]).id).nombre}`, 1700); },
  capa: (e) => { if (partida.fase !== 'victoria') avisos.decir(e.puntos ? `Capa ${e.capa} despejada: +${e.puntos}` : `Capa ${e.capa} despejada`); },
  bloqueada: (e) => { sonar('bloqueo'); vibrar([16, 40, 16]); avisos.decir(TEXTOS[e.motivo]); },
  'bandeja-llena': () => { sonar('llena'); vibrar([16, 40, 16]); avisos.decir(TEXTOS.bandejaLlena); },
  'bandeja-crece': () => avisos.decir(TEXTOS.bandejaCrece),
  mezclada: (e) => { sonar('mezclar'); vibrar(30); avisos.decir(e.brisa ? TEXTOS.brisa : TEXTOS.mezclada, 3000); },
  deshecho: () => { sonar('deshacer'); vibrar(12); avisos.decir(TEXTOS.deshecho); },
  pista: (e) => { sonar('pista'); avisos.decir(TEXTOS.pista[e.clase], 5000); },
  'sin-salida': () => { sonar('bloqueo'); avisos.decir(partida.modo === 'zen' ? TEXTOS.sinSalidaZen : TEXTOS.sinSalida, 6000); },
  zen: () => avisos.decir(TEXTOS.zen, 4000),
  derrota: () => { reloj.parar(); cierre = setTimeout(perder, 750); },
  victoria: () => ganar(),
};
function contar(eventos) {
  vivir();
  if (!eventos.length) return;
  pintar();                                               // primero la bandeja: la escena mide sus huecos
  escena.contar(eventos);
  for (const e of eventos) CONTAR[e.tipo]?.(e);
  if (partida.fase !== 'victoria' && eventos.some((e) => !['bloqueada', 'bandeja-llena', 'sin-salida'].includes(e.tipo))) guardar();
  tutorial.mirar(eventos);
}
/** Lo que suena en el instante en que se ve, no cuando se toca. */
const OIR = {
  encaja: ({ tablero }) => { if (!tablero) vibrar(6); sonar('ficha'); },
  cae: ({ capa }) => sonar('cae', { capa }),
  pareja: ({ combo, puntos, x, y }) => { sonar('pareja', { combo }); vibrar(18 + 4 * combo); if (puntos) avisos.flotar(`+${puntos}`, x, y, combo >= 3 ? 'grande' : ''); },
  fiesta: () => { sonar('victoria'); vibrar([30, 60, 30, 60, 90]); clearTimeout(cierre); cierre = setTimeout(celebrar, calma() ? 500 : 1500); },
};

$('tablero').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (!partida || hojas.abierta) return;
  const { left, top } = $('juego').getBoundingClientRect(), ficha = escena.tocada(e.clientX - left, e.clientY - top);
  if (ficha === null) vivir(); else contar(partida.tocar(ficha, reloj.t));
});
for (const b of document.querySelectorAll('[data-ayuda]')) b.addEventListener('pointerdown', () => { if (!b.disabled && !hojas.abierta) contar(partida[b.dataset.ayuda](reloj.t)); });
/* El navegador solo deja sonar después de un toque completo: por eso se despierta al levantar el dedo. */
for (const cuando of ['pointerup', 'click', 'keydown']) addEventListener(cuando, () => sonido.activar(), { capture: true, passive: true });

/* ---- Derrota y victoria ---- */

function perder() {
  if (partida.fase !== 'derrota' || (hojas.abierta && hojas.cual !== 'pausa')) return;
  sonar('derrota'); vibrar(120); reloj.parar();
  const salir = (accion) => { hojas.cerrar(); if (!tutorial.activo) reloj.seguir(); contar(partida[accion](reloj.t)); };
  hojas.derrota({
    ayudas: ['deshacer', 'mezclar'].filter((a) => partida.puede(a)).map((ayuda) => ({ ayuda, quedan: partida.quedan(ayuda) })),
    usar: salir, reiniciar: () => empezar(partida.definicion.nivel), zen: () => salir('seguirEnZen'),
  });
}
let premio = null;
/** La victoria se guarda en el momento, aunque la fiesta tarde un poco en verse. */
function ganar() {
  reloj.parar(); avisos.callar(); marcador.reloj(reloj.t);
  const resumen = partida.resumen(), { progreso, descubierta } = apuntarVictoria(datos.progreso, resumen);
  premio = { resumen, descubierta: descubierta && especie(descubierta), doce: resumen.nivel === 12 && !datos.progreso.niveles[12] };
  datos.progreso = progreso; datos.nivel = resumen.nivel + 1; guardar();
}
function celebrar() {
  if (!premio || partida.fase !== 'victoria') return;
  const { resumen, descubierta, doce } = premio, { nivel, parque } = resumen, { nombre } = PARQUES[parque], suyas = delParque(parque), van = suyas.filter((e) => datos.progreso.album.includes(e.id)).length;
  const cuantas = van === suyas.length ? `Ya conoces las ${van} especies de ${nombre}.` : `Llevas ${van} de las ${suyas.length} especies de ${nombre}. Cada victoria descubre otra.`;
  const meta = partida.sinEstrellas || resumen.estrellas === 3 ? [] : [`Para las tres estrellas: menos de ${minutos(partida.geo.n * TIEMPO_POR_FICHA)} y una ayuda como máximo.`];
  hojas.victoria({
    resumen, sinEstrellas: partida.sinEstrellas, especie: descubierta, carta: descubierta && carta(descubierta.id, 116), notas: [...meta, cuantas, ...(doce ? [TEXTOS.victoria.doce] : [])], medida: medidor?.resumen(),
    siguiente: { texto: `Nivel ${nivel + 1}: ${PARQUES[parqueDelNivel(nivel + 1)].nombre}`, accion: () => empezar(nivel + 1) }, repetir: () => empezar(nivel),
  });
}
/** Una ficha suelta y grande. Con `silueta`, la sombra de una especie que aún no se ha descubierto. */
function carta(id, ancho, silueta = false) {
  const l = escena.dibujoDe(id, ancho, silueta), d = Math.min(3, devicePixelRatio || 1);
  l.style.width = `${l.width / d}px`; l.setAttribute('role', 'img'); l.setAttribute('aria-label', silueta ? TEXTOS.album.oculta : especie(id).nombre);
  return l;
}

/* ---- Pausa, parques, álbum, ajustes y copia. Cada hoja recibe a dónde se vuelve: la portada o la pausa. ---- */

function pausar({ sola = false } = {}) {
  if (!partida || hojas.abierta) return;
  reloj.parar(); if (partida.fase !== 'victoria') guardar();
  marcador.combo(partida.combo, partida.restanteDelCombo(reloj.t), { corre: false, zen: partida.modo === 'zen' });
  verPausa(sola);
}
function verPausa(sola = false) {
  const { nivel, parque } = partida.definicion, volver = () => verPausa();
  hojas.pausa({
    sola, donde: `Nivel ${nivel} · ${PARQUES[parque].nombre} · ${TEXTOS.modos[partida.modo]}`, continuar, reiniciar: () => empezar(nivel),
    parques: () => verParques(volver), album: () => verAlbum(volver), ajustes: () => verAjustes(volver),
  });
}
function continuar() {
  hojas.cerrar(); vivir();
  if (partida.fase === 'derrota') return perder();
  if (partida.fase === 'victoria') return celebrar();
  if (!tutorial.activo) reloj.seguir();
  marcador.combo(partida.combo, partida.restanteDelCombo(reloj.t), { corre: reloj.desde !== null, zen: partida.modo === 'zen' });
}
function verParques(volver) {
  const { progreso } = datos, enJuego = empezada(datos.partida) ? datos.partida.nivel : null;
  hojas.parques({
    volver, modo: datos.modo, elegirModo: (modo) => { datos.modo = modo; escribir(); }, ir: (nivel) => escoger(nivel, () => verParques(volver)),
    niveles: Array.from({ length: cuantosNiveles(progreso) }, (_, i) => {
      const nivel = i + 1, parque = parqueDelNivel(nivel), marca = progreso.niveles[nivel];
      return { nivel, parque, nombre: PARQUES[parque].nombre, estado: marca ? 'ganado' : estaAbierto(progreso, nivel) ? 'abierto' : 'cerrado', estrellas: marca?.estrellas ?? 0, tiempo: marca?.tiempo, enJuego: nivel === enJuego };
    }),
  });
}
const laminas = new Map();                                // las fichas pequeñas del álbum se tallan una sola vez
function verAlbum(volver, baja = 0) {
  const { album } = datos.progreso; let turno = Promise.resolve();
  hojas.album({
    volver, baja, van: album.length, total: ESPECIES.length, ver: (id, donde) => verEspecie(id, () => verAlbum(volver, donde)),
    grupos: Object.entries(REGIONES).map(([region, { nombre }]) => ({ nombre, especies: ESPECIES.filter((e) => e.region === region).map((e) => ({ id: e.id, nombre: e.nombre, vista: album.includes(e.id) })) })),
    /** De una en una y dejando respirar a la pantalla, para que la hoja se abra al momento. */
    poner: (id) => (turno = turno.then(async () => {
      const vista = album.includes(id), clave = `${id}${vista}`;
      if (!laminas.has(clave)) { await arte.traer({ especies: [id] }); await new Promise((ok) => setTimeout(ok)); const l = carta(id, 88, !vista); if (!arte.animales[id]) return l; laminas.set(clave, l); }
      return laminas.get(clave);
    })),
  });
}
function verEspecie(id, volver) {
  const i = ESPECIES.findIndex((e) => e.id === id), e = ESPECIES[i], vista = datos.progreso.album.includes(id), otra = (paso) => () => verEspecie(ESPECIES[(i + paso + ESPECIES.length) % ESPECIES.length].id, volver);
  hojas.especie({
    volver, especie: e, vista, region: REGIONES[e.region].nombre, parques: e.parques.map((p) => PARQUES[p].nombre), anterior: otra(-1), siguiente: otra(1),
    carta: arte.traer({ especies: [id] }).then(() => carta(id, 208, !vista)),
  });
}
function verAjustes(volver) {
  const aqui = () => verAjustes(volver);
  hojas.ajustes({
    volver, ajustes: datos.ajustes, sePuede: { vibrar: 'vibrate' in navigator }, cambiar, guardarCopia: () => guardarCopia(aqui), recuperarCopia: () => recuperarCopia(aqui), instalar: () => instalar(aqui),
    ayuda: () => { const ver = () => { datos.ajustes.tutorialVisto = false; empezar(1); }; if (empezada(datos.partida)) preguntar(1, ver, aqui); else ver(); },
  });
  decirAplicacion();
}
function cambiar(ajustes) {
  Object.assign(datos.ajustes, ajustes); ponerTema(); sonido.ajustar({ efectos: datos.ajustes.efectos, ambiente: datos.ajustes.ambiente });
  if (ajustes.vibracion) vibrar(30);
  escribir();
}

const hoy = () => new Date().toLocaleDateString('sv');
async function copiar() { try { await navigator.clipboard.writeText(exportar(datos, hoy())); return true; } catch { return false; } }
function guardarCopia(volver) {
  const dia = hoy(), texto = exportar(datos, dia), nombre = `cuatro-mundos-${dia}.json`, archivo = new File([texto], nombre, { type: 'application/json' });
  hojas.guardarCopia({
    volver, texto,
    async archivo() {
      if (navigator.canShare?.({ files: [archivo] })) try { await navigator.share({ files: [archivo], title: nombre }); return 'guardada'; } catch (x) { if (x.name === 'AbortError') return null; }      // cerró la ventana de compartir: no pasó nada
      const url = URL.createObjectURL(archivo); Object.assign(document.createElement('a'), { href: url, download: nombre }).click(); setTimeout(() => URL.revokeObjectURL(url), 20000);
      return 'descargada';
    },
    copiar: () => copiar().then((bien) => (bien ? 'copiado' : 'aMano')),
  });
}
function recuperarCopia(volver) {
  const entra = $('archivo'), aqui = () => recuperarCopia(volver);
  hojas.recuperarCopia({
    volver, pegar: navigator.clipboard?.readText && (() => navigator.clipboard.readText().catch(() => null)),
    elegir: (usar) => { entra.value = ''; entra.onchange = async () => { const [f] = entra.files; if (f) usar(await f.text().catch(() => '')); }; entra.click(); },
    /** Devuelve qué está mal, o pide confirmación y no devuelve nada. */
    usar(texto) {
      const { error, datos: nuevos } = leerRespaldo(texto.trim()); if (error) return error;
      const poner = () => { Object.assign(datos, nuevos); cambiar({}); salir(TEXTOS.respaldo.hecho); };
      if (vacio()) { poner(); return null; }              // no hay nada que perder
      const { niveles, album } = nuevos.progreso, ganados = Object.keys(niveles).length, estrellas = Object.values(niveles).reduce((s, n) => s + n.estrellas, 0), { respaldo: r } = TEXTOS;
      hojas.confirmar({
        titulo: r.confirmar, texto: `La copia tiene ${ganados === 1 ? '1 nivel ganado' : `${ganados} niveles ganados`}, ${estrellas === 1 ? '1 estrella' : `${estrellas} estrellas`} y ${album.length === 1 ? '1 especie' : `${album.length} especies`}. Lo que hay ahora en este teléfono se borrará.`,
        si: { texto: r.si, accion: poner }, no: { texto: r.no, accion: aqui },
      });
    },
  });
}

/* ---- La aplicación ---- */

/** Si aún no se ha jugado nada en este teléfono. */
const vacio = () => !Object.keys(datos.progreso.niveles).length && !empezada(datos.partida);
/** Enseña si ya se puede jugar sin conexión y si falta instalar el juego. Las dos cosas pueden cambiar con la hoja delante. */
function decirAplicacion() {
  const boton = $('instalar'), estado = $('sin-conexion');
  if (boton) boton.hidden = !aplicacion.seInstala;
  if (estado) estado.textContent = `${TEXTOS.aplicacion[aplicacion.sinConexion]}${aplicacion.version ? ` Versión ${aplicacion.version}.` : ''}`;
}
async function instalar(volver) {
  if (await aplicacion.instalar()) return;
  hojas.instalar({ volver, telefono: aplicacion.telefono, copiar: vacio() ? null : async () => { const bien = await copiar(); if (!bien) guardarCopia(() => instalar(volver)); return bien; } });
}

/* ---- El botón Atrás del teléfono ---- */

/** Deja la partida como está guardada y vuelve a la portada. */
function salir(nota) { entrada++; clearTimeout(cierre); tutorial.parar(); reloj.parar(); partida = null; $('juego').classList.add('escondido'); portada(nota); }
/* Atrás sube un paso: de una hoja a la anterior, del tablero a la pausa y de la pausa a la portada. Solo desde la portada sale del juego.
   Para eso se apuntan páginas de más en el historial. Tiene que ser al tocar: el navegador se salta las que se ponen solas. */
const PASOS = 5;                                          // los que puede haber entre la hoja más honda y la portada
let pasos = history.state?.pasos ?? 0;
addEventListener('click', () => { if (hojas.cual !== 'portada') while (pasos < PASOS) history.pushState({ pasos: ++pasos }, ''); });
addEventListener('popstate', ({ state }) => {
  const antes = pasos; pasos = state?.pasos ?? 0;
  if (pasos > antes) return;                              // fue hacia delante
  if (hojas.cual === 'portada') { if (pasos) history.go(-pasos); else history.back(); }
  else if (!hojas.abierta) pausar();
  else if (hojas.salida) hojas.salida.click();
  else salir();
});

$('menu').addEventListener('click', () => { sonar('boton'); pausar(); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (partida && !hojas.abierta && partida.fase === 'jugando') pausar({ sola: true }); sonido.dormir(); paisaje?.dormir(); } else { sonido.despertar(); paisaje?.despertar(); }
});

/* ---- Arranque ---- */

function ponerTema() {
  const { tema } = datos.ajustes, noche = tema === 'oscuro' || (tema === 'auto' && oscuro.matches);
  if (tema === 'auto') delete document.documentElement.dataset.tema; else document.documentElement.dataset.tema = tema;
  paisaje?.luz(noche ? 'noche' : 'dia');
  for (const m of document.querySelectorAll('meta[name="theme-color"]')) m.content = noche ? '#24130a' : '#4a2a14';        // la barra del teléfono, del color de la madera
}
oscuro.addEventListener('change', ponerTema);

/** Si el juego ya está guardado en el teléfono y sale de ahí. Entonces se pone al día por su cuenta. */
const guiada = () => Boolean(navigator.serviceWorker?.controller);
/** Si el teléfono abrió una copia vieja del juego, se vuelve a cargar una vez y trae la nueva. */
async function ponerseAlDia() {
  const mia = new URL(import.meta.url).searchParams.get('v');
  if (!mia) return;
  try {
    const r = await fetch('version.txt', { cache: 'no-store' }), ultima = r.ok ? (await r.text()).trim() : mia;
    if (ultima !== mia && sessionStorage.getItem('recargado') !== ultima) { sessionStorage.setItem('recargado', ultima); location.reload(); }
  } catch { /* sin conexión: se juega con lo que hay */ }
}

/** Qué hay detrás del botón grande: la partida a medias o el nivel que toca. */
function loQueToca() {
  const p = datos.partida, sigue = p !== null && (empezada(p) || (datos.ajustes.tutorialVisto && p.modo === datos.modo));
  if (!sigue && datos.progreso.niveles[datos.nivel]) datos.nivel = porJugar(datos.progreso);
  const nivel = sigue ? datos.partida.nivel : datos.nivel, parque = sigue ? datos.partida.parque : parqueDelNivel(nivel);
  return { sigue, nivel, parque, tres: delParque(parque).slice(0, 3).map((e) => e.id) };
}
/** La portada, con tres animales del parque que toca. `nota` dice algo más debajo, si hace falta. */
async function portada(nota = '') {
  const { sigue, nivel, parque, tres } = loQueToca(), mia = ++entrada;
  if (!arte.tiene({ especies: tres, parque })) { hojas.portada({ listo: false, nota: '' }); await arte.traer({ especies: tres, parque }, avance); if (mia !== entrada) return; }
  if (!escena) armar();
  paisaje.poner(parque); ponerTema(); paisaje.despertar(); sonido.ajustar({ parque });
  const abanico = document.createElement('div'), van = datos.progreso.album.length, volver = () => portada(); abanico.className = 'abanico'; abanico.append(...[tres[1], tres[0], tres[2]].map((id) => carta(id, 84)));
  hojas.portada({
    listo: true, abanico, texto: sigue ? TEXTOS.portada.continuar : TEXTOS.portada.jugar, nota: `${PARQUES[parque].nombre} · nivel ${nivel}${van ? ` · ${van} de ${ESPECIES.length} especies` : ''}`,
    jugar: () => (sigue ? retomar() : empezar(nivel)), parques: () => verParques(volver), album: () => verAlbum(volver), ajustes: () => verAjustes(volver),
    instalar: () => instalar(volver), traer: aplicacion.telefono === 'iphone' && aplicacion.puesta && vacio() ? () => recuperarCopia(volver) : null,
  });
  decirAplicacion();
  if (nota) $('hoja').append(Object.assign(document.createElement('p'), { className: 'nota', textContent: nota }));
  const falta = arte.traer({ especies: definirNivel(nivel).especies.map((e) => e.id) });      // mientras se mira la portada, llega lo que falta del nivel
  if (guiada()) aplicacion.revisar(); else falta.then(aplicacion.revisar);      // y solo después el resto, para jugar sin conexión: con mala red, primero lo que hace falta ya
}
function armar() {
  paisaje = crearPaisaje({ raiz: $('paisaje'), arte, calma });
  escena = crearEscena({ raiz: $('juego'), zonas: { tablero: $('tablero'), bandeja: $('huecos') }, lienzos: { tablero: $('quieto'), efectos: $('movil') }, arte, calma, oir: (suceso, d) => OIR[suceso]?.(d), medir: medidor ? (ms) => medidor.cuadro(ms) : null });
  tutorial = crearTutorial({ globo: $('globo'), raiz: $('juego'), escena, terminar() { datos.ajustes.tutorialVisto = true; if (partida.fase === 'jugando') { guardar(); reloj.seguir(); } } });
  new ResizeObserver(() => { paisaje.medir(); if (partida) { escena.medir(); tutorial.medir(); } }).observe($('juego'));
}
function arrancar() {
  if (window.fallo) return;                              // falta la hoja de estilo: la página ya se está cargando otra vez
  try { sessionStorage.removeItem('intentos'); } catch { /* sin permiso para guardar: da igual */ }
  ponerTema(); portada(malas.includes('todo') ? TEXTOS.guardado.danado : malas.includes('partida') ? TEXTOS.guardado.partida : mudado ? TEXTOS.guardado.mudado : '');
}
if (guiada()) aplicacion.revisar(); else ponerseAlDia();
arrancar();
