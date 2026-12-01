import axios from "axios";

// Usa la dirección configurada y permite ejecutar el proyecto sin un archivo .env.
export const API_URL = (
  import.meta.env.VITE_API_URL?.trim() ||
  "https://proyectoapiservicios.somee.com/api"
).replace(/\/+$/, "");

export const http = axios.create({
  baseURL: API_URL,
  timeout: 15000,

  headers: {
    Accept: "application/json",
  },
});

export interface Respuesta<T> {
  ok: boolean;
  mensaje: string | null;
  valorRetorno: T | null;
}

export function verificarRespuesta<T>(
  datos: Respuesta<T>,
  mensajeError = "La API no pudo completar la operación.",
): Respuesta<T> {
  if (!datos || typeof datos.ok !== "boolean") {
    throw new Error("La API devolvió una respuesta inesperada. Inténtalo nuevamente.");
  }

  if (!datos.ok) {
    const mensaje = typeof datos.mensaje === "string" && datos.mensaje.trim()
      ? datos.mensaje
      : mensajeError;
    throw new Error(mensaje);
  }

  return datos;
}

export function obtenerMensaje(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (!error.response) {
      return error.code === "ECONNABORTED" || error.code === "ETIMEDOUT"
        ? "El servidor tardó demasiado en responder. Consulta la lista antes de repetir una modificación."
        : "No se pudo contactar con la API. Revisa la conexión e intenta nuevamente.";
    }

    const mensaje = error.response.data?.mensaje;
    if (typeof mensaje === "string" && mensaje.trim()) {
      return mensaje;
    }

    if (error.response.status === 401) {
      return "El correo o la contraseña no son correctos.";
    }

    return `La API respondió con un error (${error.response.status}). Inténtalo nuevamente.`;
  }

  return error instanceof Error ? error.message : "Ocurrió un error inesperado.";
}
