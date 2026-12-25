/* Azar con semilla: la misma semilla da siempre el mismo tablero, en Node y en el teléfono. */
export function crearAzar(semilla) {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Une varios números en una semilla nueva de 32 bits. */
export function unirSemillas(...numeros) {
  let h = 2166136261;
  for (const n of numeros) {
    let v = n >>> 0;
    for (let i = 0; i < 4; i++) { h = Math.imul(h ^ (v & 255), 16777619) >>> 0; v >>>= 8; }
  }
  return h;
}

/** Baraja la lista en su sitio y la devuelve. */
export function barajar(lista, azar) {
  for (let i = lista.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1));
    [lista[i], lista[j]] = [lista[j], lista[i]];
  }
  return lista;
}

export const elegir = (lista, azar) => lista[Math.floor(azar() * lista.length)];
