import { useEffect, useRef, useState } from "react";
import { obtenerMensaje } from "../../../Shared/http";
import { UsuariosAPI } from "../Services/UsuariosAPI";
import type { NuevoUsuario, Usuario } from "../Services/UsuariosAPI";

export function useUsuarios() {
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [cargando, setCargando] = useState(true);
  const [errorLista, setErrorLista] = useState("");
  const [consulta, setConsulta] = useState(0);
  const [guardando, setGuardando] = useState(false);
  const [errorGuardado, setErrorGuardado] = useState("");
  const [eliminado, setEliminado] = useState(false);
  const [errorEliminacion, setErrorEliminacion] = useState("");
  const [mensaje, setMensaje] = useState("");
  const bloqueo = useRef(false);

  // Carga la lista al entrar y cada vez que cambia el número de consulta.
  useEffect(() => {
    const controlador = new AbortController();

    async function CargarUsuarios() {
      try {
        const datos = await UsuariosAPI.Listar(controlador.signal);
        if (!controlador.signal.aborted) setUsuarios(datos);
      } catch (error) {
        if (!controlador.signal.aborted) {
          setUsuarios([]);
          setErrorLista(obtenerMensaje(error));
        }
      } finally {
        if (!controlador.signal.aborted) setCargando(false);
      }
    }

    void CargarUsuarios();
    // Cancela la consulta anterior al recargar o salir de la pantalla.
    return () => controlador.abort();
  }, [consulta]);

  function Recargar() {
    setCargando(true);
    setErrorLista("");
    setConsulta((numero) => numero + 1);
  }

  function LimpiarMensajes() {
    setErrorGuardado("");
    setErrorEliminacion("");
    setMensaje("");
  }

  async function Ejecutar(
    operacion: () => Promise<string>,
    cambiarCargando: (valor: boolean) => void,
    cambiarError: (mensaje: string) => void,
  ) {
    if (bloqueo.current) return false;

    bloqueo.current = true;
    LimpiarMensajes();
    cambiarCargando(true);

    try {
      setMensaje(await operacion());
      // Actualiza la lista solo después de que la API acepta la operación.
      Recargar();
      return true;
    } catch (error) {
      cambiarError(obtenerMensaje(error));
      return false;
    } finally {
      bloqueo.current = false;
      cambiarCargando(false);
    }
  }

  function Crear(usuario: NuevoUsuario) {
    return Ejecutar(() => UsuariosAPI.Crear(usuario), setGuardando, setErrorGuardado);
  }

  function Actualizar(idUsuario: number, usuario: NuevoUsuario) {
    return Ejecutar(
      () => UsuariosAPI.Actualizar(idUsuario, usuario),
      setGuardando,
      setErrorGuardado,
    );
  }

  function Eliminar(IdUsuario: number) {
    return Ejecutar(() => UsuariosAPI.Eliminar(IdUsuario), setEliminado, setErrorEliminacion);
  }

  return {
    usuarios,
    cargando,
    errorLista,
    Recargar,
    guardando,
    errorGuardado,
    setErrorGuardado,
    Crear,
    Actualizar,
    eliminado,
    errorEliminacion,
    setErrorEliminacion,
    Eliminar,
    mensaje,
    LimpiarMensajes,
  };
}
