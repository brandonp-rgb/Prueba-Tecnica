import { useQuery } from '@tanstack/react-query';
import { obtenerCredito, obtenerEstadoCuenta } from '../api/creditos.api';
import { claves } from './claves';

// Si el ID de la URL no es válido, no se hace la petición
const esIdValido = (id) => Number.isInteger(id) && id > 0;

export const useCredito = (id) =>
  useQuery({ queryKey: claves.credito(id), queryFn: () => obtenerCredito(id), enabled: esIdValido(id) });

export const useEstadoCuenta = (id) =>
  useQuery({ queryKey: claves.estadoCuenta(id), queryFn: () => obtenerEstadoCuenta(id), enabled: esIdValido(id) });
