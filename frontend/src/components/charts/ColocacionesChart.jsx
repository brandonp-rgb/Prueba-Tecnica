import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import ChartTooltip from './ChartTooltip';
import { formatearMes, formatearQuetzales, formatearQuetzalesCorto } from '../../utils/formato';

const COLOR_COLOCACIONES = '#6a4ce2'; // distinto a los colores de estado para no confundirlos

// Monto desembolsado por mes en los últimos 6 meses
export default function ColocacionesChart({ datos }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={datos} margin={{ top: 24, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="#ececec" />
        <XAxis
          dataKey="mes"
          tickFormatter={formatearMes}
          tickLine={false}
          axisLine={{ stroke: '#d4d4d4' }}
          tick={{ fill: '#555', fontSize: 13 }}
        />
        <YAxis
          tickFormatter={formatearQuetzalesCorto}
          tickLine={false}
          axisLine={false}
          width={64}
          tick={{ fill: '#777', fontSize: 12 }}
        />
        <Tooltip
          cursor={{ fill: 'rgba(0,0,0,0.04)' }}
          content={
            <ChartTooltip
              titulo={(d) => formatearMes(d.mes)}
              lineas={(d) => [
                ['Desembolsado', formatearQuetzales(d.monto)],
                ['Créditos', d.cantidad],
              ]}
            />
          }
        />
        <Bar dataKey="monto" fill={COLOR_COLOCACIONES} maxBarSize={48} radius={[4, 4, 0, 0]} isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  );
}
