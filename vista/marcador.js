/* El marcador de la barra: puntos que suben contando, reloj y el anillo del combo. El anillo se vacía solo, con una transición: no necesita bucle. */
import { COMBO } from '../reglas/puntos.js';

export const minutos = (ms) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;

export function crearMarcador({ cuenta, puntos, reloj, combo, numero, aro }) {
  let visto = 0, meta = 0, contando = false, apagar = 0;
  const escribir = () => { puntos.textContent = Math.round(visto).toLocaleString('es'); };
  function contar() {
    visto += Math.max(1, (meta - visto) * 0.16); if (visto >= meta) visto = meta;
    escribir(); contando = visto < meta; if (contando) requestAnimationFrame(contar);
  }
  return {
    puntos(n, { deGolpe = false } = {}) { meta = n; if (deGolpe || n < visto) { visto = n; escribir(); } else if (!contando && n > visto) { contando = true; requestAnimationFrame(contar); } },
    reloj(ms) { reloj.textContent = minutos(ms); },
    zen(si) { cuenta.hidden = si; },
    /** `restante` son los milisegundos que le quedan al combo; con `corre` en false el anillo se congela. */
    combo(n, restante, { corre = true, zen = false } = {}) {
      clearTimeout(apagar);
      const queda = zen ? (n ? 1 : 0) : Math.min(1, restante / COMBO.ventana), visible = n > 0 && queda > 0;
      if (numero.textContent !== `×${n}` && visible && n > 1) { combo.classList.remove('salta'); void combo.offsetWidth; combo.classList.add('salta'); }
      numero.textContent = visible ? `×${n}` : ''; combo.dataset.nivel = visible ? n : 0;
      aro.style.transition = 'none'; aro.style.strokeDashoffset = 100 * (1 - queda);
      if (!visible || zen || !corre) return;
      const espera = Math.max(0, restante - COMBO.ventana);
      void aro.getBoundingClientRect();
      aro.style.transition = `stroke-dashoffset ${restante - espera}ms linear ${espera}ms`; aro.style.strokeDashoffset = 100;
      apagar = setTimeout(() => { numero.textContent = ''; combo.dataset.nivel = 0; }, restante);
    },
  };
}
