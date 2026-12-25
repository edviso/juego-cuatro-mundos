/* Las aves que cruzan el cielo de cada parque. Vuelan hacia la derecha; el paisaje las refleja si van al otro lado.
   `bandada` dice cuántas van juntas y cuánto se retrasa y baja cada una. dibujar(c, t, k, momento): t es el tiempo y k, la parte del cielo recorrida. */
const ALETEO = (t, k, rapido, hondo) => 0.75 + 0.25 * Math.sin(t * 1.6) + (k % 0.4 < 0.07 ? Math.sin(t * rapido) * hondo : 0);      // planea casi siempre y a ratos bate

function ala(c, x, y, largo, ancho, sube, atras) {        // un ala vista de lado: la punta sube o baja con el aleteo
  c.beginPath(); c.moveTo(x + ancho * 0.5, y); c.quadraticCurveTo(x + ancho * 0.2, y - largo * sube * 0.7, x - atras, y - largo * sube); c.quadraticCurveTo(x - ancho * 0.55, y - largo * sube * 0.35, x - ancho * 0.5, y + 1); c.fill();
}

export const AVES = {
  /** Alas largas y quebradas, cola en horquilla. */
  fragata: { bandada: [[0, 0]], dibujar(c, t, k, momento) {
    const a = ALETEO(t, k, 13, 0.45);
    c.fillStyle = momento === 'noche' ? '#0b1220' : '#2c2a33';
    c.beginPath(); c.moveTo(9, 1); c.quadraticCurveTo(6, -3, 0, -3); c.quadraticCurveTo(-8, -15 * a, -17, -13 * a); c.quadraticCurveTo(-27, -11 * a, -37, -4 * a); c.quadraticCurveTo(-24, -8 * a, -15, -7 * a); c.quadraticCurveTo(-9, -4, -8, 0);
    c.lineTo(-23, 5); c.lineTo(-13, 3.4); c.lineTo(-21, 9); c.lineTo(-4, 4); c.quadraticCurveTo(5, 5, 9, 1); c.fill();
    c.beginPath(); c.moveTo(2, -2); c.quadraticCurveTo(10, -13 * a, 19, -11 * a); c.quadraticCurveTo(27, -9 * a, 33, -2 * a); c.quadraticCurveTo(23, -6 * a, 16, -5 * a); c.quadraticCurveTo(9, -3, 6, 2); c.fill();
  } },
  /** Alas anchas con los dedos abiertos, y el collar blanco. */
  condor: { bandada: [[0, 0]], dibujar(c, t, k, momento) {
    const a = 0.8 + 0.2 * Math.sin(t * 0.9), noche = momento === 'noche';
    c.fillStyle = noche ? '#0b1220' : '#23212a';
    for (const [s, x] of [[-1, -3], [1, 3]]) {
      c.beginPath(); c.moveTo(x + 4 * s, -3); c.quadraticCurveTo(x + 18 * s, -13 * a, x + 38 * s, -12 * a);
      for (let i = 0; i < 5; i++) { c.lineTo(x + (49 - i * 1.6) * s, -15 * a + i * 3.1); c.lineTo(x + (38 - i * 0.8) * s, -9.6 * a + i * 2.2); }
      c.quadraticCurveTo(x + 18 * s, 1, x, 4); c.fill();
    }
    c.beginPath(); c.ellipse(0, 0, 11, 4.4, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(-8, -2); c.lineTo(-19, -3); c.lineTo(-20, 3.4); c.lineTo(-8, 3); c.fill(); c.beginPath(); c.arc(14.5, 0.6, 2.4, 0, 7); c.fill();
    c.fillStyle = noche ? '#7f8ca6' : '#f7f3ea'; c.beginPath(); c.ellipse(10.8, 0.2, 1.7, 3.2, 0.2, 0, 7); c.fill();
  } },
  /** Tres pelícanos en fila. */
  pelicanos: { bandada: [[0, 0], [54, 9], [108, 18]], dibujar(c, t, k, momento) {
    const sube = 0.42 + ((t * 0.42) % 1 < 0.36 ? Math.sin(t * 8) * 0.5 : 0.08 * Math.sin(t * 2));
    c.fillStyle = momento === 'noche' ? '#0b1220' : '#4a3f3c'; ala(c, 1, -1, 24, 13, sube * 0.85, 12);
    c.beginPath(); c.ellipse(0, 1, 12, 4.4, -0.06, 0, 7); c.fill(); c.beginPath(); c.moveTo(-9, 0); c.lineTo(-17, 1); c.lineTo(-9, 4); c.fill();
    c.beginPath(); c.arc(11, -2.6, 3.3, 0, 7); c.fill(); c.beginPath(); c.moveTo(12, -4.4); c.lineTo(26, 0.6); c.quadraticCurveTo(18, 4.6, 11, 0.4); c.fill(); ala(c, 0, 0, 28, 15, sube, 14);
  } },
  /** Una pareja de guacamayos escarlata. */
  guacamayos: { bandada: [[0, 0], [38, -13]], dibujar(c, t, k, momento) {
    const sube = Math.sin(t * 9), [rojo, azul, oro] = momento === 'noche' ? ['#1d1420', '#111a2c', '#2a2622'] : ['#c92a1c', '#2358a8', '#f0b52a'];
    c.fillStyle = azul; ala(c, 0, -1, 19, 11, sube * 0.9, 9);
    c.fillStyle = rojo; c.beginPath(); c.moveTo(-6, -2); c.lineTo(-34, 3.4); c.lineTo(-7, 3.4); c.fill(); c.beginPath(); c.ellipse(0, 0.4, 10, 4, 0, 0, 7); c.fill(); c.beginPath(); c.arc(10, -1.4, 3.5, 0, 7); c.fill();
    c.fillStyle = momento === 'noche' ? '#3b3a44' : '#f4ead2'; c.beginPath(); c.moveTo(12, -3.4); c.quadraticCurveTo(18, -2, 14.6, 2.6); c.lineTo(11.6, 0.6); c.fill();
    c.fillStyle = oro; ala(c, 0, 0, 14, 12, sube, 6); c.fillStyle = azul; ala(c, -2, 0, 21, 8, sube, 11); c.fillStyle = rojo; ala(c, 1.6, 0, 11, 9, sube, 3);
  } },
  /** Una bandada pequeña y rápida, a contraluz. */
  bandada: { bandada: [[0, 0], [24, -9], [40, 7], [63, -3], [82, 11]], dibujar(c, t, k, momento) {
    const sube = Math.sin(t * 11);
    c.fillStyle = momento === 'noche' ? '#0c1a1c' : '#39504a'; ala(c, 0, 0, 13, 7, sube, 5); c.beginPath(); c.ellipse(0, 0, 6.5, 2.3, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(-4, -1); c.lineTo(-12, 0); c.lineTo(-4, 1.6); c.fill(); c.beginPath(); c.moveTo(6, -1); c.lineTo(9.4, 0); c.lineTo(6, 0.9); c.fill(); ala(c, 1, 0, 14, 8, sube * 0.9, 6);
  } },
};
