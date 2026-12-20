import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { obtenerCreditos } from '../api/creditos.api';
import { claves } from './claves';

// keepPreviousData: al cambiar de página u orden, la tabla sigue mostrando
// los datos anteriores mientras llegan los nuevos (no parpadea vacía)
export const useCreditos = (filtros) =>
  useQuery({
    queryKey: claves.creditos(filtros),
    queryFn: () => obtenerCreditos(filtros),
    placeholderData: keepPreviousData,
    refetchInterval: 60_000,
  });
