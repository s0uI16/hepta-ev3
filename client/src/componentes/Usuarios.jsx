import { useEffect, useState } from "react";
import { api, fechaLocal } from "../lib/api";
import {
  Tarjeta,
  Tabla,
  Boton,
  Campo,
  claseInput,
  Aviso,
  Etiqueta,
} from "./ui";

function FormularioAlta({ alCrear }) {
  const [form, setForm] = useState({
    usuario: "",
    nombre: "",
    clave: "",
  });

  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [guardando, setGuardando] = useState(false);

  function cambiar(campo) {
    return (e) =>
      setForm((anterior) => ({
        ...anterior,
        [campo]: e.target.value,
      }));
  }

  async function enviar(e) {
    e.preventDefault();
    setError("");
    setOk("");
    setGuardando(true);

    try {
      await api("/usuarios", {
        metodo: "POST",
        cuerpo: form,
      });

      setOk("Cuenta creada correctamente.");
      setForm({ usuario: "", nombre: "", clave: "" });
      await alCrear();
    } catch (err) {
      setError(err.message);
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Tarjeta titulo="Crear cuenta para un trabajador" acento="acceso">
      <form
        onSubmit={enviar}
        className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
      >
        <Campo etiqueta="Nombre">
          <input
            type="text"
            className={claseInput}
            value={form.nombre}
            onChange={cambiar("nombre")}
            minLength={2}
            maxLength={60}
            required
          />
        </Campo>

        <Campo etiqueta="Usuario">
          <input
            type="text"
            className={claseInput}
            value={form.usuario}
            onChange={cambiar("usuario")}
            autoComplete="off"
            autoCapitalize="none"
            minLength={3}
            maxLength={30}
            required
          />
        </Campo>

        <Campo etiqueta="Contraseña inicial">
          <input
            type="password"
            className={claseInput}
            value={form.clave}
            onChange={cambiar("clave")}
            minLength={8}
            maxLength={72}
            autoComplete="new-password"
            required
          />
        </Campo>

        <div className="sm:col-span-3 space-y-3">
          <Aviso tipo="error">{error}</Aviso>
          <Aviso>{ok}</Aviso>

          <Boton
            type="submit"
            disabled={guardando}
            className="w-full sm:w-auto"
          >
            {guardando ? "Creando..." : "Crear cuenta"}
          </Boton>
        </div>
      </form>
    </Tarjeta>
  );
}

function EditarCuenta({ usuario, alCambiar }) {
  const [abierto, setAbierto] = useState(false);
  const [nombre, setNombre] = useState(usuario.nombre);
  const [clave, setClave] = useState("");
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  async function guardar(e) {
    e.preventDefault();
    setError("");
    setGuardando(true);

    try {
      await api(`/usuarios/${usuario.id}`, {
        metodo: "PATCH",
        cuerpo: { nombre, clave },
      });

      setClave("");
      setAbierto(false);
      await alCambiar();
    } catch (err) {
      setError(err.message);
    } finally {
      setGuardando(false);
    }
  }

  if (usuario.rol !== "trabajador") return null;

  if (!abierto) {
    return (
      <Boton
        variante="secundario"
        className="w-full"
        onClick={() => {
          setNombre(usuario.nombre);
          setClave("");
          setError("");
          setAbierto(true);
        }}
      >
        Editar cuenta
      </Boton>
    );
  }

  return (
    <form
      onSubmit={guardar}
      className="space-y-3 border border-concreto-700 p-3 rounded-sm"
    >
      <Campo etiqueta="Nombre">
        <input
          type="text"
          className={claseInput}
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          minLength={2}
          maxLength={60}
          required
        />
      </Campo>

      <Campo etiqueta="Nueva contraseña (opcional)">
        <input
          type="password"
          className={claseInput}
          value={clave}
          onChange={(e) => setClave(e.target.value)}
          minLength={8}
          maxLength={72}
          autoComplete="new-password"
        />
      </Campo>

      <p className="text-xs text-opaco">
        Si restableces la contraseña, se cerrarán todas las sesiones abiertas
        del trabajador.
      </p>

      <Aviso tipo="error">{error}</Aviso>

      <div className="flex flex-wrap gap-2">
        <Boton type="submit" disabled={guardando}>
          {guardando ? "Guardando..." : "Guardar"}
        </Boton>

        <Boton
          type="button"
          variante="secundario"
          disabled={guardando}
          onClick={() => {
            setClave("");
            setAbierto(false);
          }}
        >
          Cancelar
        </Boton>
      </div>
    </form>
  );
}

export function FilaAcciones({ usuario, miId, alCambiar }) {
  const [confirmando, setConfirmando] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);

  async function revocar(e) {
    e.preventDefault();
    setError("");

    if (!motivo.trim()) {
      setError("Debes indicar el motivo de la revocación.");
      return;
    }

    setOcupado(true);

    try {
      await api(`/usuarios/${usuario.id}/revocar`, {
        metodo: "POST",
        cuerpo: { motivo: motivo.trim() },
      });

      setConfirmando(false);
      setMotivo("");
      await alCambiar();
    } catch (err) {
      setError(err.message);
    } finally {
      setOcupado(false);
    }
  }

  async function reactivar() {
    setError("");
    setOcupado(true);

    try {
      await api(`/usuarios/${usuario.id}/reactivar`, {
        metodo: "POST",
      });

      await alCambiar();
    } catch (err) {
      setError(err.message);
    } finally {
      setOcupado(false);
    }
  }

  if (usuario.id === miId) {
    return <p className="text-xs text-opaco">Tu cuenta</p>;
  }

  if (!usuario.activo) {
    return (
      <div className="space-y-2">
        <Boton
          variante="secundario"
          className="w-full"
          onClick={reactivar}
          disabled={ocupado}
        >
          Reactivar acceso
        </Boton>

        <Aviso tipo="error">{error}</Aviso>
      </div>
    );
  }

  if (!confirmando) {
    return (
      <Boton
        variante="secundario"
        className="w-full"
        onClick={() => setConfirmando(true)}
      >
        Revocar acceso
      </Boton>
    );
  }

  return (
    <form
      onSubmit={revocar}
      className="space-y-3 border border-concreto-700 p-3"
    >
      <p className="font-semibold">¿Revocar el acceso de {usuario.nombre}?</p>

      <p className="text-sm text-opaco">
        Esta acción cerrará todas sus sesiones abiertas.
      </p>

      <Campo etiqueta="Motivo de revocación">
        <textarea
          className={claseInput}
          value={motivo}
          onChange={(e) => setMotivo(e.target.value)}
          maxLength={200}
          rows={3}
          required
        />
      </Campo>

      <Aviso tipo="error">{error}</Aviso>

      <Boton
        type="submit"
        variante="peligro"
        className="w-full"
        disabled={ocupado}
      >
        {ocupado ? "Revocando..." : "Confirmar revocación"}
      </Boton>

      <Boton
        type="button"
        variante="secundario"
        className="w-full"
        disabled={ocupado}
        onClick={() => setConfirmando(false)}
      >
        Cancelar
      </Boton>
    </form>
  );
}

export default function Usuarios({ usuario }) {
  const [lista, setLista] = useState([]);
  const [acta, setActa] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  async function cargar() {
    setCargando(true);
    setError("");

    try {
      const [u, a] = await Promise.all([
        api("/usuarios"),
        api("/usuarios/revocaciones"),
      ]);

      setLista(u);
      setActa(a);
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    let activo = true;

    Promise.all([api("/usuarios"), api("/usuarios/revocaciones")])
      .then(([u, a]) => {
        if (activo) {
          setLista(u);
          setActa(a);
        }
      })
      .catch((err) => {
        if (activo) {
          setError(err.message);
        }
      })
      .finally(() => {
        if (activo) {
          setCargando(false);
        }
      });

    return () => {
      activo = false;
    };
  }, []);

  return (
    <div className="space-y-6 min-w-0">
      <FormularioAlta alCrear={cargar} />

      {cargando && (
        <p role="status" className="text-opaco">
          Cargando cuentas y revocaciones...
        </p>
      )}

      {error && (
        <div role="alert" className="space-y-3">
          <Aviso tipo="error">{error}</Aviso>
          <Boton onClick={cargar}>Reintentar</Boton>
        </div>
      )}

      {!cargando && !error && (
        <>
          <Tarjeta titulo="Cuentas del local">
            {lista.length === 0 ? (
              <p className="text-opaco">No hay cuentas registradas.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {lista.map((u) => (
                  <article
                    key={u.id}
                    className="min-w-0 border border-concreto-800 rounded-sm p-4 space-y-3"
                  >
                    <div className="flex flex-wrap justify-between items-center gap-2">
                      <h3 className="font-semibold break-words">{u.nombre}</h3>

                      <Etiqueta tono={u.activo ? "acceso" : "alerta"}>
                        {u.activo ? "Activo" : "Revocado"}
                      </Etiqueta>
                    </div>

                    <dl className="text-sm space-y-2">
                      <div>
                        <dt className="text-opaco">Usuario</dt>
                        <dd className="font-mono break-all">{u.usuario}</dd>
                      </div>

                      <div>
                        <dt className="text-opaco">Rol</dt>
                        <dd>{u.rol === "dueno" ? "Dueño" : "Trabajador"}</dd>
                      </div>

                      <div>
                        <dt className="text-opaco">Último ingreso</dt>
                        <dd>{fechaLocal(u.ultimo_login)}</dd>
                      </div>
                    </dl>

                    <div className="space-y-2 border-t border-concreto-800 pt-3">
                      <FilaAcciones
                        usuario={u}
                        miId={usuario.id}
                        alCambiar={cargar}
                      />

                      <EditarCuenta usuario={u} alCambiar={cargar} />
                    </div>
                  </article>
                ))}
              </div>
            )}
          </Tarjeta>

          <Tarjeta titulo="Acta de revocaciones" acento="alerta">
            <div className="tabla-scroll">
              <Tabla
                columnas={[
                  "Fecha",
                  "Acceso revocado",
                  "Ejecutado por",
                  "Motivo",
                  "Tiempo de ejecución",
                ]}
                vacio="Aún no se ha revocado ningún acceso."
                filas={acta.map((r) => ({
                  id: r.id,
                  celdas: [
                    fechaLocal(r.fecha),
                    r.revocado,
                    r.ejecutado_por,
                    r.motivo ?? "—",
                    `${r.ms_en_ejecutar} ms`,
                  ],
                }))}
              />
            </div>
          </Tarjeta>
        </>
      )}
    </div>
  );
}
