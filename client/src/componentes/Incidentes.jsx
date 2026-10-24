import { useEffect, useState } from "react";
import { api, fechaLocal } from "../lib/api";
import { Tarjeta, Tabla, Boton, Campo, claseInput, Aviso, Etiqueta } from "./ui";

const TIPOS = {
  acceso_indebido: "Acceso indebido",
  dato_extraviado: "Dato extraviado",
  phishing: "Correo o mensaje sospechoso",
  otro: "Otro",
};
const TONO_SEVERIDAD = { baja: "neutro", media: "aviso", alta: "alerta" };
const TONO_ESTADO = { abierto: "alerta", en_revision: "aviso", cerrado: "acceso" };
const NOMBRE_ESTADO = { abierto: "Abierto", en_revision: "En revisión", cerrado: "Cerrado" };

function FormularioReporte({ alCrear }) {
  const [tipo, setTipo] = useState("phishing");
  const [severidad, setSeveridad] = useState("media");
  const [descripcion, setDescripcion] = useState("");
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");

  async function enviar(e) {
    e.preventDefault();
    setError(""); setOk("");
    try {
      await api("/incidentes", { metodo: "POST", cuerpo: { tipo, severidad, descripcion } });
      setDescripcion("");
      setOk("Incidente reportado. El dueño lo revisará.");
      alCrear();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <Tarjeta titulo="Reportar un incidente">
      <form onSubmit={enviar} className="space-y-3">
        <div className="grid sm:grid-cols-2 gap-3">
          <Campo etiqueta="¿Qué pasó?">
            <select className={claseInput} value={tipo} onChange={(e) => setTipo(e.target.value)}>
              {Object.entries(TIPOS).map(([v, n]) => <option key={v} value={v}>{n}</option>)}
            </select>
          </Campo>
          <Campo etiqueta="¿Qué tan grave es?">
            <select className={claseInput} value={severidad} onChange={(e) => setSeveridad(e.target.value)}>
              <option value="baja">Baja</option>
              <option value="media">Media</option>
              <option value="alta">Alta</option>
            </select>
          </Campo>
        </div>
        <Campo etiqueta="Cuéntalo con tus palabras">
          <textarea className={claseInput} rows={3} value={descripcion} minLength={10} maxLength={1000}
            onChange={(e) => setDescripcion(e.target.value)} required
            placeholder="Ej: llegó un correo de un proveedor pidiendo cambiar la cuenta de pago" />
        </Campo>
        <Aviso tipo="error">{error}</Aviso>
        <Aviso>{ok}</Aviso>
        <Boton type="submit">Reportar</Boton>
      </form>
    </Tarjeta>
  );
}

function AccionesDueno({ incidente, alCambiar }) {
  const [cerrando, setCerrando] = useState(false);
  const [nota, setNota] = useState("");
  const [error, setError] = useState("");

  async function cambiar(estado, notaCierre) {
    setError("");
    try {
      await api(`/incidentes/${incidente.id}`, { metodo: "PATCH", cuerpo: { estado, nota_cierre: notaCierre } });
      setCerrando(false); setNota("");
      alCambiar();
    } catch (err) {
      setError(err.message);
    }
  }

  if (incidente.estado === "cerrado") {
    return <p className="text-xs text-opaco">{incidente.nota_cierre}</p>;
  }

  return (
    <div className="space-y-2 min-w-48">
      {!cerrando ? (
        <div className="flex gap-2">
          {incidente.estado === "abierto" && (
            <Boton variante="secundario" className="!px-2 !py-1 text-xs" onClick={() => cambiar("en_revision")}>Revisar</Boton>
          )}
          <Boton variante="secundario" className="!px-2 !py-1 text-xs" onClick={() => setCerrando(true)}>Cerrar</Boton>
        </div>
      ) : (
        <div className="space-y-2">
          <input className={claseInput} placeholder="¿Qué se hizo?" value={nota} onChange={(e) => setNota(e.target.value)} />
          <div className="flex gap-2">
            <Boton className="!px-2 !py-1 text-xs" onClick={() => cambiar("cerrado", nota)}>Confirmar</Boton>
            <Boton variante="secundario" className="!px-2 !py-1 text-xs" onClick={() => setCerrando(false)}>Cancelar</Boton>
          </div>
        </div>
      )}
      <Aviso tipo="error">{error}</Aviso>
    </div>
  );
}

export default function Incidentes({ usuario }) {
  const [lista, setLista] = useState([]);
  const esDueno = usuario.rol === "dueno";

  async function cargar() { setLista(await api("/incidentes")); }
  useEffect(() => { cargar().catch(() => {}); }, []);

  const columnas = ["#", "Fecha", "Tipo", "Gravedad", "Estado", "Descripción"];
  if (esDueno) columnas.splice(2, 0, "Reportó");
  if (esDueno) columnas.push("Acción");

  return (
    <div className="space-y-6">
      <FormularioReporte alCrear={cargar} />
      <Tarjeta titulo={esDueno ? "Todos los incidentes" : "Mis incidentes"}>
        {esDueno && (
          <a href="/api/exportar/incidentes.csv"
            className="inline-block mb-4 px-4 py-2 rounded-sm text-sm font-semibold border border-concreto-700 hover:bg-concreto-800">
            Descargar CSV
          </a>
        )}
        <Tabla
          columnas={columnas}
          vacio="No hay incidentes registrados."
          filas={lista.map((i) => {
            const celdas = [
              i.id, fechaLocal(i.creado_en), TIPOS[i.tipo],
              <Etiqueta tono={TONO_SEVERIDAD[i.severidad]}>{i.severidad}</Etiqueta>,
              <Etiqueta tono={TONO_ESTADO[i.estado]}>{NOMBRE_ESTADO[i.estado]}</Etiqueta>,
              <span className="text-opaco">{i.descripcion}</span>,
            ];
            if (esDueno) celdas.splice(2, 0, i.reportado_por);
            if (esDueno) celdas.push(<AccionesDueno incidente={i} alCambiar={cargar} />);
            return { id: i.id, celdas };
          })}
        />
      </Tarjeta>
    </div>
  );
}
