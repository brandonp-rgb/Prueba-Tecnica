import { ESTADOS } from '../utils/estados';

// Etiqueta de estado: color + texto (el color nunca va solo)
export default function StatusBadge({ estado }) {
  const info = ESTADOS[estado] ?? { etiqueta: estado, tono: 'neutro' };
  return (
    <span className={`badge badge--${info.tono}`}>
      <span className="badge__punto" aria-hidden="true" />
      {info.etiqueta}
    </span>
  );
}
