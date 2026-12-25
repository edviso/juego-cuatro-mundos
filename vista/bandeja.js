/* La bandeja: aquí solo están los huecos tallados. Las fichas que esperan las dibuja la escena encima. */
export function crearBandeja({ marco, huecos }) {
  return {
    pintar({ capacidad, bandeja, modo }) {
      while (huecos.children.length < capacidad) huecos.append(Object.assign(document.createElement('div'), { className: 'hueco' }));
      while (huecos.children.length > capacidad) huecos.lastElementChild.remove();
      marco.classList.toggle('apurada', modo !== 'zen' && bandeja.length === capacidad - 1);
      huecos.setAttribute('aria-label', `Bandeja: ${bandeja.length} de ${capacidad} espacios ocupados`);
    },
  };
}
