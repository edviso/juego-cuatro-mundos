/* Medidor de fluidez: se enciende con ?medir=1 en la dirección. Solo cuenta mientras algo se mueve, que es cuando importa. */
export function crearMedidor(elemento) {
  let tramo = [], todos = [], suma = 0;
  const ritmo = (ms) => Math.round(1000 / ms), del = (lista, parte) => lista.slice().sort((a, b) => a - b)[Math.min(lista.length - 1, Math.floor(lista.length * parte))];
  elemento.hidden = false; elemento.textContent = 'Medidor: toca una ficha';
  return {
    cuadro(ms) {
      if (ms > 1000) return;                              // la app estuvo en segundo plano
      tramo.push(ms); suma += ms; if (todos.length < 200000) todos.push(ms);
      if (suma < 500) return;
      elemento.textContent = `${ritmo(suma / tramo.length)} cuadros/s · el peor ${ritmo(Math.max(...tramo))}`; tramo = []; suma = 0;
    },
    /** Media y el ritmo que se cumple en el 95 % de los cuadros. */
    resumen() { return todos.length ? { media: ritmo(todos.reduce((s, x) => s + x, 0) / todos.length), casiSiempre: ritmo(del(todos, 0.95)), cuadros: todos.length } : null; },
    vaciar() { todos = []; },
  };
}
