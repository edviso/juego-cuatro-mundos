/** Tinte del panel de cada ficha. Ayuda a distinguirlas de un vistazo, sobre todo a los animales oscuros. */
export const FONDOS = {
  tortuga: '#ffe9b0', iguana: '#ffc39a', piquero: '#ffd98a', lobo: '#9fd0dc', pinguino: '#a9cdea', pinzon: '#d3e79a', fragata: '#ffe2b8', zayapa: '#b4e2d3',
  condor: '#c9dcf2', oso: '#cfe3a4', colibri: '#ffd3c2', venado: '#bfe0d6', curiquingue: '#f6e27e', gallito: '#bcd3f0', danta: '#f3c9a0',
  jaguar: '#bfe3b0', guacamayo: '#d9efb4', tucan: '#ffd08c', delfin: '#a8dfe0', rana: '#f5eec2', ballena: '#ffc9b5', mono: '#e6d2f0',
};

/**
 * Los paisajes. Las coordenadas son píxeles de una ilustración de 576×1010. `foco` es lo que no debe perderse al recortar, de 0 a 1.
 * mar: dónde hay agua. orilla: por dónde va la espuma. cielo: entre qué alturas pasa el ave. montes: lo que tapa el cielo, y
 * estrellas: el trozo de cielo donde caben, que es más fácil de decir cuando hay árboles delante. luna: su centro y su radio.
 * vida: lo que se mueve en cada parque (ver vista/paisaje.js). mini: por dónde se corta la estampa de la pantalla de parques.
 */
const MEDIDAS = [576, 1010], FOCO = [0.5, 0.42];
export const PAISAJES = {
  galapagos: {
    medidas: MEDIDAS, foco: FOCO, cielo: [205, 300], luna: [468, 214, 23], mini: 60,
    vida: { destellos: 46, ave: 'fragata' },
    mar: [[385, 352], [572, 352], [572, 540], [522, 545], [512, 640], [470, 652], [478, 780], [440, 798], [330, 762], [230, 712], [128, 664], [112, 630], [112, 540], [170, 470], [200, 440], [240, 400], [310, 370]],
    orilla: [[58, 716], [92, 726], [128, 752], [160, 786], [205, 806], [250, 826], [292, 842], [330, 868], [372, 886], [415, 900], [455, 912], [500, 908]],
    montes: [[0, 232], [60, 200], [104, 165], [112, 84], [184, 84], [192, 165], [248, 218], [318, 264], [385, 221], [440, 221], [576, 298], [576, 345], [0, 345]],
  },
  cajas: {
    medidas: MEDIDAS, foco: FOCO, cielo: [195, 285], luna: [330, 226, 21], mini: 165,
    vida: { destellos: 26, color: { dia: '#e4f1ff', noche: '#dcebff' }, niebla: { franja: [315, 640], bancos: 6, fuerza: 0.6 }, ave: 'condor' },
    mar: [[176, 604], [200, 584], [250, 578], [310, 576], [380, 579], [420, 590], [440, 608], [548, 642], [548, 755], [470, 800], [430, 835], [412, 860], [330, 872], [232, 868], [205, 840], [170, 812], [90, 796], [88, 700], [98, 642]],
    montes: [[0, 262], [30, 228], [60, 206], [95, 206], [110, 190], [133, 177], [160, 190], [182, 230], [205, 246], [238, 260], [264, 314], [320, 312], [350, 296], [380, 295], [417, 260], [440, 285], [495, 283], [530, 247], [576, 266], [576, 345], [0, 345]],
  },
  yasuni: {
    medidas: MEDIDAS, foco: FOCO, cielo: [185, 290], luna: [292, 228, 20], mini: 190,
    vida: { destellos: 20, color: { dia: '#fdf8cf', noche: '#cfe8d8' }, rayos: [[205, 30, 640], [282, 24, 760], [362, 30, 600]], flota: 'hojas', luciernagas: 16, ave: 'guacamayos' },
    mar: [[300, 518], [342, 522], [332, 560], [368, 594], [420, 624], [480, 644], [514, 654], [496, 720], [466, 780], [428, 842], [330, 872], [252, 848], [172, 842], [112, 762], [104, 700], [40, 656], [124, 642], [194, 608], [218, 568], [262, 538]],
    estrellas: [[245, 105], [345, 60], [350, 150], [335, 300], [245, 290], [250, 195]],
  },
  machalilla: {
    medidas: MEDIDAS, foco: FOCO, cielo: [215, 335], luna: [300, 250, 22], mini: 215,
    vida: { destellos: 44, color: { dia: '#fff0cf', noche: '#dcebff' }, flota: 'semillas', ave: 'pelicanos' },
    mar: [[142, 405], [440, 405], [420, 427], [574, 434], [574, 945], [520, 928], [462, 902], [410, 872], [362, 842], [318, 804], [284, 770], [232, 738], [180, 706], [156, 668], [116, 640], [108, 590], [82, 545], [104, 508], [198, 476]],
    orilla: [[78, 505], [62, 535], [84, 585], [92, 640], [132, 675], [150, 712], [205, 742], [255, 768], [275, 808], [318, 838], [352, 868], [390, 892], [440, 918], [490, 945], [540, 962], [576, 968]],
    estrellas: [[0, 8], [576, 8], [576, 230], [470, 270], [430, 370], [160, 370], [140, 240], [0, 195]],
  },
  podocarpus: {
    medidas: MEDIDAS, foco: FOCO, cielo: [180, 290], luna: [468, 118, 20], mini: 110,
    vida: { destellos: 8, color: { dia: '#f3fbff', noche: '#cfe0f0' }, niebla: { franja: [285, 740], bancos: 8, fuerza: 0.85 }, luciernagas: 18, ave: 'bandada' },
    mar: [[290, 920], [330, 920], [366, 942], [346, 962], [368, 986], [392, 1008], [276, 1008], [306, 974], [322, 952], [306, 938]],
    estrellas: [[60, 8], [560, 8], [560, 160], [440, 160], [390, 180], [345, 130], [302, 108], [240, 145], [190, 170], [70, 170]],
  },
  sangay: {
    medidas: MEDIDAS, foco: FOCO, cielo: [230, 330], luna: [134, 203, 18], mini: 60,
    vida: { flota: 'ceniza', crater: [292, 214, 92], humo: [300, 208], ave: 'condor' },
    montes: [[0, 366], [45, 356], [90, 368], [222, 238], [245, 205], [285, 200], [300, 150], [330, 90], [400, 45], [576, 40], [576, 200], [420, 185], [345, 205], [445, 330], [505, 364], [548, 346], [576, 362], [576, 400], [0, 400]],
  },
};
