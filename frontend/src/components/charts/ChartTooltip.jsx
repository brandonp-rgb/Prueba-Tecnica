// Tooltip propio para las gráficas: fondo neutro y texto con formato
export default function ChartTooltip({ active, payload, titulo, lineas }) {
  if (!active || !payload?.length) return null;
  const dato = payload[0].payload;
  return (
    <div className="chart-tooltip">
      <p className="chart-tooltip__titulo">{titulo(dato)}</p>
      {lineas(dato).map(([etiqueta, valor]) => (
        <p key={etiqueta} className="chart-tooltip__linea">
          <span>{etiqueta}</span>
          <strong>{valor}</strong>
        </p>
      ))}
    </div>
  );
}
