export function Tarjeta({ titulo, acento = "oxido", children }) {
  const bordes = { oxido: "border-l-oxido", acceso: "border-l-acceso", alerta: "border-l-alerta" };
  return (
    <div className={`bg-concreto-900 border border-concreto-800 border-l-4 ${bordes[acento]} rounded-sm p-5`}>
      {titulo && <h2 className="font-display text-lg font-semibold mb-3">{titulo}</h2>}
      {children}
    </div>
  );
}

export function Tabla({ columnas, filas, vacio = "Sin registros." }) {
  if (filas.length === 0) return <p className="text-sm text-opaco py-4">{vacio}</p>;
  return (
    <div className="tabla-scroll rounded-sm border border-concreto-800">
      <table className="w-full min-w-tabla text-sm border-collapse">
        <thead>
          <tr className="bg-concreto-900 text-opaco">
            {columnas.map((c) => (
              <th key={c} className="text-left font-medium py-2.5 px-3 whitespace-nowrap">{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filas.map((f) => (
            <tr key={f.id} className="border-t border-concreto-800">
              {f.celdas.map((c, j) => (
                <td key={j} className="py-2.5 px-3 align-top">{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const COLORES = {
  acceso: "bg-acceso/15 text-acceso",
  aviso: "bg-aviso/15 text-aviso",
  alerta: "bg-alerta/15 text-alerta",
  neutro: "bg-concreto-800 text-opaco",
};

export function Etiqueta({ tono = "neutro", children }) {
  return <span className={`text-xs font-mono px-2 py-0.5 rounded-full ${COLORES[tono]}`}>{children}</span>;
}

export function Boton({ variante = "primario", className = "", ...props }) {
  const estilos = {
    primario: "bg-oxido text-concreto-950 hover:bg-oxido-600",
    secundario: "border border-concreto-700 text-hueso hover:bg-concreto-800",
    peligro: "bg-alerta text-concreto-950 hover:opacity-90",
  };
  return (
    <button
      className={`px-4 py-2 rounded-sm text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed ${estilos[variante]} ${className}`}
      {...props}
    />
  );
}

export function Campo({ etiqueta, children }) {
  return (
    <label className="block">
      <span className="block text-xs text-opaco mb-1">{etiqueta}</span>
      {children}
    </label>
  );
}

export const claseInput =
  "w-full bg-concreto-950 border border-concreto-700 rounded-sm px-3 py-2 text-sm text-hueso placeholder:text-opaco focus:border-oxido";

export function Aviso({ tipo, children }) {
  if (!children) return null;
  const tonos = tipo === "error" ? "bg-alerta/10 text-alerta" : "bg-acceso/10 text-acceso";
  return <p role="alert" className={`text-sm rounded-sm px-3 py-2 ${tonos}`}>{children}</p>;
}
