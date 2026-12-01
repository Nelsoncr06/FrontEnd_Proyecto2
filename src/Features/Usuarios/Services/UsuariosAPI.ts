import { http, verificarRespuesta } from "../../../Shared/http";
import type { Respuesta } from "../../../Shared/http";

// Campos de usuario que utiliza el listado, el detalle y la edición.
export interface Usuario {
  idUsuario: number;
  nombre: string | null;
  apellido1: string | null;
  apellido2: string | null;
  correo: string | null;
  telefono: string | null;
  nombreRol: string | null;
  idRol: number | null;
  fechaNac: string | null;
  genero: string | null;
  direccion: string | null;
  fechaCreacion: string | null;
}

// Datos que la API recibe al crear o actualizar una persona.
export interface NuevoUsuario {
  nombre: string;
  apellido1: string;
  apellido2: string;
  correo: string;
  contrasena: string;
  fechaNac: string;
  genero: string;
  telefono: string;
  direccion: string;
  idRol: number;
}

function textoONulo(valor: unknown): string | null {
  return typeof valor === "string" ? valor : null;
}

// Conserva únicamente los campos que usa la interfaz.
function mapearUsuario(usuario: Usuario): Usuario {
  if (!usuario || !Number.isSafeInteger(usuario.idUsuario) || usuario.idUsuario < 1) {
    throw new Error("La API no devolvió datos válidos del usuario.");
  }

  return {
    idUsuario: usuario.idUsuario,
    nombre: textoONulo(usuario.nombre),
    apellido1: textoONulo(usuario.apellido1),
    apellido2: textoONulo(usuario.apellido2),
    correo: textoONulo(usuario.correo),
    telefono: textoONulo(usuario.telefono),
    nombreRol: textoONulo(usuario.nombreRol),
    idRol: typeof usuario.idRol === "number" ? usuario.idRol : null,
    fechaNac: textoONulo(usuario.fechaNac),
    genero: textoONulo(usuario.genero),
    direccion: textoONulo(usuario.direccion),
    fechaCreacion: textoONulo(usuario.fechaCreacion),
  };
}

export const UsuariosAPI = {
  // El GET usa la URL base configurada en el cliente HTTP compartido.
  async Listar(signal?: AbortSignal): Promise<Usuario[]> {
    const { data } = await http.get<Respuesta<Usuario[]>>("/Usuarios", { signal });
    const resultado = verificarRespuesta(data, "No se pudo consultar los usuarios.");

    if (!Array.isArray(resultado.valorRetorno)) {
      throw new Error("La API no devolvió una lista de usuarios.");
    }

    return resultado.valorRetorno.map(mapearUsuario);
  },

  async ObtenerPorId(idUsuario: number, signal?: AbortSignal): Promise<Usuario> {
    const { data } = await http.post<Respuesta<Usuario>>(
      "/Usuarios/ObtenerUsuarioPorId",
      { idUsuario },
      { signal },
    );
    const resultado = verificarRespuesta(data, "No se pudo consultar el usuario.");
    if (!resultado.valorRetorno) {
      throw new Error("No se encontró el usuario solicitado.");
    }

    const usuario = mapearUsuario(resultado.valorRetorno);
    if (usuario.idUsuario !== idUsuario) {
      throw new Error("La API devolvió un usuario distinto al solicitado.");
    }

    // En la API del Proyecto 2, la consulta por ID puede devolver registros inactivos.
    const activos = await UsuariosAPI.Listar(signal);
    if (!activos.some((activo) => activo.idUsuario === idUsuario)) {
      throw new Error("El usuario no está activo o no existe.");
    }

    return usuario;
  },

  async Eliminar(IdUsuario: number): Promise<string> {
    const { data } = await http.delete<Respuesta<null>>("/usuarios", {
      data: { IdUsuario },
    });
    return verificarRespuesta(data, "No se pudo eliminar el usuario.").mensaje ||
      "El usuario se eliminó correctamente.";
  },

  // Envía los datos al servidor y comprueba si el alta fue aceptada.
  async Crear(usuario: NuevoUsuario): Promise<string> {
    const { data } = await http.post<Respuesta<null>>("/Usuarios", usuario);
    return verificarRespuesta(data, "No se pudo crear el usuario.").mensaje ||
      "El usuario se creó correctamente.";
  },

  async Actualizar(idUsuario: number, usuario: NuevoUsuario): Promise<string> {
    const { data } = await http.put<Respuesta<null>>("/Usuarios", {
      ...usuario,
      idUsuario,
    });
    return verificarRespuesta(data, "No se pudo actualizar el usuario.").mensaje ||
      "El usuario se actualizó correctamente.";
  },
};
