import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { obtenerMensaje } from "../../../Shared/http";
import { DetalleUsuario } from "../Components/DetalleUsuario";
import { FormularioUsuario } from "../Components/FormularioUsuario";
import { useUsuarios } from "../Hooks/useUsuarios";
import { UsuariosAPI } from "../Services/UsuariosAPI";
import type { NuevoUsuario, Usuario } from "../Services/UsuariosAPI";
import { ConfirmarEliminarUsuario } from "../Components/ConfirmarEliminarUsuario";
import "./Usuarios.css";

export function UsuarioPage() {
  const mantenimiento = useUsuarios();
  const [formulario, setFormulario] = useState<"crear" | Usuario | null>(null);
  const [usuarioEliminar, setUsuarioEliminar] = useState<Usuario | null>(null);
  const [detalle, setDetalle] = useState<Usuario | null>(null);
  const [consultando, setConsultando] = useState(false);
  const [errorConsulta, setErrorConsulta] = useState("");
  const consultaActiva = useRef<AbortController | null>(null);
  const seccionFormulario = useRef<HTMLDivElement>(null);
  const ocupado = mantenimiento.guardando || mantenimiento.eliminado || consultando;
  const accionesBloqueadas = ocupado || formulario !== null || usuarioEliminar !== null;

  const roles = new Map<number, string>();
  for (const usuario of mantenimiento.usuarios) {
    const id = usuario.idRol;
    if (id !== null && Number.isSafeInteger(id) && id > 0) {
      roles.set(id, usuario.nombreRol || roles.get(id) || `Rol ${id}`);
    }
  }

  useEffect(() => () => consultaActiva.current?.abort(), []);

  useEffect(() => {
    if (formulario) {
      seccionFormulario.current?.scrollIntoView({ block: "start" });
    }
  }, [formulario]);

  function AbrirFormulario(usuario?: Usuario) {
    mantenimiento.LimpiarMensajes();
    setDetalle(null);
    setErrorConsulta("");
    setFormulario(usuario ?? "crear");
  }

  async function GuardarUsuario(usuario: NuevoUsuario) {
    if (!formulario) return;

    const guardado = formulario === "crear"
      ? await mantenimiento.Crear(usuario)
      : await mantenimiento.Actualizar(formulario.idUsuario, usuario);

    if (guardado) {
      setFormulario(null);
    }
  }

  async function ConsultarUsuario(idUsuario: number, editar = false) {
    if (accionesBloqueadas || consultaActiva.current) return;

    const controlador = new AbortController();
    consultaActiva.current = controlador;
    mantenimiento.LimpiarMensajes();
    setConsultando(true);
    setErrorConsulta("");
    setDetalle(null);

    try {
      const usuario = await UsuariosAPI.ObtenerPorId(idUsuario, controlador.signal);
      if (!controlador.signal.aborted) {
        if (editar) {
          AbrirFormulario(usuario);
        } else {
          setDetalle(usuario);
        }
      }
    } catch (error) {
      if (!controlador.signal.aborted) {
        setErrorConsulta(obtenerMensaje(error));
      }
    } finally {
      if (!controlador.signal.aborted) {
        consultaActiva.current = null;
        setConsultando(false);
      }
    }
  }

  function BuscarUsuario(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (accionesBloqueadas) return;

    const id = Number(new FormData(evento.currentTarget).get("idUsuario"));
    if (!Number.isSafeInteger(id) || id < 1 || id > 2147483647) {
      setDetalle(null);
      setErrorConsulta("Ingresa un identificador entero positivo válido.");
      return;
    }

    void ConsultarUsuario(id);
  }

  function SeleccionarUsuarioAEliminar(usuario: Usuario) {
    mantenimiento.LimpiarMensajes();
    setErrorConsulta("");
    setUsuarioEliminar(usuario);
  }

  async function EliminarUsuario() {
    if (!usuarioEliminar) return;

    const eliminado = await mantenimiento.Eliminar(usuarioEliminar.idUsuario);
    if (eliminado) {
      if (detalle?.idUsuario === usuarioEliminar.idUsuario) {
        setDetalle(null);
      }
      setUsuarioEliminar(null);
    }
  }

  return (
    <>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <h1 className="mb-0">Mantenimiento de usuarios</h1>

        {!formulario && (
          <button
            className="btn btn-success"
            type="button"
            disabled={accionesBloqueadas}
            onClick={() => AbrirFormulario()}
          >
            Crear usuario
          </button>
        )}
      </div>

      {mantenimiento.mensaje && (
        <div className="alert alert-success" role="status">
          {mantenimiento.mensaje}
        </div>
      )}

      <section className="usuarios-busqueda mb-4" aria-labelledby="titulo-busqueda">
        <h2 id="titulo-busqueda" className="h6 mb-0">
          Consultar por identificador
        </h2>
        <form className="d-flex gap-2 align-items-end" onSubmit={BuscarUsuario}>
          <div>
            <label htmlFor="buscar-id" className="form-label small mb-1">
              ID del usuario
            </label>
            <input
              id="buscar-id"
              name="idUsuario"
              className="form-control"
              type="number"
              min={1}
              max={2147483647}
              step={1}
              required
              disabled={accionesBloqueadas}
            />
          </div>
          <button
            className="btn btn-outline-success"
            type="submit"
            disabled={accionesBloqueadas}
          >
            {consultando ? "Consultando…" : "Consultar"}
          </button>
        </form>
      </section>

      {consultando && (
        <p className="text-secondary" role="status">
          Consultando usuario…
        </p>
      )}

      {errorConsulta && (
        <div className="alert alert-danger" role="alert">
          {errorConsulta}
        </div>
      )}

      {detalle && (
        <DetalleUsuario
          usuario={detalle}
          ocupado={accionesBloqueadas}
          cerrar={() => setDetalle(null)}
          editar={() => AbrirFormulario(detalle)}
          eliminar={() => SeleccionarUsuarioAEliminar(detalle)}
        />
      )}

      <div ref={seccionFormulario} className="usuarios-formulario">
        {formulario && (
          <FormularioUsuario
            key={formulario === "crear" ? "crear" : formulario.idUsuario}
            usuario={formulario === "crear" ? undefined : formulario}
            roles={Array.from(roles, ([id, nombre]) => ({ id, nombre }))}
            guardando={mantenimiento.guardando}
            error={mantenimiento.errorGuardado}
            guardar={GuardarUsuario}
            cancelar={() => {
              setFormulario(null);
              mantenimiento.LimpiarMensajes();
            }}
          />
        )}
      </div>

      {usuarioEliminar && (
        <ConfirmarEliminarUsuario
          usuario={usuarioEliminar}
          eliminando={mantenimiento.eliminado}
          error={mantenimiento.errorEliminacion}
          confirmar={EliminarUsuario}
          cancelar={() => {
            setUsuarioEliminar(null);
            mantenimiento.LimpiarMensajes();
          }}
        />
      )}

      <section
        className="card rounded-4"
        aria-labelledby="titulo-lista"
        aria-busy={mantenimiento.cargando}
      >
        <div className="card card-body p-4">
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
            <div>
              <h2 id="titulo-lista" className="h5 mb-1">
                Usuarios registrados
              </h2>
              {!mantenimiento.cargando && !mantenimiento.errorLista && (
                <span className="text-secondary small">
                  {mantenimiento.usuarios.length} registros
                </span>
              )}
            </div>
            <button
              className="btn btn-outline-secondary btn-sm"
              type="button"
              disabled={mantenimiento.cargando || ocupado}
              onClick={mantenimiento.Recargar}
            >
              Actualizar lista
            </button>
          </div>

          {mantenimiento.cargando && <span role="status">Cargando usuarios...</span>}
          {mantenimiento.errorLista && (
            <div className="alert alert-danger mb-0 d-flex flex-wrap align-items-center gap-2">
              <span role="alert">{mantenimiento.errorLista}</span>

              <button
                className="btn btn-outline-danger"
                type="button"
                disabled={ocupado}
                onClick={mantenimiento.Recargar}
              >
                Reintentar
              </button>
            </div>
          )}

          {!mantenimiento.cargando &&
            !mantenimiento.errorLista &&
            (mantenimiento.usuarios.length === 0 ? (
              <span className="text-secondary mb-0">
                No hay usuarios registrados
              </span>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <thead>
                    <tr>
                      <th scope="col">ID</th>
                      <th scope="col">Nombre Completo</th>
                      <th scope="col">Correo Electrónico</th>
                      <th scope="col">Teléfono</th>
                      <th scope="col">Rol</th>
                      <th scope="col">Acciones</th>
                    </tr>
                  </thead>

                  <tbody>
                    {mantenimiento.usuarios.map((usuario) => (
                      <tr key={usuario.idUsuario}>
                        <td>{usuario.idUsuario}</td>

                        <td>
                          {[
                            usuario.nombre,
                            usuario.apellido1,
                            usuario.apellido2,
                          ]
                            .filter(Boolean)
                            .join(" ") || "-"}
                        </td>

                        <td>{usuario.correo}</td>
                        <td>{usuario.telefono}</td>
                        <td>
                          {(usuario.nombreRol || usuario.idRol !== null) && (
                            <span className="usuarios-rol">
                              {usuario.nombreRol || `Rol ${usuario.idRol}`}
                            </span>
                          )}
                        </td>
                        <td>
                          <div className="d-flex gap-2">
                            <button
                              className="btn btn-outline-secondary btn-sm"
                              type="button"
                              aria-label={`Ver usuario ${usuario.idUsuario}`}
                              disabled={accionesBloqueadas}
                              onClick={() => void ConsultarUsuario(usuario.idUsuario)}
                            >
                              Ver
                            </button>
                            <button
                              className="btn btn-outline-success btn-sm"
                              type="button"
                              aria-label={`Editar usuario ${usuario.idUsuario}`}
                              disabled={accionesBloqueadas}
                              onClick={() => void ConsultarUsuario(usuario.idUsuario, true)}
                            >
                              Editar
                            </button>
                            <button
                              className="btn btn-outline-danger btn-sm"
                              type="button"
                              aria-label={`Eliminar usuario ${usuario.idUsuario}`}
                              disabled={accionesBloqueadas}
                              onClick={() => SeleccionarUsuarioAEliminar(usuario)}
                            >
                              Eliminar
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
        </div>
      </section>
    </>
  );
}
