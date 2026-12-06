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
  const [menuAbierto, setMenuAbierto] = useState(false);

  useEffect(() => {
    registrarSesionPerdida((mensaje) => {
      setUsuario(null);
      setMenuAbierto(false);
      setMensajeLogin(mensaje);
    });

    api("/sesion/yo")
      .then((r) => entrar(r.usuario))
      .catch((err) => {
        if (err.status !== 401) {
          setMensajeLogin(err.message);
        }
      })
      .finally(() => setCargando(false));
  }, []);

  function entrar(u) {
    setMensajeLogin("");
    setUsuario(u);
    setMenuAbierto(false);
    setVista(u.rol === "dueno" ? "panel" : "modulos");
  }

  function navegar(destino) {
    setVista(destino);
    setMenuAbierto(false);
  }

  async function salir() {
    try {
      await api("/sesion/logout", { metodo: "POST" });
      setUsuario(null);
      setMenuAbierto(false);
      setMensajeLogin("");
    } catch (err) {
      setMensajeLogin(err.message);
    }
  }

  if (cargando) {
    return (
      <main
        className="min-h-screen flex items-center justify-center"
        role="status"
      >
        Comprobando sesión...
      </main>
    );
  }

  if (!usuario) {
    return (
      <Login
        mensajeInicial={mensajeLogin}
        alEntrar={entrar}
      />
    );
  }

  const vistas =
    usuario.rol === "dueno"
      ? VISTAS_DUENO
      : VISTAS_TRABAJADOR;

  return (
    <div className="min-h-screen min-w-0">
      <header className="sticky top-0 z-10 border-b border-concreto-800 bg-concreto-950">

        <div className="max-w-5xl mx-auto px-4 md:px-5 min-h-16 flex items-center gap-3">

          <span className="font-display font-bold text-lg">
            Hepta<span className="text-oxido">.</span>
          </span>

          <nav
            aria-label="Navegación principal"
            className="hidden md:flex gap-1 flex-1"
          >
            {vistas.map((v) => (
              <button
                key={v.id}
                onClick={() => navegar(v.id)}
                aria-current={vista === v.id ? "page" : undefined}
                className={`min-h-11 px-3 rounded-sm text-sm ${
                  vista === v.id
                    ? "bg-concreto-800 text-hueso"
                    : "text-opaco hover:text-hueso"
                }`}
              >
                {v.etiqueta}
              </button>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2">

            <span className="hidden lg:inline text-sm text-opaco">
              {usuario.nombre}
            </span>

            <Etiqueta
              tono={usuario.rol === "dueno" ? "aviso" : "neutro"}
            >
              {usuario.rol === "dueno" ? "Dueño" : "Trabajador"}
            </Etiqueta>

            <Boton
              variante="secundario"
              className="hidden md:inline-flex items-center"
              onClick={salir}
            >
              Salir
            </Boton>

            <button
              type="button"
              aria-label={menuAbierto ? "Cerrar menú" : "Abrir menú"}
              aria-expanded={menuAbierto}
              aria-controls="menu-movil"
              onClick={() => setMenuAbierto(!menuAbierto)}
              className="md:hidden min-w-11 min-h-11 border border-concreto-700 rounded-sm"
            >
              {menuAbierto ? "✕" : "☰"}
            </button>

          </div>
        </div>

        {menuAbierto && (
          <nav
            id="menu-movil"
            aria-label="Navegación móvil"
            className="md:hidden border-t border-concreto-800 p-4 space-y-2"
          >
            <p className="text-sm text-opaco break-words">
              {usuario.nombre}
            </p>

            {vistas.map((v) => (
              <button
                key={v.id}
                onClick={() => navegar(v.id)}
                aria-current={vista === v.id ? "page" : undefined}
                className={`block w-full min-h-11 text-left px-4 rounded-sm ${
                  vista === v.id
                    ? "bg-concreto-800 text-hueso"
                    : "text-opaco"
                }`}
              >
                {v.etiqueta}
              </button>
            ))}

            <Boton
              variante="secundario"
              className="w-full"
              onClick={salir}
            >
              Cerrar sesión
            </Boton>
          </nav>
        )}
      </header>

      <main className="max-w-5xl min-w-0 mx-auto px-4 md:px-5 py-5 md:py-8">

        {mensajeLogin && (
          <p role="alert" className="mb-4 text-alerta">
            {mensajeLogin}
          </p>
        )}

        {vista === "panel" && <Panel />}
        {vista === "usuarios" && <Usuarios usuario={usuario} />}
        {vista === "accesos" && <Accesos />}
        {vista === "modulos" && <Modulos />}
        {vista === "incidentes" && <Incidentes usuario={usuario} />}

      </main>
    </div>
  );
}