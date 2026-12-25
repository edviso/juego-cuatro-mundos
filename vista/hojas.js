/* Las hojas que aparecen sobre el juego: portada, pausa, parques, álbum, ajustes, copia, derrota y victoria.
   Solo construyen lo que se ve; qué hace cada botón lo dice quien las abre. */
import { TEXTOS } from '../datos/textos.js';
import { direccionDe } from './arte.js';
import { minutos } from './marcador.js';

export const nuevo = (etiqueta, clase = '', texto = '') => Object.assign(document.createElement(etiqueta), { className: clase, textContent: texto });
const PROTEGIDA = 500;                                    // una hoja que sale sola no acepta toques durante medio segundo: quien juega deprisa pulsaría sin querer
const ESTRELLA = 'M20 3.2l5 10.9 11.9 1.3-8.9 8 2.5 11.8L20 29.2 9.5 35.2 12 23.4l-8.9-8L15 14.1z';
const ATRAS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5L8 12l6.5 7"/></svg>', CANDADO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.5 11V8a4.5 4.5 0 0 1 9 0v3M5.5 11h13v9h-13z"/></svg>';
const COMPARTIR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3.5M8.3 6.8L12 3.2l3.7 3.6M8 10H5.5v10.8h13V10H16"/></svg>', PUNTOS = '<svg viewBox="0 0 24 24" aria-hidden="true" class="puntos"><path d="M12 5v.01M12 12v.01M12 19v.01"/></svg>';
const RELOJ = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 6.8V12l3.4 2.2"/></svg>';
const lista = (nombres) => (nombres.length < 2 ? nombres.join('') : `${nombres.slice(0, -1).join(', ')} y ${nombres.at(-1)}`);

export function crearHojas({ capa, hoja, sonar }) {
  let desde = 0, relojes = [];

  function boton(texto, accion, clase = '') {
    const b = nuevo('button', clase, texto); b.type = 'button';
    b.addEventListener('click', () => { if (performance.now() < desde) return; sonar('boton'); accion(); });
    return b;
  }
  const escondido = (id, texto, accion) => Object.assign(boton(texto, accion), { id, hidden: true });
  const fila = (...botones) => { const f = nuevo('div', 'fila'); f.append(...botones); return f; };
  function interruptor(texto, valor, cambiar) {
    const b = nuevo('button', 'interruptor'); b.type = 'button'; b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', valor);
    b.append(nuevo('span', '', texto), nuevo('i'));
    b.addEventListener('click', () => { valor = !valor; b.setAttribute('aria-checked', valor); cambiar(valor); sonar('boton'); });
    return b;
  }
  /** Varias opciones y una elegida. */
  function opciones(titulo, lista, elegida, elegir) {
    const g = nuevo('div', 'opciones'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', titulo);
    for (const [valor, texto] of lista) {
      const b = boton(texto, () => { g.querySelectorAll('button').forEach((o) => o.setAttribute('aria-pressed', o === b)); elegir(valor); });
      b.setAttribute('aria-pressed', valor === elegida); g.append(b);
    }
    return g;
  }
  /** El título de una hoja a la que se llega desde otra, con la flecha para volver, siempre a la vista. */
  function cabeza(titulo, volver) {
    const c = nuevo('div', 'cabeza'), b = boton('', volver, 'atras'); b.innerHTML = ATRAS; b.setAttribute('aria-label', TEXTOS.volver); c.append(b, nuevo('h1', '', titulo));
    return c;
  }

  /** `luego` es lo que pasa con la hoja ya abierta: una lista de [milisegundos, qué hacer]. `baja` conserva lo desplazado al rehacer la misma hoja. */
  function abrir(clase, contenido, { sola = false, luego = [], baja = 0 } = {}) {
    relojes.forEach(clearTimeout); relojes = luego.map(([ms, hacer]) => setTimeout(hacer, ms));
    desde = sola ? performance.now() + PROTEGIDA : 0;
    hoja.className = `hoja ${clase}${contenido[0].classList.contains('cabeza') ? ' con-cabeza' : ''}`; hoja.replaceChildren(...contenido); hoja.scrollTop = baja;
    capa.hidden = false; capa.dataset.hoja = clase;
  }
  function cerrar() { relojes.forEach(clearTimeout); relojes = []; capa.hidden = true; delete capa.dataset.hoja; }

  return {
    get abierta() { return !capa.hidden; },
    get cual() { return capa.dataset.hoja; },
    /** El botón que devuelve a donde se estaba, si esta hoja lo tiene. */
    get salida() { return hoja.querySelector('.atras, .no'); },
    cerrar,

    /** El botón de instalar nace escondido: quien abre la hoja lo enseña si hace falta. `traer` solo se da en una aplicación recién puesta y vacía. */
    portada({ abanico, texto, nota, listo, jugar, parques, album, ajustes, instalar, traer }) {
      const { portada } = TEXTOS, b = boton(listo ? texto : portada.cargando, jugar, 'principal grande'); b.disabled = !listo;
      abrir('portada', [...(abanico ? [abanico] : []), nuevo('h1', '', portada.titulo), nuevo('p', 'lema', portada.lema), b, ...(listo ? [fila(boton(TEXTOS.parques.corto, parques), boton(TEXTOS.album.titulo, album), boton(TEXTOS.ajustes.titulo, ajustes)), traer ? boton(TEXTOS.aplicacion.traer, traer) : escondido('instalar', TEXTOS.aplicacion.instalar, instalar)] : []), nuevo('p', 'nota', nota)]);
      return b;
    },
    /** Mientras llegan los dibujos de un nivel. El avance se ve en la variable --carga. */
    cargando() { capa.style.setProperty('--carga', 0); abrir('cargando', [nuevo('p', '', TEXTOS.cargando), nuevo('div', 'avance')]); },

    pausa({ donde, continuar, reiniciar, parques, album, ajustes, sola }) {
      const { pausa } = TEXTOS;
      abrir('pausa', [nuevo('h1', '', pausa.titulo), nuevo('p', 'nota', donde), boton(pausa.continuar, continuar, 'principal grande'), fila(boton(TEXTOS.parques.corto, parques), boton(TEXTOS.album.titulo, album), boton(TEXTOS.ajustes.titulo, ajustes), boton(pausa.reiniciar, reiniciar))], { sola });
    },

    /** `niveles`: [{ nivel, parque, nombre, estado: 'cerrado' | 'abierto' | 'ganado', estrellas, tiempo, enJuego }]. `tiempo`, el mejor, en milisegundos; falta si no se sabe. */
    parques({ volver, modo, elegirModo, niveles, ir }) {
      const { parques: p, modos } = TEXTOS, mapa = nuevo('div', 'mapa'), que = nuevo('p', 'nota', modos.que[modo]);
      for (const { nivel, parque, nombre, estado, estrellas, tiempo, enJuego } of niveles) {
        const b = boton('', () => ir(nivel), 'nivel'), foto = nuevo('img'), pie = nuevo('span', 'pie'), marca = nuevo('small', 'marcas');
        foto.alt = ''; foto.loading = 'lazy'; foto.decoding = 'async'; foto.src = direccionDe(`paisajes/${parque}-mini.webp`);
        if (estado === 'cerrado') { marca.textContent = `Gana el nivel ${nivel - 1}`; b.disabled = true; const c = nuevo('span', 'candado'); c.innerHTML = CANDADO; b.append(c); }
        else if (enJuego) marca.textContent = p.enJuego;
        else if (estado === 'abierto') marca.textContent = p.porJugar;
        else if (estrellas) { marca.append('★'.repeat(estrellas), nuevo('i', '', '★'.repeat(3 - estrellas))); marca.classList.add('estrellitas'); }
        else marca.textContent = p.enZen;
        pie.append(nuevo('b', '', nombre), marca);
        if (tiempo && !enJuego) { const t = nuevo('small', 'tiempo'); t.innerHTML = RELOJ; t.append(minutos(tiempo)); pie.append(t); }
        b.prepend(foto); b.append(nuevo('span', 'numero', nivel), pie); b.dataset.estado = estado;
        b.setAttribute('aria-label', `Nivel ${nivel}, ${nombre}: ${estado === 'ganado' && estrellas && !enJuego ? `${estrellas} de 3 estrellas${tiempo ? ` en ${minutos(tiempo)}` : ''}` : estado === 'cerrado' ? `${p.cerrado}. ${marca.textContent}` : marca.textContent}`); mapa.append(b);
      }
      abrir('parques', [cabeza(p.titulo, volver), opciones(modos.elegir, [['clasico', modos.clasico], ['zen', modos.zen]], modo, (m) => { que.textContent = modos.que[m]; elegirModo(m); }), que, mapa]);
    },

    /** `grupos`: [{ nombre, especies: [{ id, nombre, vista }] }]. `poner(id)` devuelve una promesa con el dibujo de la ficha. */
    album({ volver, van, total, grupos, poner, ver, baja }) {
      const { album: a } = TEXTOS, cosas = [cabeza(`${a.titulo}: ${van} de ${total}`, volver), nuevo('p', 'nota', van === total ? a.todas : a.nota)];
      for (const { nombre, especies } of grupos) {
        const g = nuevo('div', 'laminas');
        for (const { id, nombre: suyo, vista } of especies) {
          const b = boton('', () => ver(id, hoja.scrollTop), 'lamina'), hueco = nuevo('span', 'hueca'); b.append(hueco, nuevo('span', '', vista ? suyo : a.oculta)); b.dataset.especie = id; g.append(b);
          poner(id).then((l) => { if (l) hueco.replaceWith(l); });
        }
        cosas.push(nuevo('h2', '', `${nombre}: ${especies.filter((e) => e.vista).length} de ${especies.length}`), g);
      }
      abrir('album', cosas, { baja });
    },
    especie({ volver, especie: e, vista, carta, region, parques, anterior, siguiente }) {
      const { album: a } = TEXTOS, hueco = nuevo('div', 'grande');
      carta.then((l) => { if (l) hueco.append(l); });
      const donde = parques.includes(region) ? lista(parques) : `${region} · ${lista(parques)}`;
      abrir('especie', [cabeza(vista ? e.nombre : a.oculta, volver), hueco, ...(vista ? [nuevo('em', '', e.cientifico), nuevo('p', 'dato', `${e.dato}.`), nuevo('p', 'nota', donde)] : [nuevo('p', 'dato', `Vive en ${lista(parques)}. Gana un nivel de ${parques.length > 1 ? 'esos parques' : 'ese parque'} para descubrirla.`)]),
        fila(boton(a.anterior, anterior), boton(a.siguiente, siguiente))]);
    },

    /** `sePuede.vibrar` es false en los teléfonos que no dejan, como el iPhone: el interruptor sobraría. */
    ajustes({ volver, ajustes: valor, sePuede, cambiar, ayuda, guardarCopia, recuperarCopia, instalar }) {
      const { ajustes: a, respaldo: r, aplicacion: app } = TEXTOS, estado = Object.assign(nuevo('p', 'nota'), { id: 'sin-conexion' }), enlace = nuevo('a', 'boton', a.sonidos); enlace.href = `sonidos.html${location.search}`;
      abrir('ajustes', [
        cabeza(a.titulo, volver), interruptor(a.efectos, valor.efectos, (v) => cambiar({ efectos: v })), interruptor(a.ambiente, valor.ambiente, (v) => cambiar({ ambiente: v })),
        ...(sePuede.vibrar ? [interruptor(a.vibracion, valor.vibracion, (v) => cambiar({ vibracion: v }))] : []),
        nuevo('h2', '', a.paisaje), opciones(a.paisaje, [['auto', a.auto], ['claro', a.claro], ['oscuro', a.oscuro]], valor.tema, (v) => cambiar({ tema: v })), fila(boton(a.ayuda, ayuda), enlace),
        nuevo('h2', '', r.titulo), nuevo('p', 'nota', r.nota), fila(boton(r.guardar, guardarCopia), boton(r.recuperar, recuperarCopia)),
        nuevo('h2', '', app.titulo), estado, escondido('instalar', app.instalar, instalar),
      ]);
    },
    /** Los pasos para instalar donde el navegador no lo ofrece él mismo. `copiar` devuelve una promesa con si se pudo, o es null si no hay progreso que llevar. */
    instalar({ volver, telefono, copiar }) {
      const { aplicacion: a } = TEXTOS, pasos = nuevo('ol', 'pasos'), dice = nuevo('p', 'dice'); dice.setAttribute('role', 'status');
      const paso = (texto, dibujo, ...mas) => { const li = nuevo('li'), p = nuevo('p', '', texto); li.append(p); if (dibujo) { const d = nuevo('span', 'dibujo'); d.innerHTML = dibujo; li.append(d); } li.append(...mas); pasos.append(li); };
      if (telefono === 'iphone') {
        if (copiar) paso(a.iphone.copia, null, boton(a.copiar, () => copiar().then((bien) => { if (bien) dice.textContent = a.copiado; }), 'principal'), dice);
        paso(a.iphone.comparte, COMPARTIR); paso(copiar ? a.iphone.trae : a.iphone.abre);
      } else { paso(a.android.menu, PUNTOS); paso(a.android.elige); paso(a.android.abre); }
      abrir('instalar', [cabeza(a.instalar, volver), nuevo('p', 'nota', a.para), pasos]);
    },
    /** `archivo()` y `copiar()` devuelven una promesa con lo que hay que decir, o null si no pasó nada. */
    guardarCopia({ volver, archivo, copiar, texto }) {
      const { respaldo: r } = TEXTOS, dice = nuevo('p', 'dice'); dice.setAttribute('role', 'status');
      const area = nuevo('textarea'); area.readOnly = true; area.value = texto; area.hidden = true; area.setAttribute('aria-label', r.titulo);
      const decir = (que) => { if (!que) return; dice.textContent = r[que]; if (que === 'aMano') { area.hidden = false; area.focus(); area.select(); } };
      abrir('copia', [cabeza(r.guardar, volver), nuevo('p', '', r.guardarNota), boton(r.archivo, () => archivo().then(decir), 'principal'), boton(r.texto, () => copiar().then(decir)), dice, area]);
    },
    /** `pegar` devuelve una promesa con lo copiado, o null si el teléfono no deja leerlo. Si el navegador no sabe hacerlo, no se da. */
    recuperarCopia({ volver, pegar, elegir, usar }) {
      const { respaldo: r } = TEXTOS, dice = nuevo('p', 'dice'), area = nuevo('textarea'); dice.setAttribute('role', 'alert'); area.placeholder = r.pega; area.setAttribute('aria-label', r.pega); area.spellcheck = false;
      const probar = (texto) => { if (!dice.isConnected) return; const error = usar(texto); if (error) dice.textContent = r[error]; };      // pudo llegar tarde, con la hoja ya cerrada
      const alPegar = () => pegar().then((texto) => { if (texto !== null) probar(texto); else { dice.textContent = r.sinPegar; area.focus(); } });
      abrir('copia', [cabeza(r.recuperar, volver), nuevo('p', '', r.recuperarNota), ...(pegar ? [boton(r.pegar, alPegar, 'principal')] : []), boton(r.elegir, () => elegir(probar), pegar ? '' : 'principal'), dice, area, boton(r.usar, () => probar(area.value))]);
    },
    confirmar({ titulo, texto, si, no }) { abrir('confirmar', [nuevo('h1', '', titulo), nuevo('p', '', texto), fila(boton(si.texto, si.accion, 'principal'), boton(no.texto, no.accion, 'no'))]); },

    derrota({ ayudas, usar, reiniciar, zen }) {
      const { derrota, ayudas: nombres } = TEXTOS;
      abrir('derrota', [
        nuevo('h1', '', derrota.titulo), nuevo('p', '', derrota.texto),
        fila(...ayudas.map(({ ayuda, quedan }) => boton(`${nombres[ayuda]} (${quedan === 1 ? 'queda 1' : `quedan ${quedan}`})`, () => usar(ayuda), 'principal')), boton(derrota.reiniciar, reiniciar), boton(derrota.zen, zen)),
      ], { sola: true });
    },

    /** Estrellas de una en una, los puntos y la especie descubierta. */
    victoria({ resumen: r, sinEstrellas, especie, carta, notas, medida, siguiente, repetir }) {
      const { victoria } = TEXTOS, cosas = [nuevo('h1', '', victoria.titulo)], luego = [];
      if (sinEstrellas) cosas.push(nuevo('p', '', victoria.zen));
      else {
        const e = nuevo('div', 'estrellas'); e.setAttribute('role', 'img'); e.setAttribute('aria-label', `${r.estrellas} de 3 estrellas`);
        for (let i = 1; i <= 3; i++) { const s = nuevo('span'); s.innerHTML = `<svg viewBox="0 0 40 40"><path d="${ESTRELLA}"/></svg>`; e.append(s); if (i <= r.estrellas) luego.push([260 + i * 330, () => { s.className = 'ganada'; sonar('estrella', { cual: i }); }]); }
        cosas.push(e, nuevo('p', 'cifras', `${r.puntos.toLocaleString('es')} puntos · ${minutos(r.tiempo)} · ${r.ayudas === 1 ? '1 ayuda' : `${r.ayudas || 'sin'} ayudas`}`));
      }
      if (especie) {
        const c = nuevo('div', 'descubierta'), t = nuevo('div', 'datos'); carta.className = 'carta';
        t.append(nuevo('small', '', victoria.descubierta), nuevo('h2', '', especie.nombre), nuevo('em', '', especie.cientifico), nuevo('p', '', `${especie.dato}.`)); c.append(carta, t); cosas.push(c);
        luego.push([sinEstrellas ? 500 : 750 + r.estrellas * 330, () => { c.classList.add('visible'); sonar('descubierta'); }]);
      }
      cosas.push(...notas.map((n) => nuevo('p', 'nota', n)));
      if (medida) cosas.push(nuevo('p', 'nota medida', `Fluidez: ${medida.media} cuadros por segundo de media; en el 95\u00a0% de los cuadros, ${medida.casiSiempre} o más.`));
      cosas.push(fila(boton(siguiente.texto, siguiente.accion, 'principal'), boton(victoria.repetir, repetir)));
      abrir('victoria', cosas, { sola: true, luego });
    },
  };
}
