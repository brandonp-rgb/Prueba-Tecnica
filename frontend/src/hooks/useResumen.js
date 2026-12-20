import { useQuery } from '@tanstack/react-query';
import { obtenerResumen } from '../api/creditos.api';
import { claves } from './claves';

// Se vuelve a pedir cada minuto: el dashboard monitorea la cartera
export const useResumen = () =>
  useQuery({ queryKey: claves.resumen, queryFn: obtenerResumen, refetchInterval: 60_000 });
