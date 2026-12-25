/* El juego como aplicación del teléfono: se guarda entero para abrirse sin conexión, se pone al día solo y se puede instalar. */
const quien = navigator.userAgent, IPHONE = /iPhone|iPad|iPod/.test(quien) || (/Macintosh/.test(quien) && navigator.maxTouchPoints > 1);      // los iPad dicen ser un Mac
const ANDROID = /Android/.test(quien), MARCA = 'cuatro-mundos-instalada';      // en Android la aplicación y el navegador comparten lo guardado: así el navegador sabe que ya está instalada
const PAUSAS = [5000, 30000, 120000];                     // si una descarga se corta, cuánto se espera antes de seguir con ella
const apuntar = () => { try { localStorage.setItem(MARCA, 'si'); } catch { /* sin permiso para guardar */ } };
const apuntada = () => { try { return localStorage.getItem(MARCA) !== null; } catch { return false; } };

/** `ocupado()` dice si ahora no conviene cambiar de versión: hay una partida delante. `cambio()` avisa de que hay algo nuevo que enseñar. */
export function crearAplicacion({ ocupado, cambio }) {
  const puesta = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const guardian = isSecureContext ? navigator.serviceWorker : undefined;      // sw.js
  let registro = null, estado = guardian ? 'guardando' : 'no', revisando = false, insistidas = 0, invitacion = null;
  let manda = Boolean(guardian?.controller), hayQueRecargar = false, recargando = false;      // manda: esta página salió del guardián

  if (puesta) apuntar();
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); invitacion = e; cambio(); });
  addEventListener('appinstalled', () => { apuntar(); cambio(); });

  /** Si hay una versión nueva ya descargada, entra ahora, siempre que no haya nadie jugando. */
  function alDia() {
    if (ocupado() || recargando) return;
    if (hayQueRecargar) { recargando = true; location.reload(); } else if (manda) registro?.waiting?.postMessage('entra');
  }
  guardian?.addEventListener('controllerchange', () => {
    const { controller: nuevo } = guardian;
    if (!manda || !nuevo) { manda = Boolean(nuevo); return cambio(); }      // la primera vez solo toma el mando: no hay nada que cambiar
    const listo = () => { if (nuevo.state === 'activated') { hayQueRecargar = true; alDia(); } };      // si se recarga antes de que termine de activarse, en el iPhone se queda a medias
    nuevo.addEventListener('statechange', listo); listo();
  });

  const insistir = () => { if (!registro?.active) estado = 'falta'; if (insistidas < PAUSAS.length) setTimeout(revisar, PAUSAS[insistidas++]); };
  function vigilar(nuevo) {
    let entera = false;                                   // si llegó a descargarse del todo
    nuevo?.addEventListener('statechange', () => { if (nuevo.state === 'installed') entera = true; else if (nuevo.state === 'redundant' && !entera) insistir(); alDia(); cambio(); });
  }
  /** Guarda el juego en el teléfono y mira si hay una versión nueva. Se llama al volver a la portada o a la aplicación. Una descarga cortada sigue donde iba. */
  async function revisar() {
    alDia();
    if (!guardian || revisando || recargando) return;
    revisando = true;
    try {
      const r = await guardian.register('sw.js', { updateViaCache: 'none' });
      if (r !== registro) {
        registro = r; estado = 'guardando'; vigilar(r.installing); r.addEventListener('updatefound', () => vigilar(r.installing));
        if (puesta) navigator.storage?.persist?.().catch(() => {});      // que el teléfono no borre el progreso cuando le falte sitio
      }
      if (r.active) await r.update();
    } catch (x) { if (/Security|NotSupported/.test(x.name)) estado = 'no'; else if (!registro?.active) insistir(); }      // con el juego ya guardado, no poder preguntar es lo normal sin conexión
    revisando = false; alDia(); cambio();
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && registro) revisar(); });

  return {
    puesta, revisar,
    version: new URL(import.meta.url).searchParams.get('v') ?? '',
    /** De qué teléfono se trata, para explicar cómo se instala: 'iphone', 'android' o null. */
    telefono: IPHONE ? 'iphone' : ANDROID ? 'android' : null,
    /** 'lista' si ya se puede abrir sin conexión; 'guardando', 'falta' si la descarga no se completó, o 'no' si el navegador no deja. */
    get sinConexion() { return registro?.active || manda ? 'lista' : estado; },
    get seInstala() { return isSecureContext && !puesta && Boolean(invitacion || IPHONE || (ANDROID && !apuntada())); },
    /** Android pregunta él mismo si se quiere instalar. Devuelve false si el navegador no lo ofrece: entonces hay que explicar los pasos. */
    async instalar() {
      if (!invitacion) return false;
      const pregunta = invitacion; invitacion = null; pregunta.prompt();
      if ((await pregunta.userChoice).outcome === 'accepted') apuntar();
      cambio(); return true;
    },
  };
}
