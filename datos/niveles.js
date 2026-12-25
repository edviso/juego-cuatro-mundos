/* Los doce niveles. Cada forma se lee de abajo arriba, una cadena por capa (ver leerForma en reglas/tablero.js).
   Las formas y las semillas se midieron con herramientas/formas.mjs para que la dificultad sea la de la tarea. */
import { leerForma } from '../reglas/tablero.js';
import { crearAzar, unirSemillas, barajar } from '../reglas/azar.js';
import { ESPECIES, REGION_DE } from './especies.js';
import { PARQUES } from './parques.js';

export const NIVELES = [
  { parque: 'galapagos', especies: 6, abiertas: 1, semilla: 6, forma: ['0:6 2:4-8 3:0,12 4:2-10 6:2-10 7:0,12 8:4-8', '5:4-8'] },
  { parque: 'cajas', especies: 9, abiertas: 1, semilla: 2, forma: ['0:2-10 2:0-2,8-12 4:0-12 6:0-4,10-12 8:2-10', '2:10 4:2-10 6:2', '3:10 5:2'] },
  { parque: 'yasuni', especies: 14, abiertas: 1, semilla: 20, forma: ['0:5-11 2:2-8 4:0-6 6:2-8 8:5-11 10:6-12 12:4-10', '2:4-6 4:2-4 6:4-6 8:7-9 10:8-10 12:6-8', '4:2-4 6:4-6 8:7-9 10:8-10', '4:3 6:5 8:8 10:9'] },
  { parque: 'machalilla', especies: 16, abiertas: 1, semilla: 5, forma: ['0:4-8 2:2-10 4:0-4,10-12 6:0-4,12 8:0-6 10:0-8 12:0-12', '1:4-8 3:2-4,10 5:0-4,12 7:0-4 9:0-6', '3:2-4,10 5:0-4,12 7:0-4'] },
  { parque: 'podocarpus', especies: 18, abiertas: 1, semilla: 21, forma: ['0:4-8 2:2-10 4:0-12 6:0-12 8:2-10 10:6 12:4-8', '2:2-10 4:0-12 6:0-12 8:2-10 10:6 12:4-8', '5:2-10'] },
  { parque: 'sangay', especies: 18, abiertas: 1, semilla: 71, forma: ['0:8-10 2:7 4:5-7 6:3-9 8:2-10 10:1-11 12:0-12', '0:8-10 2:7 4:5-7 6:3-9 8:2-10 10:1-11 12:0-12', '7:4-8 9:3-9 11:2-10', '7:6 9:5-7 11:4-8'] },
  { parque: 'galapagos', especies: 20, abiertas: 1, semilla: 9, forma: ['0:6 2:4-8 3:0,12 4:2-10 6:2-10 8:2-10 9:0,12 10:4-8 12:6', '0:6 2:4-8 4:2-10 6:2-10 8:2-10 10:4-8 12:6', '2:5-7 4:3-9 6:3-9 8:3-9', '4:3-9 6:3-9'] },
  { parque: 'cajas', especies: 18, abiertas: 1, semilla: 25, forma: ['0:2-10 2:0-2,8-12 4:0-12 6:0-6,12 8:0-12 10:0-4,10-12 12:2-10', '0:2-10 2:0-2,8-12 4:0-12 6:0-6,12 8:0-12 10:0-4,10-12', '3:1,9-11 5:1-5 7:1-5 9:1-3,11', '5:2-4 7:2-4', '5:3'] },
  { parque: 'yasuni', especies: 18, abiertas: 1, semilla: 66, forma: ['0:6-12 2:2-8 4:0-6 6:3-9 8:6-12 10:4-10 12:0-6', '2:3-7 4:1-5 6:4-8 8:7-11 10:5-9', '2:3-7 4:1-5 6:4-8 8:7-11 10:5-9', '2:4-6 4:2-4 6:5-7 8:8-10 10:6-8', '4:3 6:6 8:9 10:7'] },
  { parque: 'machalilla', especies: 20, abiertas: 1, semilla: 110, forma: ['0:4-10 2:2-12 4:0-6,10-12 6:0-4 8:0-6 10:0-8 12:0-12', '1:5-9 3:3-5,11 5:1-3 7:1-3 9:1-5 11:1-7', '3:4 5:2 7:2 9:2-4 11:2-6', '3:4 5:2 7:2 9:2-4 11:2-6', '6:2 8:2 10:2-4'] },
  { parque: 'podocarpus', especies: 22, abiertas: 3, semilla: 94, forma: ['0:4-8 2:2-10 4:0-12 6:0-12 8:2-10 10:6 12:4-8', '1:4-8 3:2-10 5:0-12 7:2-10 9:6', '2:5-7 4:3-9 6:3-9', '2:6 4:4-8 6:4-8', '5:4-8'] },
  { parque: 'sangay', especies: 22, abiertas: 3, semilla: 72, forma: ['0:4-8 2:3-9 4:2-10 6:1-11 8:0-12 10:0-12', '1:4-8 3:3-9 5:2-10 7:1-11 9:1-11', '2:4-8 4:3-9 6:2-10 8:2-10', '3:4-8 5:3-9 7:3-9', '4:4-8 6:4-8'] },
];

/* Del 13 en adelante se repiten los ajustes de los niveles 9 a 12 con otros tableros. También están medidos: con una semilla
   cualquiera, el mismo ajuste daba tableros que se ganaban el 20 % de las veces y otros que se ganaban el 90 %. */
const MAS_TABLEROS = [
  [2, 6, 12, 270, 38, 42, 45, 49, 61, 72, 253, 99, 104, 116, 123, 145, 158, 169, 197, 198, 225, 235, 245, 250],
  [4, 24, 27, 43, 46, 64, 70, 75, 96, 100, 117, 125, 137, 140, 148, 154, 161, 168, 170, 173, 198, 199, 200, 206],
  [1, 7, 43, 48, 49, 58, 61, 65, 72, 76, 86, 89, 116, 125, 130, 141, 143, 146, 156, 161, 168, 169, 187, 190],
  [17, 32, 40, 65, 102, 103, 115, 141, 151, 171, 182, 185, 186, 192, 195, 197, 206, 236, 267, 270, 286, 288, 290, 298],
];

/** Primero las especies del parque, después las de su región y al final las invitadas. Dentro de cada grupo, al azar. */
export function especiesDelNivel(parque, cuantas, semilla) {
  const azar = crearAzar(unirSemillas(semilla, 22)), { region } = PARQUES[parque];
  const grupo = (e) => (e.parques.includes(parque) ? 0 : e.region === region ? 1 : 2);
  return [0, 1, 2].flatMap((g) => barajar(ESPECIES.filter((e) => grupo(e) === g), azar)).slice(0, cuantas).map(({ id }) => ({ id, region: REGION_DE[id] }));
}

const ajusteDe = (nivel) => NIVELES[nivel <= 12 ? nivel - 1 : 8 + (nivel - 13) % 4];
/** En qué parque se juega un nivel. */
export const parqueDelNivel = (nivel) => ajusteDe(nivel).parque;

export function definirNivel(nivel) {
  const serie = (nivel - 13) % 4, vuelta = Math.floor((nivel - 13) / 4);
  const { parque, especies, abiertas, forma, semilla: fija } = ajusteDe(nivel);
  const semilla = nivel <= 12 ? fija : MAS_TABLEROS[serie][vuelta % MAS_TABLEROS[serie].length];
  return { nivel, parque, fichas: leerForma(forma), especies: especiesDelNivel(parque, especies, nivel), semilla, abiertas };
}
