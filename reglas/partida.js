/* Una partida completa: qué hay en cada sitio y qué pasa con cada toque.
   No dibuja ni mira el reloj: el tiempo de juego, en milisegundos y sin contar las pausas, se lo pasa quien la usa.
   Cada acción devuelve una lista de eventos para que la pantalla cuente lo que ya ocurrió. */
import { crearGeometria, revisarForma, fichasLibres, motivoDeBloqueo, EN_TABLERO, EN_BANDEJA, EMPAREJADA } from './tablero.js';
import { crearAzar, unirSemillas } from './azar.js';
import { bolsaDeParejas, repartir } from './generador.js';
import { mezclaSegura } from './mezcla.js';
import { siguientePaso } from './resolutor.js';
import { PUNTOS, COMBO, siguienteCombo, contarEstrellas } from './puntos.js';

export const ESPACIOS = 4, ESPACIOS_ZEN = 8;
export const AYUDAS = { deshacer: 3, mezclar: 2, pista: 3 };

/** Si en una partida guardada ya se tocó algo. */
export const empezada = (guardada) => guardada !== null && (guardada.historia.length > 0 || guardada.usadas > 0 || /[12]/.test(guardada.estado[1]));

export class Partida {
  /** definicion: { nivel, parque, fichas: [{x,y,z}], especies: [{id,region}], semilla, abiertas } */
  constructor(definicion, { modo = 'clasico', retomar = null } = {}) {
    this.definicion = definicion;
    this.geo = crearGeometria(definicion.fichas);
    this.pistaVigente = null;
    Object.assign(this, retomar ?? {
      modo,
      sinEstrellas: modo === 'zen',
      tiempo: 0,
      limiteCombo: 0,                                     // momento en que se vacía el anillo del combo
      ayudas: modo === 'zen' ? null : { ...AYUDAS },      // null: sin límite
      usadas: 0,
      historia: [],                                       // una foto del estado por cada toque
      estado: {
        especie: repartoInicial(this.geo, definicion), lugar: new Uint8Array(this.geo.n), bandeja: [], capacidad: ESPACIOS,
        puntos: 0, combo: 0, region: null, mezclas: 0,
      },
    });
    this.fase = this.#faseActual();
  }

  /* El estado nunca se modifica: cada toque crea uno nuevo. Por eso la foto para Deshacer es el estado anterior, tal cual. */
  get especie() { return this.estado.especie; }
  get lugar() { return this.estado.lugar; }
  get bandeja() { return this.estado.bandeja; }
  get capacidad() { return this.estado.capacidad; }
  get puntos() { return this.estado.puntos; }
  get combo() { return this.estado.combo; }

  libres() { return fichasLibres(this.geo, this.lugar); }
  especieDe(ficha) { return this.definicion.especies[this.especie[ficha]]; }
  quedan(ayuda) { return this.ayudas ? this.ayudas[ayuda] : Infinity; }
  /** Milisegundos que le quedan al anillo del combo. */
  restanteDelCombo(t = this.tiempo) { return this.modo === 'zen' || !this.combo ? 0 : Math.max(0, this.limiteCombo - t); }

  puede(ayuda) {
    if (this.fase === 'victoria') return false;
    if (ayuda === 'pista' && this.fase === 'jugando' && this.pistaVigente?.estado === this.estado) return true;
    if (this.quedan(ayuda) <= 0) return false;
    if (ayuda === 'deshacer') return this.historia.length > 0;
    if (ayuda === 'mezclar') return new Set(this.especie.filter((_, i) => this.lugar[i] === EN_TABLERO)).size > 1;
    return this.fase === 'jugando';
  }

  tocar(ficha, t = this.tiempo) {
    this.#avanzar(t);
    if (this.fase !== 'jugando' || this.lugar[ficha] !== EN_TABLERO) return [];
    const bloqueo = motivoDeBloqueo(this.geo, this.lugar, ficha);
    if (bloqueo) return [{ tipo: 'bloqueada', ficha, ...bloqueo }];

    const antes = this.estado, cual = antes.especie[ficha], zen = this.modo === 'zen', eventos = [];
    const hueco = antes.bandeja.findIndex((i) => antes.especie[i] === cual);
    const e = { ...antes, lugar: Uint8Array.from(antes.lugar), bandeja: antes.bandeja.slice() };
    if (hueco < 0 && e.bandeja.length >= e.capacidad) {
      if (!zen || e.capacidad >= ESPACIOS_ZEN) return [{ tipo: 'bandeja-llena', ficha }];
      eventos.push({ tipo: 'bandeja-crece', capacidad: ++e.capacidad });
    }
    this.historia.push({ estado: antes, restante: this.restanteDelCombo() });

    if (hueco < 0) {
      e.lugar[ficha] = EN_BANDEJA;
      e.bandeja.push(ficha);
      eventos.push({ tipo: 'movida', ficha, hueco: e.bandeja.length - 1, gemela: null });
    } else {
      const [gemela] = e.bandeja.splice(hueco, 1), { region } = this.definicion.especies[cual];
      e.lugar[ficha] = e.lugar[gemela] = EMPAREJADA;
      e.combo = zen ? Math.min(COMBO.maximo, e.combo + 1) : siguienteCombo(e.combo, this.limiteCombo, this.tiempo);
      const mismaRegion = region === e.region, puntos = zen ? 0 : PUNTOS.pareja * e.combo + (mismaRegion ? PUNTOS.mismaRegion : 0);
      e.region = region;
      e.puntos += puntos;
      this.limiteCombo = this.tiempo + COMBO.animacion + COMBO.ventana;
      eventos.push({ tipo: 'movida', ficha, hueco, gemela }, { tipo: 'pareja', fichas: [gemela, ficha], region, combo: e.combo, puntos, mismaRegion });
    }

    const { z } = this.geo.fichas[ficha];
    if (!this.geo.fichas.some((f, i) => f.z === z && e.lugar[i] === EN_TABLERO)) {
      const puntos = zen ? 0 : PUNTOS.capa;
      e.puntos += puntos;
      eventos.push({ tipo: 'capa', capa: z + 1, puntos });
    }

    this.#pasarA(e);
    if (zen && e.bandeja.length >= ESPACIOS_ZEN && this.fase === 'jugando' && !this.#hayGemelaLibre()) {
      this.#pasarA(this.#mezclado());                     // la brisa es parte del toque: Deshacer también la anula
      eventos.push({ tipo: 'mezclada', brisa: true });
    }
    if (this.fase === 'victoria') eventos.push({ tipo: 'victoria', ...this.resumen() });
    if (this.fase === 'derrota') eventos.push({ tipo: 'derrota', deshacer: this.puede('deshacer'), mezclar: this.puede('mezclar') });
    return eventos;
  }

  /** Anula el último toque completo. Las ayudas gastadas y el reloj no retroceden. */
  deshacer(t = this.tiempo) {
    this.#avanzar(t);
    if (!this.puede('deshacer')) return [];
    const ahora = this.estado, { estado, restante } = this.historia.pop();
    this.#gastar('deshacer');
    this.limiteCombo = this.tiempo + restante;
    this.#pasarA(this.#trasAyuda(estado));
    const fichas = this.geo.fichas.map((_, i) => i).filter((i) => ahora.lugar[i] !== estado.lugar[i]);
    return [{ tipo: 'deshecho', fichas, especiesCambian: ahora.especie !== estado.especie }];
  }

  /** Reparte de nuevo las especies. Lo anterior ya no se puede deshacer. */
  mezclar(t = this.tiempo) {
    this.#avanzar(t);
    if (!this.puede('mezclar')) return [];
    this.#gastar('mezclar');
    this.historia = [];
    this.#pasarA(this.#trasAyuda(this.#mezclado()));
    return [{ tipo: 'mezclada', brisa: false }];
  }

  /** Señala el siguiente paso. Repetirla sin haber tocado nada no gasta otra, y saber que no hay salida tampoco. */
  pista(t = this.tiempo, opciones = {}) {
    this.#avanzar(t);
    if (!this.puede('pista')) return [];
    if (this.pistaVigente?.estado !== this.estado) {
      const capacidad = this.modo === 'zen' ? ESPACIOS_ZEN : this.capacidad;
      const paso = siguientePaso(this.geo, this.especie, this.lugar, this.bandeja, capacidad, opciones);
      if (paso.tipo !== 'sin-salida') { this.#gastar('pista'); this.#pasarA(this.#trasAyuda(this.estado)); }
      this.pistaVigente = { estado: this.estado, paso };
    }
    const { tipo: clase, fichas, seguro } = this.pistaVigente.paso;
    return [clase === 'sin-salida' ? { tipo: 'sin-salida', mezclar: this.puede('mezclar'), deshacer: this.puede('deshacer') } : { tipo: 'pista', clase, fichas, seguro }];
  }

  /** Solo tras perder: la partida continúa sin límite de ayudas y sin estrellas. */
  seguirEnZen(t = this.tiempo) {
    this.#avanzar(t);
    if (this.fase !== 'derrota') return [];
    Object.assign(this, { modo: 'zen', sinEstrellas: true, ayudas: null });
    this.#pasarA({ ...this.estado, combo: 0 });
    return [{ tipo: 'zen' }];
  }

  resumen() {
    const { nivel, parque } = this.definicion, fichas = this.geo.n;
    const estrellas = this.sinEstrellas ? 0 : contarEstrellas({ ayudas: this.usadas, tiempo: this.tiempo, fichas });
    return { nivel, parque, modo: this.modo, estrellas, puntos: this.sinEstrellas ? 0 : this.puntos, tiempo: this.tiempo, ayudas: this.usadas };
  }

  #avanzar(t) { if (t > this.tiempo) this.tiempo = t; }
  #pasarA(estado) { this.estado = estado; this.fase = this.#faseActual(); }
  #trasAyuda(estado) { return this.modo === 'zen' && estado.combo ? { ...estado, combo: 0 } : estado; }
  #gastar(ayuda) { this.usadas++; if (this.ayudas) this.ayudas = { ...this.ayudas, [ayuda]: this.ayudas[ayuda] - 1 }; }
  #hayGemelaLibre() {
    const esperan = new Set(this.bandeja.map((i) => this.especie[i]));
    return this.libres().some((i) => esperan.has(this.especie[i]));
  }
  #faseActual() {
    if (!this.lugar.includes(EN_TABLERO)) return 'victoria';
    return this.modo !== 'zen' && this.bandeja.length >= this.capacidad && !this.#hayGemelaLibre() ? 'derrota' : 'jugando';
  }
  #mezclado() {
    const { especie, lugar, bandeja } = this.estado, mezclas = this.estado.mezclas + 1;
    const azar = crearAzar(unirSemillas(this.definicion.semilla, 7919, mezclas));
    let nueva, intentos = 0;                              // con pocas fichas puede salir el mismo reparto: se prueba otra vez
    do nueva = mezclaSegura(this.geo, especie, lugar, bandeja, azar); while (nueva.every((e, i) => e === especie[i]) && ++intentos < 8);
    return { ...this.estado, especie: nueva, mezclas };
  }

  /* ---- Guardado. La partida guardada se basta sola: si un nivel cambia en otra versión, la que está a medias sigue valiendo. ---- */

  guardar() {
    const { nivel, parque, fichas, especies, semilla, abiertas } = this.definicion, repartos = [];
    const escribir = ({ especie, lugar, bandeja, capacidad, puntos, combo, region, mezclas }) => {
      if (!repartos.includes(especie)) repartos.push(especie);
      return [repartos.indexOf(especie), lugar.join(''), bandeja, capacidad, puntos, combo, region, mezclas];
    };
    const estado = escribir(this.estado), historia = this.historia.map((h) => [...escribir(h.estado), h.restante]);
    return {
      nivel, parque, semilla, abiertas, fichas: fichas.map((f) => a36(f.x) + a36(f.y) + a36(f.z)).join(''), especies: especies.map((e) => e.id),
      modo: this.modo, sinEstrellas: this.sinEstrellas, tiempo: this.tiempo, restante: this.restanteDelCombo(), ayudas: this.ayudas, usadas: this.usadas,
      estado, historia, repartos: repartos.map((r) => r.map(a36).join('')),
    };
  }

  /** Reconstruye una partida guardada, o lanza un error que dice qué está mal. `regiones` da la región de cada especie. */
  static restaurar(d, regiones) {
    exigir(d && typeof d === 'object', 'no es una partida');
    exigir(entero(d.nivel, 1, 1e6) && typeof d.parque === 'string' && entero(d.semilla, 0, 4294967295) && entero(d.abiertas, 1, 4), 'nivel');
    exigir(typeof d.fichas === 'string' && d.fichas.length % 3 === 0 && /^[0-9a-z]+$/.test(d.fichas), 'fichas');
    const fichas = d.fichas.match(/.../g).map((s) => ({ x: de36(s[0]), y: de36(s[1]), z: de36(s[2]) }));
    exigir(!revisarForma(fichas).length, 'forma del tablero');
    exigir(Array.isArray(d.especies) && new Set(d.especies).size === d.especies.length && d.especies.every((id) => Object.hasOwn(regiones, id)), 'especies');
    exigir(d.modo === 'clasico' || d.modo === 'zen', 'modo');
    exigir(typeof d.sinEstrellas === 'boolean' && (d.modo === 'clasico' ? !d.sinEstrellas : d.sinEstrellas), 'estrellas');
    exigir(tiempoValido(d.tiempo) && tiempoValido(d.restante) && entero(d.usadas, 0, 1e6), 'tiempo o ayudas');
    exigir(d.modo === 'zen' ? d.ayudas === null : d.ayudas && Object.keys(AYUDAS).every((k) => entero(d.ayudas[k], 0, AYUDAS[k])), 'ayudas');

    const geo = crearGeometria(fichas);
    exigir(Array.isArray(d.repartos) && d.repartos.every((r) => typeof r === 'string' && r.length === geo.n && /^[0-9a-z]+$/.test(r)), 'reparto');
    const repartos = d.repartos.map((r) => Array.from(r, de36));
    for (const r of repartos) exigir(r.every((e) => e < d.especies.length), 'especie desconocida');
    const leer = (v) => {
      exigir(Array.isArray(v) && Object.hasOwn(repartos, v[0]) && typeof v[1] === 'string' && v[1].length === geo.n && /^[012]+$/.test(v[1]), 'estado');
      const [cual, sitios, bandeja, capacidad, puntos, combo, region, mezclas] = v;
      const e = { especie: repartos[cual], lugar: Uint8Array.from(sitios, Number), bandeja, capacidad, puntos, combo, region, mezclas };
      revisarEstado(geo, e, d.modo);
      return e;
    };
    exigir(Array.isArray(d.historia), 'historia');
    const historia = d.historia.map((v) => { exigir(tiempoValido(v?.[8]), 'historia'); return { estado: leer(v), restante: v[8] }; });
    const definicion = { nivel: d.nivel, parque: d.parque, fichas, especies: d.especies.map((id) => ({ id, region: regiones[id] })), semilla: d.semilla, abiertas: d.abiertas };
    const ayudas = d.ayudas && Object.fromEntries(Object.keys(AYUDAS).map((k) => [k, d.ayudas[k]]));
    return new Partida(definicion, {
      retomar: { modo: d.modo, sinEstrellas: d.sinEstrellas, tiempo: d.tiempo, limiteCombo: d.tiempo + d.restante, ayudas, usadas: d.usadas, historia, estado: leer(d.estado) },
    });
  }
}

function repartoInicial(geo, { especies, semilla, abiertas = 1 }) {
  const azar = crearAzar(semilla);
  return repartir(geo, bolsaDeParejas(geo.n, especies.length, azar), azar, abiertas);
}

const a36 = (n) => n.toString(36), de36 = (s) => parseInt(s, 36);
const entero = (n, desde, hasta) => Number.isInteger(n) && n >= desde && n <= hasta;
const tiempoValido = (t) => Number.isFinite(t) && t >= 0;
function exigir(bien, que) { if (!bien) throw new Error(`Partida guardada no válida: ${que}`); }

/** Comprueba que un estado guardado pudo salir de una partida de verdad. */
function revisarEstado(geo, { especie, lugar, bandeja, capacidad, puntos, combo, region, mezclas }, modo) {
  exigir(modo === 'zen' ? entero(capacidad, ESPACIOS, ESPACIOS_ZEN) : capacidad === ESPACIOS, 'espacios de la bandeja');
  exigir(Array.isArray(bandeja) && bandeja.length <= capacidad && bandeja.every((i) => lugar[i] === EN_BANDEJA), 'bandeja');
  exigir(new Set(bandeja).size === bandeja.length && bandeja.length === lugar.filter((l) => l === EN_BANDEJA).length, 'bandeja');
  exigir(new Set(bandeja.map((i) => especie[i])).size === bandeja.length, 'pareja sin juntar en la bandeja');
  const quedan = new Map();
  for (let i = 0; i < geo.n; i++) if (lugar[i] !== EMPAREJADA) quedan.set(especie[i], (quedan.get(especie[i]) || 0) + 1);
  exigir([...quedan.values()].every((n) => n % 2 === 0), 'una ficha se quedó sin pareja');
  for (let i = 0; i < geo.n; i++) exigir(lugar[i] === EN_TABLERO || geo.arriba[i].every((j) => lugar[j] !== EN_TABLERO), 'falta una ficha que estaba tapada');
  exigir(entero(puntos, 0, 1e9) && entero(combo, 0, COMBO.maximo) && entero(mezclas, 0, 1e6) && (region === null || typeof region === 'string'), 'puntos');
}
