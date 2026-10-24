import { useEffect, useState } from "react";
import { api, fechaLocal } from "../lib/api";
import { Tarjeta, Tabla, Boton, Aviso, Etiqueta } from "./ui";

const MODULOS = [
  { id: "caja", nombre: "Caja", detalle: "Ventas y cierre de turno" },
  { id: "pedidos", nombre: "Pedidos e inventario", detalle: "Stock y órdenes a proveedores" },
  { id: "whatsapp", nombre: "WhatsApp Business", detalle: "Mensajes con clientes" },
];

const NOMBRE_EVENTO = {
  login: "Inicio de sesión",
  logout: "Cierre de sesión",
  acceso_modulo: "Entró a un módulo",
  incidente_reportado: "Reportó un incidente",
  sesion_expirada: "Sesión expirada",
};

export default function Modulos() {
  const [historial, setHistorial] = useState([]);
  const [mensaje, setMensaje] = useState("");

  async function cargar() {
    setHistorial(await api("/accesos/mios"));
  }

  useEffect(() => { cargar().catch(() => {}); }, []);

  async function entrar(modulo) {
    const r = await api("/accesos/modulo", { metodo: "POST", cuerpo: { modulo } });
    setMensaje(`Acceso registrado: ${r.modulo}`);
    cargar();
  }

  return (
    <div className="space-y-6">
      <Tarjeta titulo="Módulos del negocio" acento="acceso">
        <p className="text-sm text-opaco mb-4">
          Cada vez que entras a un módulo queda registrado a tu nombre, con fecha y hora.
        </p>
        <div className="grid sm:grid-cols-3 gap-3">
          {MODULOS.map((m) => (
            <div key={m.id} className="border border-concreto-800 rounded-sm p-4 flex flex-col gap-3">
              <div>
                <p className="font-display font-semibold">{m.nombre}</p>
                <p className="text-xs text-opaco">{m.detalle}</p>
              </div>
              <Boton variante="secundario" onClick={() => entrar(m.id)}>Entrar</Boton>
            </div>
          ))}
        </div>
        <div className="mt-4"><Aviso>{mensaje}</Aviso></div>
      </Tarjeta>

      <Tarjeta titulo="Mi actividad reciente">
        <Tabla
          columnas={["Fecha", "Qué hice", "Módulo"]}
          vacio="Aún no hay actividad registrada."
          filas={historial.map((h) => ({
            id: h.id,
            celdas: [fechaLocal(h.fecha), NOMBRE_EVENTO[h.evento] ?? h.evento, h.modulo ? <Etiqueta>{h.modulo}</Etiqueta> : "—"],
          }))}
        />
      </Tarjeta>
    </div>
  );
}
