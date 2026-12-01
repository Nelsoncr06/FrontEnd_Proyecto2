import type { Usuario } from "../Services/UsuariosAPI";

interface ConfirmarEliminarUsuarioProps {
  usuario: Usuario;
  eliminando: boolean;
  error: string;
  confirmar: () => Promise<void>;
  cancelar: () => void;
}

export function ConfirmarEliminarUsuario({
  usuario,
  eliminando,
  error,
  confirmar,
  cancelar,
}: ConfirmarEliminarUsuarioProps) {
  const nombre = [usuario.nombre, usuario.apellido1, usuario.apellido2]
    .filter(Boolean)
    .join(" ");

  return (
    <section
      className="card border-danger rounded-4 mb-4"
      aria-labelledby="titulo-eliminar"
      aria-busy={eliminando}
    >
      <div className="card-body p-4">
        <h2 id="titulo-eliminar" className="h5 mb-3">
          Eliminar usuario
        </h2>

        <p>
          ¿Desea eliminar a {nombre || "este usuario"} (ID: {usuario.idUsuario}
          )? El registro quedará inactivo.
        </p>
        <div className="d-flex flex-wrap gap-2">
          <button
            className="btn btn-danger"
            type="button"
            disabled={eliminando}
            onClick={confirmar}
          >
            {eliminando ? "Eliminando…" : "Confirmar eliminación"}
          </button>

          <button
            className="btn btn-outline-secondary"
            type="button"
            disabled={eliminando}
            onClick={cancelar}
          >
            Cancelar
          </button>
        </div>

        {error && (
          <div className="alert alert-danger mt-3 mb-0" role="alert">
            {error}
          </div>
        )}
      </div>
    </section>
  );
}
