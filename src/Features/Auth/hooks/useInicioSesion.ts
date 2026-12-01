import { useRef, useState } from "react";
import { obtenerMensaje } from "../../../Shared/http";
import { AuthAPI } from "../services/AuthAPI";
import type { Usuariosesion } from "../services/AuthAPI";

const CLAVE_SESION = "uisil.sesion";

function LeerSesion(): Usuariosesion | null {
  try {
    const sesion = JSON.parse(sessionStorage.getItem(CLAVE_SESION) ?? "null");
    if (!sesion || !Number.isSafeInteger(sesion.idUsuario) || sesion.idUsuario < 1) {
      return null;
    }

    return {
      idUsuario: sesion.idUsuario,
      correo: typeof sesion.correo === "string" ? sesion.correo : null,
      nombreCompleto: typeof sesion.nombreCompleto === "string" ? sesion.nombreCompleto : null,
    };
  } catch {
    return null;
  }
}

export function useInicioSesion() {
  const [usuario, setusuario] = useState<Usuariosesion | null>(LeerSesion);
  const [cargando, setcargando] = useState(false);
  const [error, seterror] = useState("");
  const bloqueo = useRef(false);

  async function Iniciar(correo: string, contrasena: string) {
    if (bloqueo.current) return;

    bloqueo.current = true;
    seterror("");
    setusuario(null);
    setcargando(true);
    try {
      const datos = await AuthAPI.IniciarSesion(correo, contrasena);

      try {
        sessionStorage.setItem(CLAVE_SESION, JSON.stringify(datos));
      } catch {
        // La sesión en memoria sigue disponible si el navegador bloquea el almacenamiento.
      }

      setusuario(datos);
    } catch (error) {
      seterror(obtenerMensaje(error));
    } finally {
      bloqueo.current = false;
      setcargando(false);
    }
  }

  function CerrarSesion() {
    try {
      sessionStorage.removeItem(CLAVE_SESION);
    } catch {
      // El cierre de sesión en memoria funciona igualmente.
    }

    setusuario(null);
    seterror("");
  }

  return { usuario, error, Iniciar, CerrarSesion, cargando };
}
