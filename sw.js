/* Guarda el juego entero en el teléfono: así se abre al instante y sin conexión, aunque la mini PC esté apagada.
   Cada versión tiene su propio almacén. La nueva se descarga aparte, cada archivo se comprueba con su huella, y solo entra entera
   y cuando el juego lo pide (aplicacion.js): nunca se mezclan dos versiones ni se corta una partida. */
const VERSION = '3b95b45873', ARCHIVOS = {"aplicacion.js":"e3193bdea517","arte/animales/ballena.webp":"5ef8ddee0e64","arte/animales/colibri.webp":"23a4d2a6fbb0","arte/animales/condor.webp":"7421b5fdf254","arte/animales/curiquingue.webp":"9dfdb7db5b9a","arte/animales/danta.webp":"047acc53da48","arte/animales/delfin.webp":"ee8ae1aae489","arte/animales/fragata.webp":"1b38af39452c","arte/animales/gallito.webp":"316ada6674a6","arte/animales/guacamayo.webp":"d8c9ce3134f7","arte/animales/iguana.webp":"502ba2e579ad","arte/animales/jaguar.webp":"c79cbcf8be79","arte/animales/lobo.webp":"5c8f98b60982","arte/animales/mono.webp":"05c4f8d50d7e","arte/animales/oso.webp":"b14f31c60e0b","arte/animales/pinguino.webp":"145c73c78403","arte/animales/pinzon.webp":"202aaae03b9a","arte/animales/piquero.webp":"7afb7fca88fe","arte/animales/rana.webp":"b26a342bd397","arte/animales/tortuga.webp":"893d6ac5954c","arte/animales/tucan.webp":"c223e52ca1a2","arte/animales/venado.webp":"06cc6ca512c7","arte/animales/zayapa.webp":"fba3f21d8d82","arte/madera-clara.webp":"f320cda1e9fc","arte/madera-oscura.webp":"f77e122d4be2","arte/paisajes/cajas-dia.webp":"0578f557f0d6","arte/paisajes/cajas-mini.webp":"5892972a065e","arte/paisajes/cajas-noche.webp":"e515328bf5fb","arte/paisajes/galapagos-dia.webp":"786d7b0f779e","arte/paisajes/galapagos-mini.webp":"7b289977829d","arte/paisajes/galapagos-noche.webp":"c93086113fbf","arte/paisajes/machalilla-dia.webp":"2f4c0c071ef9","arte/paisajes/machalilla-mini.webp":"52b2e11655c5","arte/paisajes/machalilla-noche.webp":"e7c8e140db4c","arte/paisajes/podocarpus-dia.webp":"89deea4794f4","arte/paisajes/podocarpus-mini.webp":"49389432daa8","arte/paisajes/podocarpus-noche.webp":"50519dd1aa53","arte/paisajes/sangay-dia.webp":"1cb699b0e00b","arte/paisajes/sangay-mini.webp":"913053908cc9","arte/paisajes/sangay-noche.webp":"6dfe2629c36e","arte/paisajes/yasuni-dia.webp":"000360dbc978","arte/paisajes/yasuni-mini.webp":"9a946ab50009","arte/paisajes/yasuni-noche.webp":"5c1c6c6b3dbd","datos/arte.js":"f029d0013128","datos/especies.js":"20d017a08cba","datos/niveles.js":"9cbeb0b5f0fc","datos/parques.js":"b31592bb6a3a","datos/textos.js":"80d423b3a1ef","guardado.js":"5e07d4f4f196","iconos/pestana-48.png":"bb4a3e0c5aae","index.html":"689176e2cf68","juego.css":"7cecbdd11c04","juego.js":"65d01632b016","manifest.json":"b289b5f7ee18","mesa.css":"f7b76dd87a53","mesa.html":"7328a8e34bc2","mesa.js":"c212c4d3bc17","movimiento.js":"4d04fd5031f1","reglas/azar.js":"3c996cb2c4c0","reglas/generador.js":"ddeb5303f3bb","reglas/mezcla.js":"9b3d9bad9049","reglas/partida.js":"eb9916b57378","reglas/progreso.js":"bbaacb6c1b07","reglas/puntos.js":"c81667dab818","reglas/resolutor.js":"8b4ad955932f","reglas/tablero.js":"df50f214003b","sonido.js":"b855dfd63c4f","sonidos.html":"bbec497236a1","sonidos.js":"bda837f0f9ae","vista/arte.js":"040041caf862","vista/aves.js":"2b24e7f97d16","vista/avisos.js":"a90c6eb7fa9c","vista/bandeja.js":"4ec88a518b21","vista/escena.js":"de7d187f7442","vista/fichas.js":"3a9566a7747e","vista/hojas.js":"787a3a65ba92","vista/marcador.js":"78184c6f5010","vista/medidas.js":"6db710cf8b4d","vista/medidor.js":"d33c0ce1890c","vista/paisaje.js":"60c6a5eca7b4","vista/particulas.js":"be935c1eb402","vista/toque.js":"7268116794c8","vista/tutorial.js":"c58fb4153459"};
const MIO = 'cuatro-mundos-', ALMACEN = MIO + VERSION, AQUI = new URL('./', location).pathname;

const huella = async (datos) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', datos), 0, 6), (b) => b.toString(16).padStart(2, '0')).join('');

/** Un archivo que coincide con su huella: el de la versión anterior si no ha cambiado o, si no, el de la red. */
async function traer(nombre, suya, viejos) {
  for (const v of viejos) { const r = await v.match(nombre); if (r && await huella(await r.clone().arrayBuffer()) === suya) return r; }
  for (const cache of ['default', 'reload']) {            // si lo que había guardado el navegador no sirve, se pide otra vez sin mirarlo
    const r = await fetch(`${nombre}?v=${VERSION}`, { cache, priority: 'low' }), datos = r.ok ? await r.arrayBuffer() : null;
    if (datos && await huella(datos) === suya) return new Response(datos, { headers: ['content-type', 'content-security-policy'].filter((h) => r.headers.has(h)).map((h) => [h, r.headers.get(h)]) });
  }
  throw new Error(`No llegó bien ${nombre}`);
}

addEventListener('install', (e) => e.waitUntil((async () => {
  const mio = await caches.open(ALMACEN), viejos = await Promise.all((await caches.keys()).filter((k) => k.startsWith(MIO) && k !== ALMACEN).map((k) => caches.open(k)));
  // si una descarga anterior se quedó a medias, sigue donde iba; y si ahora falla alguno, espera a que los demás queden guardados
  const todos = await Promise.allSettled(Object.entries(ARCHIVOS).map(async ([nombre, suya]) => { if (!await mio.match(nombre)) await mio.put(nombre, await traer(nombre, suya, viejos)); }));
  const mal = todos.find((r) => r.status === 'rejected'); if (mal) throw mal.reason;
})()));

addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith(MIO) && k !== ALMACEN) await caches.delete(k);
  await clients.claim();
})()));

addEventListener('message', (e) => { if (e.data === 'entra') skipWaiting(); });

addEventListener('fetch', (e) => {
  const { origin, pathname, searchParams } = new URL(e.request.url), nombre = pathname.slice(AQUI.length) || 'index.html', v = searchParams.get('v');
  if (e.request.method !== 'GET' || origin !== location.origin || !pathname.startsWith(AQUI) || !Object.hasOwn(ARCHIVOS, nombre)) return;
  if (v && v !== VERSION && /\.(js|css)$/.test(nombre)) return;      // el código de otra versión no se toca: lo resuelve el servidor
  e.respondWith(caches.open(ALMACEN).then((a) => a.match(nombre)).then((r) => r ?? fetch(e.request)));
});
