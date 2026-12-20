// Cliente HTTP único. Todas las llamadas al backend pasan por aquí.
import axios from 'axios';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  timeout: 15000,
});

// Convierte cualquier error en un Error con un mensaje que se pueda mostrar al usuario
const mensajeDeError = (error) => {
  const mensajeBackend = error.response?.data?.message;
  if (mensajeBackend) return mensajeBackend;
  if (error.code === 'ECONNABORTED') return 'La API tardó demasiado en responder. Intenta de nuevo.';
  if (!error.response) return 'No se pudo conectar con la API. Revisa que el backend esté corriendo.';
  return `Error inesperado (${error.response.status}).`;
};

api.interceptors.response.use(
  (respuesta) => respuesta.data, // el backend responde { success, data, ... }
  (error) => {
    const err = new Error(mensajeDeError(error));
    err.status = error.response?.status;
    err.detalles = error.response?.data?.details;
    return Promise.reject(err);
  }
);
