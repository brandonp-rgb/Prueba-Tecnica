import { Link, Route, Routes } from 'react-router-dom';
import ResumenPage from './pages/ResumenPage';
import CreditoDetallePage from './pages/CreditoDetallePage';
import NotFoundPage from './pages/NotFoundPage';

export default function App() {
  return (
    <>
      <header className="barra">
        <Link to="/" className="barra__marca">
          Somos Crédito <span>· Cartera</span>
        </Link>
      </header>
      <main className="contenido">
        <Routes>
          <Route path="/" element={<ResumenPage />} />
          <Route path="/credito/:id" element={<CreditoDetallePage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
    </>
  );
}
