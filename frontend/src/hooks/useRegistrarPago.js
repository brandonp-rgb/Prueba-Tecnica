import { useMutation, useQueryClient } from '@tanstack/react-query';
import { registrarPago } from '../api/creditos.api';
import { claves } from './claves';

// Al registrar un pago, los datos del crédito, su estado de cuenta, la tabla
// y el resumen quedan viejos: se invalidan y React Query los vuelve a pedir.
// Así la pantalla se actualiza sola, sin recargar la página.
export const useRegistrarPago = (creditoId) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (pago) => registrarPago(creditoId, pago),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: claves.credito(creditoId) });
      queryClient.invalidateQueries({ queryKey: claves.estadoCuenta(creditoId) });
      queryClient.invalidateQueries({ queryKey: claves.todosLosCreditos });
      queryClient.invalidateQueries({ queryKey: claves.resumen });
    },
  });
};
