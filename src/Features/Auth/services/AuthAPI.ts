import { http, verificarRespuesta } from "../../../Shared/http";
import type { Respuesta } from "../../../Shared/http";
import { UsuariosAPI } from "../../Usuarios/Services/UsuariosAPI";

export interface Usuariosesion {
  idUsuario: number;
  correo: string | null;
  nombreCompleto: string | null;
}

export const AuthAPI = {
  async IniciarSesion(
    Correo: string,
    Contrasena: string,
  ): Promise<Usuariosesion> {
    const { data } = await http.post<Respuesta<Usuariosesion>>("/InicioSesion", {
      Correo,
      Contrasena,
    });

    const { valorRetorno: usuario } = verificarRespuesta(
      data,
      "El correo o la contraseña no son válidos",
    );

    if (!usuario || !Number.isSafeInteger(usuario.idUsuario) || usuario.idUsuario < 1) {
      throw new Error("La API no devolvió los datos del usuario");
    }

    // La lista activa también debe contener el ID devuelto por el inicio de sesión.
    const activos = await UsuariosAPI.Listar();
    if (!activos.some((activo) => activo.idUsuario === usuario.idUsuario)) {
      throw new Error("La cuenta está inactiva o fue eliminada. No se puede iniciar sesión.");
    }

    return {
      idUsuario: usuario.idUsuario,
      correo: typeof usuario.correo === "string" ? usuario.correo : null,
      nombreCompleto: typeof usuario.nombreCompleto === "string" ? usuario.nombreCompleto : null,
    };
  },
};
