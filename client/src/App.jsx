import { useEffect, useState } from "react";
import { api, registrarSesionPerdida } from "./lib/api";
import Login from "./componentes/Login";
import Modulos from "./componentes/Modulos";
import Incidentes from "./componentes/Incidentes";
import Usuarios from "./componentes/Usuarios";
import Accesos from "./componentes/Accesos";
import Panel from "./componentes/Panel";
import { Boton, Etiqueta } from "./componentes/ui";

const VISTAS_DUENO = [
  { id: "panel", etiqueta: "Panel" },
  { id: "usuarios", etiqueta: "Cuentas" },
  { id: "accesos", etiqueta: "Accesos" },
  { id: "incidentes", etiqueta: "Incidentes" },
];
const VISTAS_TRABAJADOR = [
  { id: "modulos", etiqueta: "Mis módulos" },
  { id: "incidentes", etiqueta: "Incidentes" },
];

export default function App() {
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [vista, setVista] = useState(null);
  const [mensajeLogin, setMensajeLogin] = useState("");

  useEffect(() => {
    registrarSesionPerdida((mensaje) => {
      setUsuario(null);
      setMensajeLogin(mensaje);
    });
    api("/sesion/yo")
      .then((r) => entrar(r.usuario))
      .catch(() => {})
      .finally(() => setCargando(false));
  }, []);

  function entrar(u) {
    setMensajeLogin("");
    setUsuario(u);
    setVista(u.rol === "dueno" ? "panel" : "modulos");
  }

  async function salir() {
    await api("/sesion/logout", { metodo: "POST" }).catch(() => {});
    setUsuario(null);
    setMensajeLogin("");
  }

  if (cargando) return null;
  if (!usuario) return <Login mensajeInicial={mensajeLogin} alEntrar={entrar} />;

  const vistas = usuario.rol === "dueno" ? VISTAS_DUENO : VISTAS_TRABAJADOR;

  return (
    <div className="min-h-screen">
      <header className="border-b border-concreto-800 bg-concreto-950/90 sticky top-0 z-10 backdrop-blur">
        <div className="max-w-5xl mx-auto px-5 h-14 flex items-center gap-4">
          <span className="font-display font-bold text-lg">Hepta<span className="text-oxido">.</span></span>
          <nav className="flex gap-1 overflow-x-auto flex-1">
            {vistas.map((v) => (
              <button key={v.id} onClick={() => setVista(v.id)}
                className={`px-3 py-1.5 rounded-full text-sm whitespace-nowrap ${
                  vista === v.id ? "bg-concreto-800 text-hueso" : "text-opaco hover:text-hueso"
                }`}>
                {v.etiqueta}
              </button>
            ))}
          </nav>
          <div className="flex items-center gap-3 shrink-0">
            <span className="text-sm text-opaco hidden sm:inline">{usuario.nombre}</span>
            <Etiqueta tono={usuario.rol === "dueno" ? "aviso" : "neutro"}>
              {usuario.rol === "dueno" ? "Dueño" : "Trabajador"}
            </Etiqueta>
            <Boton variante="secundario" className="!px-3 !py-1.5" onClick={salir}>Salir</Boton>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-5 py-8">
        {vista === "panel" && <Panel />}
        {vista === "usuarios" && <Usuarios usuario={usuario} />}
        {vista === "accesos" && <Accesos />}
        {vista === "modulos" && <Modulos />}
        {vista === "incidentes" && <Incidentes usuario={usuario} />}
      </main>
    </div>
  );
}
