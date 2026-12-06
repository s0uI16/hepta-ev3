import { useEffect, useState } from "react";
import { api, fechaLocal } from "../lib/api";
import { Tarjeta, Tabla, Boton, Aviso, Etiqueta } from "./ui";

const MODULOS = [
  {
    id: "caja",
    nombre: "Caja",
    detalle: "Ventas y cierre de turno",
  },
  {
    id: "pedidos",
    nombre: "Pedidos e inventario",
    detalle: "Stock y órdenes a proveedores",
  },
  {
    id: "whatsapp",
    nombre: "WhatsApp Business",
    detalle: "Mensajes con clientes",
  },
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
  const [error, setError] = useState("");
  const [errorCarga, setErrorCarga] = useState("");
  const [cargando, setCargando] = useState(true);
  const [ocupado, setOcupado] = useState(null);

  async function cargar() {
    setCargando(true);
    setErrorCarga("");

    try {
      const datos = await api("/accesos/mios");
      setHistorial(datos);
    } catch (err) {
      setErrorCarga(err.message);
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    let activo = true;

    api("/accesos/mios")
      .then((datos) => {
        if (activo) setHistorial(datos);
      })
      .catch((err) => {
        if (activo) setErrorCarga(err.message);
      })
      .finally(() => {
        if (activo) setCargando(false);
      });

    return () => {
      activo = false;
    };
  }, []);

  async function entrar(modulo) {
    setError("");
    setMensaje("");
    setOcupado(modulo);

    try {
      const r = await api("/accesos/modulo", {
        metodo: "POST",
        cuerpo: { modulo },
      });

      setMensaje(`Acceso registrado: ${r.modulo}`);
      await cargar();
    } catch (err) {
      setError(err.message);
    } finally {
      setOcupado(null);
    }
  }

  return (
    <div className="space-y-6 min-w-0">
      <Tarjeta titulo="Módulos del negocio" acento="acceso">
        <p className="text-sm text-opaco mb-4">
          Cada vez que entras a un módulo queda registrado a tu nombre, con
          fecha y hora.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {MODULOS.map((m) => (
            <article
              key={m.id}
              className="min-w-0 border border-concreto-800 rounded-sm p-4 flex flex-col gap-3"
            >
              <div className="flex-1">
                <h3 className="font-display font-semibold">{m.nombre}</h3>

                <p className="text-sm text-opaco">{m.detalle}</p>
              </div>

              <Boton
                variante="secundario"
                className="w-full"
                disabled={ocupado !== null}
                onClick={() => entrar(m.id)}
              >
                {ocupado === m.id ? "Registrando acceso..." : "Entrar"}
              </Boton>
            </article>
          ))}
        </div>

        <div className="mt-4 space-y-2">
          <Aviso tipo="error">{error}</Aviso>
          <Aviso>{mensaje}</Aviso>
        </div>
      </Tarjeta>

      <Tarjeta titulo="Mi actividad reciente">
        {cargando && (
          <p role="status" className="text-opaco">
            Cargando actividad...
          </p>
        )}

        {errorCarga && (
          <div className="space-y-3">
            <Aviso tipo="error">{errorCarga}</Aviso>
            <Boton onClick={cargar}>Reintentar</Boton>
          </div>
        )}

        {!cargando && !errorCarga && (
          <Tabla
            columnas={["Fecha", "Qué hice", "Módulo"]}
            vacio="Aún no hay actividad registrada."
            filas={historial.map((h) => ({
              id: h.id,
              celdas: [
                fechaLocal(h.fecha),
                NOMBRE_EVENTO[h.evento] ?? h.evento,
                h.modulo ? <Etiqueta key="modulo">{h.modulo}</Etiqueta> : "—",
              ],
            }))}
          />
        )}
      </Tarjeta>
    </div>
  );
}
