import { useState } from "react";
import { api } from "../lib/api";
import { Boton, Campo, claseInput, Aviso } from "./ui";

export default function Login({ mensajeInicial, alEntrar }) {
  const [usuario, setUsuario] = useState("");
  const [clave, setClave] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function enviar(e) {
    e.preventDefault();
    setError("");
    setEnviando(true);
    try {
      const r = await api("/sesion/login", { metodo: "POST", cuerpo: { usuario, clave } });
      alEntrar(r.usuario);
    } catch (err) {
      setError(err.message);
      setClave("");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="min-h-screen bg-pegboard bg-pegboard-tam flex items-center justify-center px-5">
      <div className="w-full max-w-sm">
        <p className="font-mono text-xs text-oxido mb-3">CONTROL DE ACCESOS</p>
        <h1 className="font-display text-4xl font-semibold mb-2">Hepta<span className="text-oxido">.</span></h1>
        <p className="text-opaco text-sm mb-8">Cada trabajador entra con su propia cuenta.</p>

        <form onSubmit={enviar} className="bg-concreto-900 border border-concreto-800 rounded-sm p-5 space-y-4">
          <Aviso tipo="error">{error || mensajeInicial}</Aviso>
          <Campo etiqueta="Usuario">
            <input className={claseInput} value={usuario} onChange={(e) => setUsuario(e.target.value)}
              autoComplete="username" autoFocus required />
          </Campo>
          <Campo etiqueta="Contraseña">
            <input className={claseInput} type="password" value={clave} onChange={(e) => setClave(e.target.value)}
              autoComplete="current-password" required />
          </Campo>
          <Boton type="submit" disabled={enviando} className="w-full">
            {enviando ? "Entrando..." : "Entrar"}
          </Boton>
        </form>
      </div>
    </div>
  );
}
