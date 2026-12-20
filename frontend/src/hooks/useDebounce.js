import { useEffect, useState } from 'react';

// Devuelve el valor solo cuando deja de cambiar por "espera" milisegundos.
// Así la búsqueda no hace una petición por cada tecla.
export const useDebounce = (valor, espera = 400) => {
  const [valorEstable, setValorEstable] = useState(valor);

  useEffect(() => {
    const temporizador = setTimeout(() => setValorEstable(valor), espera);
    return () => clearTimeout(temporizador); // si llega otra tecla, se cancela el anterior
  }, [valor, espera]);

  return valorEstable;
};
