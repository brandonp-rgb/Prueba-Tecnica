import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import App from './App';
import './index.css';

// La caché de React Query es el "estado global" de los datos del servidor.
// El estado de la tabla (página, orden, filtros) vive en la URL.
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000, // durante 30 s los datos se consideran frescos
      // No reintentar errores 4xx (ej. crédito no existe); sí reintentar 1 vez los de red/servidor
      retry: (intentos, error) => !(error.status >= 400 && error.status < 500) && intentos < 1,
    },
  },
});

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </React.StrictMode>
);
