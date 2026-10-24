import { useEffect, useState } from "react";
import { api } from "../lib/api";
import { Tarjeta } from "./ui";

function Indicador({ titulo, valor, nota, acento }) {
  return (
    <Tarjeta acento={acento}>
      <p className="text-xs text-opaco mb-1">{titulo}</p>
      <p className="font-display text-3xl font-semibold">{valor}</p>
      <p className="text-xs text-opaco mt-2">{nota}</p>
    </Tarjeta>
  );
}

// Los mismos indicadores que la propuesta se comprometió a medir (sección 03).
export default function Panel() {
  const [datos, setDatos] = useState(null);

  useEffect(() => {
    Promise.all([api("/usuarios"), api("/incidentes"), api("/usuarios/revocaciones")])
      .then(([usuarios, incidentes, revocaciones]) => setDatos({ usuarios, incidentes, revocaciones }))
      .catch(() => {});
  }, []);

  if (!datos) return <p className="text-opaco">Cargando...</p>;

  const activos = datos.usuarios.filter((u) => u.activo);
  const abiertos = datos.incidentes.filter((i) => i.estado !== "cerrado").length;
  const ultima = datos.revocaciones[0];

  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <Indicador titulo="Cuentas individuales activas" valor={activos.length}
        nota="Antes: 1 clave compartida por todo el personal." acento="acceso" />
      <Indicador titulo="Incidentes abiertos" valor={abiertos}
        nota={`${datos.incidentes.length} registrados en total.`} acento={abiertos ? "alerta" : "acceso"} />
      <Indicador titulo="Accesos revocados" valor={datos.revocaciones.length}
        nota={ultima ? `Último: ${ultima.revocado}` : "Ninguno todavía."} />
      <Indicador titulo="Última revocación" valor={ultima ? `${ultima.ms_en_ejecutar} ms` : "—"}
        nota="Meta: menos de 5 minutos desde que el dueño lo decide." />
    </div>
  );
}
