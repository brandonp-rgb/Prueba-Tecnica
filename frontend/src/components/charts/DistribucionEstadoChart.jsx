import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import ChartTooltip from './ChartTooltip';
import { ESTADOS } from '../../utils/estados';
import { formatearQuetzales } from '../../utils/formato';

// Cantidad de créditos por estado. Barras (no dona): las cantidades se comparan
// mejor por altura que por ángulo. Cada barra lleva el color de su estado y su
// nombre en el eje, así el color no es la única pista.
export default function DistribucionEstadoChart({ datos }) {
  const filas = datos.map((d) => ({ ...d, etiqueta: ESTADOS[d.estado].etiqueta }));

  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={filas} margin={{ top: 24, right: 8, left: -16, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="#ececec" />
        <XAxis dataKey="etiqueta" tickLine={false} axisLine={{ stroke: '#d4d4d4' }} tick={{ fill: '#555', fontSize: 13 }} />
        <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: '#777', fontSize: 12 }} />
        <Tooltip
          cursor={{ fill: 'rgba(0,0,0,0.04)' }}
          content={
            <ChartTooltip
              titulo={(d) => d.etiqueta}
              lineas={(d) => [
                ['Créditos', d.cantidad],
                ['Monto', formatearQuetzales(d.monto)],
              ]}
            />
          }
        />
        <Bar dataKey="cantidad" maxBarSize={56} radius={[4, 4, 0, 0]} isAnimationActive={false}>
          {filas.map((d) => (
            <Cell key={d.estado} fill={ESTADOS[d.estado].color} />
          ))}
          <LabelList dataKey="cantidad" position="top" fill="#333" fontSize={13} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
