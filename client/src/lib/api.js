// Cliente HTTP único. Si el servidor responde 401 en cualquier llamada
// (sesión expirada o acceso revocado), avisa a la app para volver al login.
let alSesionPerdida = () => {};

export function registrarSesionPerdida(fn) {
  alSesionPerdida = fn;
}

export class ErrorApi extends Error {
  constructor(mensaje, status) {
    super(mensaje);
    this.status = status;
  }
}

export async function api(ruta, { metodo = "GET", cuerpo } = {}) {
  let res;
  try {
    res = await fetch("/api" + ruta, {
      method: metodo,
      credentials: "same-origin",
      headers: cuerpo ? { "Content-Type": "application/json" } : undefined,
      body: cuerpo ? JSON.stringify(cuerpo) : undefined,
    });
  } catch {
    throw new ErrorApi("No se pudo conectar con el servidor", 0);
  }

  const datos = await res.json().catch(() => ({}));

  if (
    res.status === 401 &&
    ruta !== "/sesion/login" &&
    datos.error !== "Sesión requerida"
  ) {
    alSesionPerdida(datos.error ?? "Tu sesión terminó");
  }

  if (!res.ok)
    throw new ErrorApi(datos.error ?? "Ocurrió un error", res.status);
  return datos;
}

export function fechaLocal(texto) {
  if (!texto) return "—";
  // SQLite entrega 'YYYY-MM-DD HH:MM:SS' en UTC
  const d = new Date(texto.replace(" ", "T") + "Z");
  return d.toLocaleString("es-CL", { dateStyle: "short", timeStyle: "short" });
}
