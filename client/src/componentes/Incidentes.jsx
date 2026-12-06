import { useEffect, useState } from "react";
import { api, fechaLocal } from "../lib/api";
import { Tarjeta, Boton, Campo, claseInput, Aviso, Etiqueta } from "./ui";

const TIPOS = {
  acceso_indebido: "Acceso indebido",
  dato_extraviado: "Dato extraviado",
  phishing: "Correo o mensaje sospechoso",
  otro: "Otro",
};

const TONO_SEVERIDAD = {
  baja: "neutro",
  media: "aviso",
  alta: "alerta",
};

const TONO_ESTADO = {
  abierto: "alerta",
  en_revision: "aviso",
  cerrado: "acceso",
};

const NOMBRE_ESTADO = {
  abierto: "Abierto",
  en_revision: "En revisión",
  cerrado: "Cerrado",
};

function FormularioReporte({ alCrear }) {
  const [tipo, setTipo] = useState("phishing");
  const [severidad, setSeveridad] = useState("media");
  const [descripcion, setDescripcion] = useState("");
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function enviar(e) {
    e.preventDefault();
    setError("");
    setOk("");

    if (descripcion.trim().length < 10) {
      setError("Describe el incidente con al menos 10 caracteres.");
      return;
    }

    setEnviando(true);

    try {
      await api("/incidentes", {
        metodo: "POST",
        cuerpo: {
          tipo,
          severidad,
          descripcion: descripcion.trim(),
        },
      });

      setDescripcion("");
      setOk("Incidente reportado. El dueño lo revisará.");
      await alCrear();
    } catch (err) {
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Tarjeta titulo="Reportar un incidente">
      <form onSubmit={enviar} className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Campo etiqueta="¿Qué pasó?">
            <select
              className={claseInput}
              value={tipo}
              onChange={(e) => setTipo(e.target.value)}
            >
              {Object.entries(TIPOS).map(([v, n]) => (
                <option key={v} value={v}>
                  {n}
                </option>
              ))}
            </select>
          </Campo>

          <Campo etiqueta="¿Qué tan grave es?">
            <select
              className={claseInput}
              value={severidad}
              onChange={(e) => setSeveridad(e.target.value)}
            >
              <option value="baja">Baja</option>
              <option value="media">Media</option>
              <option value="alta">Alta</option>
            </select>
          </Campo>
        </div>

        <Campo etiqueta="Describe lo ocurrido">
          <textarea
            className={claseInput}
            rows={4}
            value={descripcion}
            minLength={10}
            maxLength={1000}
            onChange={(e) => setDescripcion(e.target.value)}
            required
            placeholder="Ejemplo: recibí un correo sospechoso de un proveedor."
          />
        </Campo>

        <p className="text-xs text-opaco text-right">
          {descripcion.length}/1000 caracteres
        </p>

        <Aviso tipo="error">{error}</Aviso>
        <Aviso>{ok}</Aviso>

        <Boton type="submit" disabled={enviando} className="w-full sm:w-auto">
          {enviando ? "Enviando..." : "Reportar incidente"}
        </Boton>
      </form>
    </Tarjeta>
  );
}

function AccionesDueno({ incidente, alCambiar }) {
  const [cerrando, setCerrando] = useState(false);
  const [nota, setNota] = useState("");
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);

  async function cambiar(estado, notaCierre) {
    setError("");

    if (estado === "cerrado" && (!notaCierre || notaCierre.trim().length < 5)) {
      setError("Indica qué se hizo para resolver el incidente.");
      return;
    }

    setOcupado(true);

    try {
      await api(`/incidentes/${incidente.id}`, {
        metodo: "PATCH",
        cuerpo: {
          estado,
          nota_cierre: notaCierre,
        },
      });

      setCerrando(false);
      setNota("");
      await alCambiar();
    } catch (err) {
      setError(err.message);
    } finally {
      setOcupado(false);
    }
  }

  if (incidente.estado === "cerrado") {
    return (
      <div className="space-y-1">
        <p className="text-sm font-semibold">Nota de cierre</p>

        <p className="text-sm text-opaco break-words">
          {incidente.nota_cierre}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3 min-w-0">
      {!cerrando ? (
        <div className="flex flex-wrap gap-2">
          {incidente.estado === "abierto" && (
            <Boton
              variante="secundario"
              disabled={ocupado}
              onClick={() => cambiar("en_revision")}
            >
              Revisar
            </Boton>
          )}

          <Boton
            variante="secundario"
            disabled={ocupado}
            onClick={() => setCerrando(true)}
          >
            Cerrar incidente
          </Boton>
        </div>
      ) : (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            cambiar("cerrado", nota);
          }}
        >
          <Campo etiqueta="Nota de cierre">
            <textarea
              className={claseInput}
              value={nota}
              onChange={(e) => setNota(e.target.value)}
              rows={3}
              minLength={5}
              required
              placeholder="¿Qué se hizo para resolverlo?"
            />
          </Campo>

          <Boton type="submit" disabled={ocupado} className="w-full">
            {ocupado ? "Guardando..." : "Confirmar cierre"}
          </Boton>

          <Boton
            type="button"
            variante="secundario"
            disabled={ocupado}
            className="w-full"
            onClick={() => setCerrando(false)}
          >
            Cancelar
          </Boton>
        </form>
      )}

      <Aviso tipo="error">{error}</Aviso>
    </div>
  );
}

export default function Incidentes({ usuario }) {
  const [lista, setLista] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  const esDueno = usuario.rol === "dueno";

  async function cargar() {
    setCargando(true);
    setError("");

    try {
      const datos = await api("/incidentes");
      setLista(datos);
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    let activo = true;

    api("/incidentes")
      .then((datos) => {
        if (activo) setLista(datos);
      })
      .catch((err) => {
        if (activo) setError(err.message);
      })
      .finally(() => {
        if (activo) setCargando(false);
      });

    return () => {
      activo = false;
    };
  }, []);

  return (
    <div className="space-y-6 min-w-0">
      <FormularioReporte alCrear={cargar} />

      <Tarjeta titulo={esDueno ? "Todos los incidentes" : "Mis incidentes"}>
        {esDueno && (
          <a
            href="/api/exportar/incidentes.csv"
            className="inline-flex items-center min-h-11 mb-4 px-4 py-2 rounded-sm text-sm font-semibold border border-concreto-700 hover:bg-concreto-800"
          >
            Descargar CSV
          </a>
        )}

        {cargando && (
          <p role="status" className="text-opaco">
            Cargando incidentes...
          </p>
        )}

        {error && (
          <div className="space-y-3">
            <Aviso tipo="error">{error}</Aviso>
            <Boton onClick={cargar}>Reintentar</Boton>
          </div>
        )}

        {!cargando && !error && lista.length === 0 && (
          <p className="text-opaco">No hay incidentes registrados.</p>
        )}

        {!cargando && !error && lista.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {lista.map((i) => (
              <article
                key={i.id}
                className="min-w-0 border border-concreto-800 rounded-sm p-4 space-y-3"
              >
                <div className="flex flex-wrap gap-2 items-center justify-between">
                  <h3 className="font-semibold break-words">
                    #{i.id} — {TIPOS[i.tipo] ?? i.tipo}
                  </h3>

                  <Etiqueta tono={TONO_ESTADO[i.estado]}>
                    {NOMBRE_ESTADO[i.estado]}
                  </Etiqueta>
                </div>

                <p className="text-xs text-opaco">{fechaLocal(i.creado_en)}</p>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm text-opaco">Gravedad:</span>

                  <Etiqueta tono={TONO_SEVERIDAD[i.severidad]}>
                    {i.severidad}
                  </Etiqueta>
                </div>

                {esDueno && (
                  <p className="text-sm text-opaco break-words">
                    Reportado por: {i.reportado_por}
                  </p>
                )}

                <div>
                  <p className="text-sm font-semibold mb-1">Descripción</p>

                  <p className="text-sm break-words whitespace-pre-wrap">
                    {i.descripcion}
                  </p>
                </div>

                {esDueno && (
                  <div className="border-t border-concreto-800 pt-3">
                    <AccionesDueno incidente={i} alCambiar={cargar} />
                  </div>
                )}

                {!esDueno && i.estado === "cerrado" && (
                  <div className="border-t border-concreto-800 pt-3">
                    <p className="text-sm font-semibold">Resolución</p>
                    <p className="text-sm text-opaco break-words">
                      {i.nota_cierre}
                    </p>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </Tarjeta>
    </div>
  );
}
