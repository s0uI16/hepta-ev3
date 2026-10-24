import { useEffect, useState } from "react";
import { api, fechaLocal } from "../lib/api";
import { Tarjeta, Tabla, Boton, claseInput, Etiqueta } from "./ui";

const EVENTOS = {
  login: ["Inicio de sesión", "acceso"],
  logout: ["Cierre de sesión", "neutro"],
  acceso_modulo: ["Entró a un módulo", "neutro"],
  login_fallido: ["Intento fallido", "alerta"],
  login_bloqueado: ["Cuenta bloqueada", "alerta"],
  login_rechazado_revocado: ["Intento con acceso revocado", "alerta"],
  sesion_expirada: ["Sesión expirada", "aviso"],
  acceso_revocado: ["Acceso revocado", "alerta"],
  acceso_reactivado: ["Acceso reactivado", "aviso"],
  cuenta_creada: ["Cuenta creada", "acceso"],
  incidente_reportado: ["Incidente reportado", "aviso"],
  incidente_actualizado: ["Incidente actualizado", "neutro"],
  incidente_cerrado: ["Incidente cerrado", "acceso"],
  exportacion: ["Exportación", "neutro"],
};

export default function Accesos() {
  const [filas, setFilas] = useState([]);
  const [filtros, setFiltros] = useState({ usuario: "", evento: "", desde: "", hasta: "" });

  async function cargar() {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(filtros)) if (v) params.set(k, v);
    setFilas(await api("/accesos?" + params.toString()));
  }
  useEffect(() => { cargar().catch(() => {}); /* eslint-disable-next-line */ }, []);

  function cambiar(campo) {
    return (e) => setFiltros({ ...filtros, [campo]: e.target.value });
  }

  return (
    <Tarjeta titulo="Registro de accesos">
      <p className="text-sm text-opaco mb-4">
        Este registro solo se agrega: nadie, ni el dueño, puede editarlo o borrarlo.
      </p>
      <div className="flex flex-wrap gap-2 mb-4">
        <input className={`${claseInput} !w-40`} placeholder="Usuario" value={filtros.usuario} onChange={cambiar("usuario")} />
        <select className={`${claseInput} !w-52`} value={filtros.evento} onChange={cambiar("evento")}>
          <option value="">Todos los eventos</option>
          {Object.entries(EVENTOS).map(([v, [n]]) => <option key={v} value={v}>{n}</option>)}
        </select>
        <input className={`${claseInput} !w-40`} type="date" value={filtros.desde} onChange={cambiar("desde")} aria-label="Desde" />
        <input className={`${claseInput} !w-40`} type="date" value={filtros.hasta} onChange={cambiar("hasta")} aria-label="Hasta" />
        <Boton onClick={() => cargar()}>Buscar</Boton>
        <a href="/api/exportar/accesos.csv"
          className="px-4 py-2 rounded-sm text-sm font-semibold border border-concreto-700 hover:bg-concreto-800">
          Descargar CSV
        </a>
      </div>
      <Tabla
        columnas={["Fecha", "Usuario", "Evento", "Módulo", "Detalle"]}
        vacio="No hay registros con esos filtros."
        filas={filas.map((r) => {
          const [nombre, tono] = EVENTOS[r.evento] ?? [r.evento, "neutro"];
          return {
            id: r.id,
            celdas: [fechaLocal(r.fecha), <span className="font-mono">{r.usuario}</span>,
              <Etiqueta tono={tono}>{nombre}</Etiqueta>, r.modulo ?? "—", <span className="text-opaco">{r.detalle ?? ""}</span>],
          };
        })}
      />
    </Tarjeta>
  );
}
