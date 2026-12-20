import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import MetricCard from '../components/MetricCard';
import StatusBadge from '../components/StatusBadge';
import DataTable from '../components/DataTable';
import ChartCard from '../components/ChartCard';
import ErrorState from '../components/ErrorState';
import DistribucionEstadoChart from '../components/charts/DistribucionEstadoChart';
import ColocacionesChart from '../components/charts/ColocacionesChart';
import { useResumen } from '../hooks/useResumen';
import { useCreditos } from '../hooks/useCreditos';
import { useDebounce } from '../hooks/useDebounce';
import { ESTADOS, ESTADOS_CREDITO } from '../utils/estados';
import { formatearPorcentaje, formatearQuetzales } from '../utils/formato';

const POR_PAGINA = 10;

const COLUMNAS = [
  { clave: 'id', titulo: 'ID', ordenable: true, render: (c) => `#${c.id}` },
  { clave: 'cliente', titulo: 'Cliente', ordenable: true, render: (c) => c.cliente_nombre },
  { clave: 'monto', titulo: 'Monto', ordenable: true, alinear: 'derecha', render: (c) => formatearQuetzales(c.monto) },
  { clave: 'cuota', titulo: 'Cuota', ordenable: true, alinear: 'derecha', render: (c) => formatearQuetzales(c.cuota_mensual) },
  { clave: 'estado', titulo: 'Estado', ordenable: true, render: (c) => <StatusBadge estado={c.estado} /> },
  {
    clave: 'dias_mora',
    titulo: 'Días de mora',
    ordenable: true,
    alinear: 'derecha',
    render: (c) => (c.dias_mora > 0 ? <span className="texto-critico">{c.dias_mora} días</span> : '—'),
  },
];

// Lee de la URL el estado de la tabla (página, orden, filtros)
const leerFiltros = (params) => ({
  page: Number(params.get('page')) || 1,
  limit: POR_PAGINA,
  sort: params.get('sort') || 'id',
  order: params.get('order') || 'desc',
  estado: params.get('estado') || undefined,
  q: params.get('q') || undefined,
});

export default function ResumenPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const filtros = leerFiltros(params);

  const resumen = useResumen();
  const creditos = useCreditos(filtros);

  // Cambia parámetros de la URL; null borra el parámetro
  const actualizarFiltros = (cambios, opciones) =>
    setParams((anteriores) => {
      const nuevos = new URLSearchParams(anteriores);
      Object.entries(cambios).forEach(([clave, valor]) =>
        valor === null || valor === '' ? nuevos.delete(clave) : nuevos.set(clave, String(valor))
      );
      return nuevos;
    }, opciones);

  // Búsqueda con debounce: la URL (y la petición) cambia 400 ms después de la última tecla
  const [texto, setTexto] = useState(filtros.q ?? '');
  const busqueda = useDebounce(texto.trim(), 400);
  useEffect(() => {
    if (busqueda !== (params.get('q') ?? '')) {
      actualizarFiltros({ q: busqueda || null, page: null }, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busqueda]);

  const metricas = resumen.data?.metricas;

  return (
    <div className="pagina">
      <header className="pagina__encabezado">
        <div>
          <h1>Resumen de cartera</h1>
          <p className="pagina__subtitulo">Se actualiza automáticamente cada minuto.</p>
        </div>
      </header>

      {resumen.isError ? (
        <ErrorState titulo="No se pudo cargar el resumen" error={resumen.error} onReintentar={resumen.refetch} />
      ) : (
        <section className="grid-metricas" aria-label="Métricas de la cartera">
          <MetricCard
            titulo="Créditos activos"
            valor={metricas?.creditos_activos}
            detalle={`${metricas?.creditos_vigentes ?? 0} vigentes (activos + en mora)`}
            tono="bueno"
            cargando={resumen.isPending}
          />
          <MetricCard
            titulo="Monto total colocado"
            valor={formatearQuetzales(metricas?.monto_total_colocado)}
            detalle="Sin créditos anulados"
            tono="info"
            cargando={resumen.isPending}
          />
          <MetricCard
            titulo="Créditos en mora"
            valor={metricas?.creditos_en_mora}
            detalle="Con al menos una cuota vencida"
            tono="critico"
            cargando={resumen.isPending}
          />
          <MetricCard
            titulo="% de mora"
            valor={formatearPorcentaje(metricas?.porcentaje_mora)}
            detalle="Créditos en mora ÷ créditos vigentes"
            tono="critico"
            cargando={resumen.isPending}
          />
        </section>
      )}

      <div className="grid-graficas">
        <ChartCard
          titulo="Créditos por estado"
          descripcion="Cantidad de créditos en cada estado"
          cargando={resumen.isPending}
          error={resumen.error}
          vacio={resumen.data?.distribucion_estado.every((d) => d.cantidad === 0)}
        >
          {resumen.data && <DistribucionEstadoChart datos={resumen.data.distribucion_estado} />}
        </ChartCard>
        <ChartCard
          titulo="Colocaciones de los últimos 6 meses"
          descripcion="Monto desembolsado por mes"
          cargando={resumen.isPending}
          error={resumen.error}
          vacio={resumen.data?.colocaciones_mensuales.every((d) => d.cantidad === 0)}
        >
          {resumen.data && <ColocacionesChart datos={resumen.data.colocaciones_mensuales} />}
        </ChartCard>
      </div>

      <section className="panel">
        <header className="panel__encabezado panel__encabezado--fila">
          <h2>Créditos</h2>
          <div className="filtros">
            <label className="campo campo--en-linea">
              <span className="sr-only">Buscar por cliente o ID</span>
              <input
                type="search"
                placeholder="Buscar por cliente o ID…"
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
              />
            </label>
            <label className="campo campo--en-linea">
              <span className="sr-only">Filtrar por estado</span>
              <select
                value={filtros.estado ?? ''}
                onChange={(e) => actualizarFiltros({ estado: e.target.value || null, page: null })}
              >
                <option value="">Todos los estados</option>
                {ESTADOS_CREDITO.map((estado) => (
                  <option key={estado} value={estado}>
                    {ESTADOS[estado].etiqueta}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </header>

        {creditos.isError ? (
          <ErrorState titulo="No se pudo cargar la tabla" error={creditos.error} onReintentar={creditos.refetch} />
        ) : (
          <DataTable
            columnas={COLUMNAS}
            filas={creditos.data?.items}
            cargando={creditos.isPending}
            actualizando={creditos.isPlaceholderData}
            mensajeVacio={filtros.q || filtros.estado ? 'Ningún crédito coincide con la búsqueda.' : 'Todavía no hay créditos.'}
            orden={{ campo: filtros.sort, direccion: filtros.order }}
            onOrdenar={({ campo, direccion }) => actualizarFiltros({ sort: campo, order: direccion, page: null })}
            paginacion={creditos.data?.paginacion}
            onCambiarPagina={(page) => actualizarFiltros({ page })}
            onFilaClick={(credito) => navigate(`/credito/${credito.id}`)}
          />
        )}
      </section>
    </div>
  );
}
