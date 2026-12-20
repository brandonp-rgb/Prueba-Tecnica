import { z } from 'zod';
import { formatearQuetzales } from './formato.js';

// Reglas del formulario de pago. Se arma con el máximo que se puede pagar.
// (El backend vuelve a validar todo: esto es para avisar rápido al usuario.)
export const crearEsquemaPago = (maximo) =>
  z.object({
    monto: z
      .string()
      .trim()
      .min(1, 'Escribe el monto a pagar')
      .regex(/^\d+(\.\d{1,2})?$/, 'Usa un número con máximo 2 decimales, sin comas (ej. 945.60)')
      .transform(Number)
      .refine((monto) => monto > 0, 'El monto debe ser mayor a 0')
      .refine((monto) => monto <= maximo, `El monto no puede pasar de lo pendiente (${formatearQuetzales(maximo)})`),
    tipo: z.enum(['CUOTA', 'ABONO'], { error: 'Elige el tipo de pago' }),
  });
