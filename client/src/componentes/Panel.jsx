import { useEffect, useState } from "react";
import { api } from "../lib/api";
import { Tarjeta, Boton, Aviso, Etiqueta } from "./ui";
import { FilaAcciones } from "./Usuarios";

function Indicador({ titulo, valor, nota, acento }) {
  return (
    <Tarjeta acento={acento}>
      <p className="text-xs text-opaco mb-1">{titulo}</p>
      <p className="font-display text-3xl font-semibold">{valor}</p>
      <p className="text-xs text-opaco mt-2">{nota}</p>
    </Tarjeta>
  );
}

export default function Panel({ usuario }) {
  const [datos, setDatos] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  async function cargar() {
    setCargando(true);
    setError("");

    try {
      const [usuarios, incidentes, revocaciones] = await Promise.all([
        api("/usuarios"),
        api("/incidentes"),
        api("/usuarios/revocaciones"),
      ]);

      setDatos({ usuarios, incidentes, revocaciones });
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    let activo = true;

    Promise.all([
      api("/usuarios"),
      api("/incidentes"),
      api("/usuarios/revocaciones"),
    ])
      .then(([usuarios, incidentes, revocaciones]) => {
        if (activo) {
          setDatos({ usuarios, incidentes, revocaciones });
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

  if (cargando) {
    return (
      <p role="status" className="text-opaco">
        Cargando indicadores...
      </p>
    );
  }

  if (error) {
    return (
      <div className="space-y-3">
        <Aviso tipo="error">{error}</Aviso>
        <Boton onClick={cargar}>Reintentar</Boton>
      </div>
    );
  }

  if (!datos) {
    return <p>No hay datos disponibles.</p>;
  }

  const activos = datos.usuarios.filter((u) => u.activo);

  const trabajadores = activos.filter((u) => u.rol === "trabajador");

  const abiertos = datos.incidentes.filter(
    (i) => i.estado !== "cerrado",
  ).length;

  const ultima = datos.revocaciones[0];

  return (
    <div className="space-y-6 min-w-0">
      <div>
        <h1 className="font-display text-2xl font-semibold">
          Panel de control
        </h1>
        <p className="text-sm text-opaco mt-1">
          Resumen de accesos y seguridad del local.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Indicador
          titulo="Cuentas individuales activas"
          valor={activos.length}
          nota="Antes: una clave compartida."
          acento="acceso"
        />

        <Indicador
          titulo="Incidentes abiertos"
          valor={abiertos}
          nota={`${datos.incidentes.length} registrados en total.`}
          acento={abiertos ? "alerta" : "acceso"}
        />

        <Indicador
          titulo="Accesos revocados"
          valor={datos.revocaciones.length}
          nota={ultima ? `Último: ${ultima.revocado}` : "Ninguno todavía."}
        />

        <Indicador
          titulo="Última revocación"
          valor={ultima ? `${ultima.ms_en_ejecutar} ms` : "—"}
          nota="Tiempo técnico del servidor, no del proceso completo."
        />
      </div>

      <Tarjeta titulo="Revocación rápida" acento="alerta">
        <p className="text-sm text-opaco mb-4">
          Revoca el acceso de un trabajador directamente desde el panel.
        </p>

        {trabajadores.length === 0 ? (
          <p className="text-opaco">
            No hay trabajadores activos para revocar.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {trabajadores.map((u) => (
              <article
                key={u.id}
                className="min-w-0 border border-concreto-800 rounded-sm p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-semibold break-words">{u.nombre}</h3>
                  <Etiqueta tono="acceso">Activo</Etiqueta>
                </div>

                <p className="text-sm text-opaco break-all">{u.usuario}</p>

                <FilaAcciones
                  usuario={u}
                  miId={usuario.id}
                  alCambiar={cargar}
                />
              </article>
            ))}
          </div>
        )}
      </Tarjeta>
    </div>
  );
}
