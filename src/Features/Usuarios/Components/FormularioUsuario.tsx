import { useState } from "react";
import type { FormEvent } from "react";
import type { NuevoUsuario, Usuario } from "../Services/UsuariosAPI";

interface FormularioUsuarioProps {
  usuario?: Usuario;
  roles: { id: number; nombre: string }[];
  guardando: boolean;
  error: string;
  guardar: (usuario: NuevoUsuario) => Promise<void>;
  cancelar: () => void;
}

export function FormularioUsuario({
  usuario,
  roles,
  guardando,
  error,
  guardar,
  cancelar,
}: FormularioUsuarioProps) {
  const [errorValidacion, setErrorValidacion] = useState("");
  const [fechaHoy] = useState(() => {
    const hoy = new Date();
    return [
      hoy.getFullYear(),
      String(hoy.getMonth() + 1).padStart(2, "0"),
      String(hoy.getDate()).padStart(2, "0"),
    ].join("-");
  });

  async function EnviarFormulario(evento: FormEvent<HTMLFormElement>) {
    // Evita que el navegador recargue la página al enviar el formulario.
    evento.preventDefault();
    if (guardando) return;

    // FormData lee cada campo mediante su atributo name.
    const datos = new FormData(evento.currentTarget);
    const texto = (campo: string) => String(datos.get(campo) ?? "").trim();
    const nuevo: NuevoUsuario = {
      nombre: texto("nombre"),
      apellido1: texto("apellido1"),
      apellido2: texto("apellido2"),
      correo: texto("correo"),
      contrasena: String(datos.get("contrasena") ?? ""),
      fechaNac: texto("fechaNac"),
      genero: texto("genero"),
      telefono: texto("telefono"),
      direccion: texto("direccion"),
      idRol: Number(texto("idRol")),
    };

    // Los campos con solo espacios también cuentan como vacíos.
    if (Object.values(nuevo).some((valor) => String(valor).trim() === "")) {
      setErrorValidacion("Completa todos los campos del formulario.");
      return;
    }

    if (!Number.isSafeInteger(nuevo.idRol) || nuevo.idRol < 1 || nuevo.idRol > 2147483647) {
      setErrorValidacion("El identificador del rol debe ser un número entero positivo.");
      return;
    }

    if (nuevo.fechaNac > fechaHoy) {
      setErrorValidacion("La fecha de nacimiento no puede ser futura.");
      return;
    }

    setErrorValidacion("");
    // Conserva el formato de fecha y hora que usa el proyecto base.
    await guardar({ ...nuevo, fechaNac: `${nuevo.fechaNac}T00:00:00` });
  }

  return (
    <section className="card rounded-4 mb-4" aria-labelledby="titulo-formulario">
      <div className="card-body p-4">
        <h2 id="titulo-formulario" className="h5 mb-3">
          {usuario ? `Editar usuario #${usuario.idUsuario}` : "Crear usuario"}
        </h2>

        <p className="text-secondary small mb-4">
          Todos los campos son obligatorios.
          {usuario &&
            " Ingresa la contraseña que tendrá la cuenta. La API la requiere al guardar los cambios."}
        </p>

        <form onSubmit={EnviarFormulario} aria-busy={guardando}>
          {/* Bloquea los campos y botones mientras se guarda. */}
          <fieldset disabled={guardando}>
            <div className="row g-3">
              <div className="col-md-4">
                <label htmlFor="nombre" className="form-label">
                  Nombre
                </label>
                <input
                  id="nombre"
                  name="nombre"
                  className="form-control"
                  maxLength={50}
                  defaultValue={usuario?.nombre ?? ""}
                  autoFocus
                  required
                />
              </div>
              <div className="col-md-4">
                <label htmlFor="apellido1" className="form-label">
                  Primer apellido
                </label>
                <input
                  id="apellido1"
                  name="apellido1"
                  className="form-control"
                  maxLength={50}
                  defaultValue={usuario?.apellido1 ?? ""}
                  required
                />
              </div>
              <div className="col-md-4">
                <label htmlFor="apellido2" className="form-label">
                  Segundo apellido
                </label>
                <input
                  id="apellido2"
                  name="apellido2"
                  className="form-control"
                  maxLength={50}
                  defaultValue={usuario?.apellido2 ?? ""}
                  required
                />
              </div>
              <div className="col-md-6">
                <label htmlFor="correo" className="form-label">
                  Correo electrónico
                </label>
                <input
                  id="correo"
                  name="correo"
                  type="email"
                  className="form-control"
                  maxLength={100}
                  autoComplete="off"
                  defaultValue={usuario?.correo ?? ""}
                  required
                />
              </div>
              <div className="col-md-6">
                <label htmlFor="contrasena" className="form-label">
                  {usuario ? "Contraseña para la cuenta" : "Contraseña"}
                </label>
                <input
                  id="contrasena"
                  name="contrasena"
                  type="password"
                  autoComplete="new-password"
                  className="form-control"
                  maxLength={50}
                  required
                />
              </div>
              <div className="col-md-6">
                <label htmlFor="fechaNac" className="form-label">
                  Fecha de nacimiento
                </label>
                <input
                  id="fechaNac"
                  name="fechaNac"
                  type="date"
                  className="form-control"
                  max={fechaHoy}
                  defaultValue={usuario?.fechaNac?.slice(0, 10) ?? ""}
                  required
                />
              </div>
              <div className="col-md-6">
                <label htmlFor="genero" className="form-label">
                  Género
                </label>
                <input
                  id="genero"
                  name="genero"
                  className="form-control"
                  maxLength={30}
                  defaultValue={usuario?.genero ?? ""}
                  required
                />
              </div>
              <div className="col-md-6">
                <label htmlFor="telefono" className="form-label">
                  Teléfono
                </label>
                <input
                  id="telefono"
                  name="telefono"
                  type="tel"
                  className="form-control"
                  maxLength={20}
                  defaultValue={usuario?.telefono ?? ""}
                  required
                />
              </div>
              <div className="col-md-6">
                <label htmlFor="idRol" className="form-label">
                  ID del rol
                </label>
                <input
                  id="idRol"
                  name="idRol"
                  type="number"
                  min={1}
                  max={2147483647}
                  step={1}
                  className="form-control"
                  aria-describedby="ayuda-rol"
                  defaultValue={usuario?.idRol ?? ""}
                  required
                />
                <div id="ayuda-rol" className="form-text">
                  Ingresa el ID de un rol existente.
                  {roles.length > 0 &&
                    ` Roles en la lista: ${roles
                      .map(({ id, nombre }) => `${id} = ${nombre}`)
                      .join(", ")}.`}
                </div>
              </div>
              <div className="col-12">
                <label htmlFor="direccion" className="form-label">
                  Dirección
                </label>
                <textarea
                  id="direccion"
                  name="direccion"
                  className="form-control"
                  rows={2}
                  maxLength={500}
                  defaultValue={usuario?.direccion ?? ""}
                  required
                />
              </div>
            </div>

            <div className="d-flex flex-wrap gap-2 mt-4">
              <button className="btn btn-success" type="submit">
                {guardando ? "Guardando…" : usuario ? "Guardar cambios" : "Guardar usuario"}
              </button>
              <button
                className="btn btn-outline-secondary"
                type="button"
                onClick={cancelar}
              >
                Cancelar
              </button>
            </div>
          </fieldset>

          {(errorValidacion || error) && (
            <div className="alert alert-danger mt-3 mb-0" role="alert">
              {errorValidacion || error}
            </div>
          )}
        </form>
      </div>
    </section>
  );
}
