import { useRef, useState } from 'react';
import { useRegistrarPago } from '../hooks/useRegistrarPago';
import { formatearQuetzales } from '../utils/formato';
import { crearEsquemaPago } from '../utils/validacionPago';

const TIPOS = [
  { valor: 'CUOTA', etiqueta: 'Cuota' },
  { valor: 'ABONO', etiqueta: 'Abono' },
];

const nuevaLlave = () => crypto.randomUUID();

export default function PagoForm({ creditoId, totalPendiente, montoSugerido }) {
  const [valores, setValores] = useState({ monto: '', tipo: 'CUOTA' });
  const [errores, setErrores] = useState({});
  const [pagoRegistrado, setPagoRegistrado] = useState(null);
  const pago = useRegistrarPago(creditoId);

  // Llave de idempotencia: la misma mientras se reintenta el mismo pago,
  // una nueva después de un pago exitoso. Evita cobrar dos veces por un doble envío.
  const llave = useRef(nuevaLlave());

  const cambiar = (campo) => (evento) => {
    setValores((actual) => ({ ...actual, [campo]: evento.target.value }));
    setErrores((actual) => ({ ...actual, [campo]: undefined }));
    setPagoRegistrado(null);
  };

  const enviar = (evento) => {
    evento.preventDefault();
    const resultado = crearEsquemaPago(totalPendiente).safeParse(valores);

    if (!resultado.success) {
      const porCampo = {};
      for (const problema of resultado.error.issues) porCampo[problema.path[0]] ??= problema.message;
      setErrores(porCampo);
      return;
    }

    pago.mutate(
      { ...resultado.data, idempotency_key: llave.current },
      {
        onSuccess: (respuesta) => {
          setPagoRegistrado(respuesta);
          setValores({ monto: '', tipo: valores.tipo });
          llave.current = nuevaLlave();
        },
      }
    );
  };

  return (
    <form className="panel pago-form" onSubmit={enviar} noValidate>
      <header className="panel__encabezado">
        <h2>Registrar pago</h2>
        <p className="panel__descripcion">Pendiente total del plan: {formatearQuetzales(totalPendiente)}</p>
      </header>

      <div className="pago-form__campos">
        <label className="campo">
          <span className="campo__etiqueta">Monto (Q)</span>
          <input
            type="text"
            inputMode="decimal"
            placeholder="0.00"
            value={valores.monto}
            onChange={cambiar('monto')}
            aria-invalid={Boolean(errores.monto)}
            aria-describedby="error-monto"
            disabled={pago.isPending}
          />
          {errores.monto && (
            <span id="error-monto" className="campo__error">
              {errores.monto}
            </span>
          )}
          {montoSugerido > 0 && (
            <button
              type="button"
              className="enlace"
              onClick={() => cambiar('monto')({ target: { value: montoSugerido.toFixed(2) } })}
              disabled={pago.isPending}
            >
              Usar monto mínimo ({formatearQuetzales(montoSugerido)})
            </button>
          )}
        </label>

        <label className="campo">
          <span className="campo__etiqueta">Tipo</span>
          <select value={valores.tipo} onChange={cambiar('tipo')} disabled={pago.isPending}>
            {TIPOS.map((tipo) => (
              <option key={tipo.valor} value={tipo.valor}>
                {tipo.etiqueta}
              </option>
            ))}
          </select>
          {errores.tipo && <span className="campo__error">{errores.tipo}</span>}
        </label>

        <button type="submit" className="boton boton--primario" disabled={pago.isPending}>
          {pago.isPending ? 'Registrando…' : 'Confirmar pago'}
        </button>
      </div>

      {pago.isError && (
        <p className="aviso aviso--error" role="alert">
          No se registró el pago: {pago.error.message}
        </p>
      )}
      {pagoRegistrado && (
        <p className="aviso aviso--exito" role="status">
          Pago de {formatearQuetzales(pagoRegistrado.pago.monto)} registrado. Saldo pendiente:{' '}
          {formatearQuetzales(pagoRegistrado.credito.saldo_pendiente)}
          {pagoRegistrado.credito.estado === 'CANCELADO' && ' — el crédito quedó cancelado.'}
        </p>
      )}
    </form>
  );
}
