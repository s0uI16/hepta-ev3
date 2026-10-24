import { useEffect, useState } from "react";
import { api, fechaLocal } from "../lib/api";
import { Tarjeta, Tabla, Boton, Campo, claseInput, Aviso, Etiqueta } from "./ui";

function FormularioAlta({ alCrear }) {
  const [form, setForm] = useState({ usuario: "", nombre: "", clave: "" });
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");

  function cambiar(campo) {
    return (e) => setForm({ ...form, [campo]: e.target.value });
  }

  async function enviar(e) {
    e.preventDefault();
    setError(""); setOk("");
    try {
      await api("/usuarios", { metodo: "POST", cuerpo: form });
      setOk(`Cuenta '${form.usuario}' creada. Entrégale su contraseña en persona, no por WhatsApp.`);
      setForm({ usuario: "", nombre: "", clave: "" });
      alCrear();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <Tarjeta titulo="Crear cuenta para un trabajador" acento="acceso">
      <form onSubmit={enviar} className="grid sm:grid-cols-3 gap-3 items-end">
        <Campo etiqueta="Nombre">
          <input className={claseInput} value={form.nombre} onChange={cambiar("nombre")} required />
        </Campo>
        <Campo etiqueta="Usuario">
          <input className={claseInput} value={form.usuario} onChange={cambiar("usuario")} required autoComplete="off" />
        </Campo>
        <Campo etiqueta="Contraseña inicial (mín. 8)">
          <input className={claseInput} type="password" value={form.clave} onChange={cambiar("clave")}
            minLength={8} required autoComplete="new-password" />
        </Campo>
        <div className="sm:col-span-3 space-y-3">
          <Aviso tipo="error">{error}</Aviso>
          <Aviso>{ok}</Aviso>
          <Boton type="submit">Crear cuenta</Boton>
        </div>
      </form>
    </Tarjeta>
  );
}

function FilaAcciones({ usuario, miId, alCambiar }) {
  const [confirmando, setConfirmando] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [error, setError] = useState("");

  async function revocar() {
    setError("");
    try {
      await api(`/usuarios/${usuario.id}/revocar`, { metodo: "POST", cuerpo: { motivo } });
      setConfirmando(false); setMotivo("");
      alCambiar();
    } catch (err) { setError(err.message); }
  }

  async function reactivar() {
    try {
      await api(`/usuarios/${usuario.id}/reactivar`, { metodo: "POST" });
      alCambiar();
    } catch (err) { setError(err.message); }
  }

  if (usuario.id === miId) return <span className="text-xs text-opaco">Tu cuenta</span>;

  if (!usuario.activo) {
    return (
      <div className="space-y-1">
        <Boton variante="secundario" className="!px-2 !py-1 text-xs" onClick={reactivar}>Reactivar</Boton>
        <Aviso tipo="error">{error}</Aviso>
      </div>
    );
  }

  return confirmando ? (
    <div className="space-y-2 min-w-52">
      <input className={claseInput} placeholder="Motivo (ej. dejó el puesto)" value={motivo}
        onChange={(e) => setMotivo(e.target.value)} />
      <div className="flex gap-2">
        <Boton variante="peligro" className="!px-2 !py-1 text-xs" onClick={revocar}>Revocar ahora</Boton>
        <Boton variante="secundario" className="!px-2 !py-1 text-xs" onClick={() => setConfirmando(false)}>Cancelar</Boton>
      </div>
      <Aviso tipo="error">{error}</Aviso>
    </div>
  ) : (
    <Boton variante="secundario" className="!px-2 !py-1 text-xs" onClick={() => setConfirmando(true)}>Revocar acceso</Boton>
  );
}

export default function Usuarios({ usuario }) {
  const [lista, setLista] = useState([]);
  const [acta, setActa] = useState([]);

  async function cargar() {
    const [u, a] = await Promise.all([api("/usuarios"), api("/usuarios/revocaciones")]);
    setLista(u); setActa(a);
  }
  useEffect(() => { cargar().catch(() => {}); }, []);

  return (
    <div className="space-y-6">
      <FormularioAlta alCrear={cargar} />

      <Tarjeta titulo="Cuentas del local">
        <Tabla
          columnas={["Nombre", "Usuario", "Rol", "Estado", "Último ingreso", "Acción"]}
          filas={lista.map((u) => ({
            id: u.id,
            celdas: [
              u.nombre, <span className="font-mono">{u.usuario}</span>, u.rol === "dueno" ? "Dueño" : "Trabajador",
              <Etiqueta tono={u.activo ? "acceso" : "alerta"}>{u.activo ? "Activo" : "Revocado"}</Etiqueta>,
              fechaLocal(u.ultimo_login),
              <FilaAcciones usuario={u} miId={usuario.id} alCambiar={cargar} />,
            ],
          }))}
        />
      </Tarjeta>

      <Tarjeta titulo="Acta de revocaciones" acento="alerta">
        <Tabla
          columnas={["Fecha", "Acceso revocado", "Ejecutado por", "Motivo", "Tiempo de ejecución"]}
          vacio="Aún no se ha revocado ningún acceso."
          filas={acta.map((r) => ({
            id: r.id,
            celdas: [fechaLocal(r.fecha), <span className="font-mono">{r.revocado}</span>, r.ejecutado_por, r.motivo ?? "—", `${r.ms_en_ejecutar} ms`],
          }))}
        />
      </Tarjeta>
    </div>
  );
}
