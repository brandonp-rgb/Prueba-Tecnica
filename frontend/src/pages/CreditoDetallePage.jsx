import { Link, useParams } from 'react-router-dom';
import MetricCard from '../components/MetricCard';
import StatusBadge from '../components/StatusBadge';
import DataTable from '../components/DataTable';
import ErrorState from '../components/ErrorState';
import Skeleton from '../components/Skeleton';
import PagoForm from '../components/PagoForm';
import { useCredito, useEstadoCuenta } from '../hooks/useCredito';
import { formatearFecha, formatearQuetzales } from '../utils/formato';

const COLUMNAS_PLAN = [
  { clave: 'numero_cuota', titulo: 'Cuota' },
  { clave: 'fecha_vencimiento', titulo: 'Vencimiento', render: (c) => formatearFecha(c.fecha_vencimiento) },
  { clave: 'monto_cuota', titulo: 'Monto', alinear: 'derecha', render: (c) => formatearQuetzales(c.monto_cuota) },
  { clave: 'monto_pagado', titulo: 'Pagado', alinear: 'derecha', render: (c) => formatearQuetzales(c.monto_pagado) },
  { clave: 'pendiente', titulo: 'Pendiente', alinear: 'derecha', render: (c) => formatearQuetzales(c.pendiente) },
  { clave: 'estado', titulo: 'Estado', render: (c) => <StatusBadge estado={c.estado} /> },
];

const ACEPTAN_PAGO = ['ACTIVO', 'MORA'];

const sumarPendiente = (plan) => plan.reduce((total, c) => total + Math.round(c.pendiente * 100), 0) / 100;

export default function CreditoDetallePage() {
  const creditoId = Number(useParams().id);
  const idValido = Number.isInteger(creditoId) && creditoId > 0;

  const credito = useCredito(creditoId);
  const estadoCuenta = useEstadoCuenta(creditoId);

  if (!idValido) {
    return (
      <div className="pagina">
        <Link to="/" className="volver">← Volver a la cartera</Link>
        <ErrorState titulo="La dirección no es válida" error={{ message: 'El ID del crédito debe ser un número.' }} />
      </div>
    );
  }

  if (credito.isError) {
    const noExiste = credito.error.status === 404;
    return (
      <div className="pagina">
        <Link to="/" className="volver">← Volver a la cartera</Link>
        <ErrorState
          titulo={noExiste ? 'Crédito no encontrado' : 'No se pudo cargar el crédito'}
          error={credito.error}
          onReintentar={noExiste ? undefined : credito.refetch}
        />
      </div>
    );
  }

  const c = credito.data;
  const ec = estadoCuenta.data;

  return (
    <div className="pagina">
      <Link to="/" className="volver">← Volver a la cartera</Link>

      <header className="pagina__encabezado">
        {credito.isPending ? (
          <div style={{ width: '50%' }}>
            <Skeleton alto="2rem" />
            <Skeleton alto="1rem" ancho="60%" />
          </div>
        ) : (
          <div>
            <h1>
              Crédito #{c.id} <StatusBadge estado={c.estado} />
            </h1>
            <p className="pagina__subtitulo">
              {c.cliente.nombre} · DPI {c.cliente.dpi} · {formatearQuetzales(c.monto)} a {c.plazo_meses} meses al{' '}
              {c.tasa_anual} % anual · Desembolso {formatearFecha(c.fecha_desembolso)}
            </p>
          </div>
        )}
      </header>

      {estadoCuenta.isError ? (
        <ErrorState titulo="No se pudo cargar el estado de cuenta" error={estadoCuenta.error} onReintentar={estadoCuenta.refetch} />
      ) : (
        <section className="grid-metricas" aria-label="Estado de cuenta">
          <MetricCard
            titulo="Saldo pendiente"
            valor={formatearQuetzales(ec?.saldo_capital_pendiente)}
            detalle={`Para cancelar hoy: ${formatearQuetzales(ec?.saldo_para_cancelar)}`}
            tono="info"
            cargando={estadoCuenta.isPending}
          />
          <MetricCard
            titulo="Próxima cuota"
            valor={ec?.proxima_cuota ? formatearQuetzales(ec.proxima_cuota.pendiente) : 'Sin cuotas pendientes'}
            detalle={
              ec?.proxima_cuota &&
              `Cuota ${ec.proxima_cuota.numero_cuota} · vence ${formatearFecha(ec.proxima_cuota.fecha_vencimiento)}`
            }
            cargando={estadoCuenta.isPending}
          />
          <MetricCard
            titulo="Cuotas vencidas"
            valor={ec?.cuotas_vencidas}
            detalle={
              ec?.cuotas_vencidas > 0
                ? `${formatearQuetzales(ec.monto_vencido)} vencido · ${ec.dias_mora} días de mora`
                : 'Al día'
            }
            tono={ec?.cuotas_vencidas > 0 ? 'critico' : 'bueno'}
            cargando={estadoCuenta.isPending}
          />
          <MetricCard
            titulo="Monto mínimo a pagar"
            valor={formatearQuetzales(ec?.monto_minimo_a_pagar)}
            detalle="Lo vencido + la próxima cuota"
            cargando={estadoCuenta.isPending}
          />
        </section>
      )}

      <div className="grid-detalle">
        <section className="panel">
          <header className="panel__encabezado">
            <h2>Plan de pagos</h2>
            {c && (
              <p className="panel__descripcion">
                {c.plan_pagos.filter((cuota) => cuota.estado === 'PAGADA').length} de {c.plan_pagos.length} cuotas pagadas
              </p>
            )}
          </header>
          <DataTable
            columnas={COLUMNAS_PLAN}
            filas={c?.plan_pagos}
            obtenerClave={(cuota) => cuota.numero_cuota}
            obtenerClaseFila={(cuota) => `fila--${cuota.estado.toLowerCase()}`}
            cargando={credito.isPending}
            mensajeVacio="Este crédito no tiene plan de pagos."
          />
        </section>

        <aside>
          {c && ACEPTAN_PAGO.includes(c.estado) && (
            <PagoForm
              creditoId={creditoId}
              totalPendiente={sumarPendiente(c.plan_pagos)}
              montoSugerido={ec?.monto_minimo_a_pagar ?? 0}
            />
          )}
          {c && !ACEPTAN_PAGO.includes(c.estado) && (
            <div className="panel">
              <p>
                Este crédito está <StatusBadge estado={c.estado} /> y ya no acepta pagos.
              </p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
