import type { Usuario } from "../Services/UsuariosAPI";

interface DetalleUsuarioProps {
  usuario: Usuario;
  ocupado: boolean;
  cerrar: () => void;
  editar: () => void;
  eliminar: () => void;
}

function MostrarFecha(valor: string | null): string | null {
  return valor ? valor.slice(0, 10).split("-").reverse().join("/") : null;
}

export function DetalleUsuario({
  usuario,
  ocupado,
  cerrar,
  editar,
  eliminar,
}: DetalleUsuarioProps) {
  const nombre = [usuario.nombre, usuario.apellido1, usuario.apellido2]
    .filter(Boolean)
    .join(" ");
  const rol = usuario.idRol === null
    ? usuario.nombreRol
    : `${usuario.nombreRol || "Rol"} (${usuario.idRol})`;
  const campos = [
    ["Correo electrónico", usuario.correo],
    ["Rol", rol],
    ["Teléfono", usuario.telefono],
    ["Fecha de nacimiento", MostrarFecha(usuario.fechaNac)],
    ["Género", usuario.genero],
    ["Dirección", usuario.direccion],
    ["Fecha de creación", MostrarFecha(usuario.fechaCreacion)],
  ];

  return (
    <section className="card rounded-4 mb-4" aria-labelledby="titulo-detalle">
      <div className="card-body p-4">
        <div className="d-flex justify-content-between gap-3">
          <div>
            <p className="dashboard-sobretitulo">
              RESULTADO DE LA CONSULTA · #{usuario.idUsuario}
            </p>
            <h2 id="titulo-detalle" className="h5 mb-0">
              {nombre || "Sin nombre"}
            </h2>
          </div>

          <button
            type="button"
            className="btn-close"
            aria-label="Cerrar detalle"
            onClick={cerrar}
          />
        </div>

        <dl className="usuarios-detalle mt-3">
          {campos.map(([etiqueta, valor]) => (
            <div key={etiqueta}>
              <dt>{etiqueta}</dt>
              <dd>{valor || "No disponible"}</dd>
            </div>
          ))}
        </dl>

        <div className="d-flex flex-wrap gap-2">
          <button
            type="button"
            className="btn btn-outline-success"
            disabled={ocupado}
            onClick={editar}
          >
            Editar usuario
          </button>
          <button
            type="button"
            className="btn btn-outline-danger"
            disabled={ocupado}
            onClick={eliminar}
          >
            Eliminar usuario
          </button>
        </div>
      </div>
    </section>
  );
}
