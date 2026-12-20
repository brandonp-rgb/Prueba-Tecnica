
const aCentavos = (quetzales) => Math.round(Number(quetzales) * 100);

const aQuetzales = (centavos) => centavos / 100;

const sumarCentavos = (lista, obtener) => lista.reduce((total, item) => total + obtener(item), 0);

module.exports = { aCentavos, aQuetzales, sumarCentavos };
