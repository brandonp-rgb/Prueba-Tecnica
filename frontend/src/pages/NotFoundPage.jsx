import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="pagina">
      <h1>Página no encontrada</h1>
      <p>
        <Link to="/">← Volver a la cartera</Link>
      </p>
    </div>
  );
}
