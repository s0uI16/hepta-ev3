import { useEffect, useState } from "react";
import { api, fechaLocal } from "../lib/api";
import {
  Tarjeta,
  Tabla,
  Boton,
  Campo,
  claseInput,
  Etiqueta,
  Aviso,
} from "./ui";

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
  cuenta_editada: ["Cuenta editada", "aviso"],
  incidente_reportado: ["Incidente reportado", "aviso"],
  incidente_actualizado: ["Incidente actualizado", "neutro"],
  incidente_cerrado: ["Incidente cerrado", "acceso"],
  exportacion: ["Exportación", "neutro"],
};

const FILTROS_INICIALES = {
  usuario: "",
  evento: "",
  desde: "",
  hasta: "",
};

export default function Accesos() {
  const [filas, setFilas] = useState([]);
  const [filtros, setFiltros] = useState({
    ...FILTROS_INICIALES,
  });

  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [filtrosAbiertos, setFiltrosAbiertos] = useState(false);

  async function cargar(valores = filtros) {
    setCargando(true);
    setError("");

    try {
      const params = new URLSearchParams();

      for (const [k, v] of Object.entries(valores)) {
        if (v) params.set(k, v);
      }

      const resultado = await api("/accesos?" + params.toString());

      setFilas(resultado);
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    let activo = true;

    api("/accesos")
      .then((resultado) => {
        if (activo) {
          setFilas(resultado);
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

  function cambiar(campo) {
    return (e) =>
      setFiltros((anterior) => ({
        ...anterior,
        [campo]: e.target.value,
      }));
  }

  async function buscar(e) {
    e.preventDefault();
    await cargar(filtros);
    setFiltrosAbiertos(false);
  }

  async function limpiar() {
    const nuevos = { ...FILTROS_INICIALES };
    setFiltros(nuevos);
    await cargar(nuevos);
  }

  return (
    <Tarjeta titulo="Registro de accesos">
      <p className="text-sm text-opaco mb-4">
        Este registro solo se agrega. Ningún usuario puede editarlo o borrarlo
        desde la aplicación.
      </p>

      <div className="flex flex-wrap gap-2 mb-4">
        <Boton
          variante="secundario"
          aria-expanded={filtrosAbiertos}
          aria-controls="panel-filtros"
          onClick={() => setFiltrosAbiertos(!filtrosAbiertos)}
        >
          {filtrosAbiertos ? "Ocultar filtros" : "Mostrar filtros"}
        </Boton>

        <a
          href="/api/exportar/accesos.csv"
          className="inline-flex items-center min-h-11 px-4 py-2 rounded-sm text-sm font-semibold border border-concreto-700 hover:bg-concreto-800"
        >
          Descargar CSV
        </a>
      </div>

      {filtrosAbiertos && (
        <form
          id="panel-filtros"
          onSubmit={buscar}
          className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5 border border-concreto-800 p-3"
        >
          <Campo etiqueta="Usuario">
            <input
              type="text"
              className={claseInput}
              value={filtros.usuario}
              onChange={cambiar("usuario")}
            />
          </Campo>

          <Campo etiqueta="Evento">
            <select
              className={claseInput}
              value={filtros.evento}
              onChange={cambiar("evento")}
            >
              <option value="">Todos los eventos</option>

              {Object.entries(EVENTOS).map(([v, [n]]) => (
                <option key={v} value={v}>
                  {n}
                </option>
              ))}
            </select>
          </Campo>

          <Campo etiqueta="Desde">
            <input
              type="date"
              className={claseInput}
              value={filtros.desde}
              onChange={cambiar("desde")}
            />
          </Campo>

          <Campo etiqueta="Hasta">
            <input
              type="date"
              className={claseInput}
              value={filtros.hasta}
              onChange={cambiar("hasta")}
            />
          </Campo>

          <div className="sm:col-span-2 flex flex-wrap gap-2">
            <Boton type="submit" disabled={cargando}>
              Buscar
            </Boton>

            <Boton
              type="button"
              variante="secundario"
              onClick={limpiar}
              disabled={cargando}
            >
              Limpiar filtros
            </Boton>
          </div>
        </form>
      )}

      {cargando && (
        <p role="status" className="text-opaco">
          Cargando registros...
        </p>
      )}

      {error && (
        <div className="space-y-3">
          <Aviso tipo="error">{error}</Aviso>
          <Boton onClick={() => cargar()}>Reintentar</Boton>
        </div>
      )}

      {!cargando && !error && (
        <>
          <p className="text-sm text-opaco mb-3">
            Registros encontrados: {filas.length}
          </p>

          <Tabla
            columnas={["Fecha", "Usuario", "Evento", "Módulo", "Detalle"]}
            vacio="No hay registros con esos filtros."
            filas={filas.map((r) => {
              const [nombre, tono] = EVENTOS[r.evento] ?? [r.evento, "neutro"];

              return {
                id: r.id,
                celdas: [
                  fechaLocal(r.fecha),
                  <span key="usuario" className="font-mono">
                    {r.usuario}
                  </span>,
                  <Etiqueta key="evento" tono={tono}>
                    {nombre}
                  </Etiqueta>,
                  r.modulo ?? "—",
                  <span key="detalle" className="text-opaco">
                    {r.detalle ?? ""}
                  </span>,
                ],
              };
            })}
          />
        </>
      )}
    </Tarjeta>
  );
}
