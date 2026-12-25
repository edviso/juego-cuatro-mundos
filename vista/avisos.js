/* Avisos: una franja propia entre el tablero y las ayudas, que nunca tapa una ficha, y los puntos que suben desde cada pareja. */
export function crearAvisos({ franja, raiz }) {
  let apagar = 0;
  return {
    decir(texto, ms = 2200) {
      clearTimeout(apagar);
      franja.textContent = texto; franja.classList.add('visible');
      apagar = setTimeout(() => franja.classList.remove('visible'), ms);
    },
    callar() { clearTimeout(apagar); franja.classList.remove('visible'); },
    flotar(texto, x, y, clase = '') {
      const s = Object.assign(document.createElement('span'), { className: `flota ${clase}`, textContent: texto });
      s.style.left = `${x}px`; s.style.top = `${y}px`; s.setAttribute('aria-hidden', 'true');
      s.addEventListener('animationend', () => s.remove()); raiz.append(s);
    },
  };
}
