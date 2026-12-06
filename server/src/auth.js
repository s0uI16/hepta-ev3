import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { registrarAcceso } from "./db.js";

export const NOMBRE_COOKIE = "hepta_sesion";

export function hashearClave(clave) {
  return bcrypt.hashSync(clave, 12);
}

export function claveValida(clave) {
  return typeof clave === "string" && clave.length >= 8 && clave.length <= 72;
}

function leerCookie(req, nombre) {
  const cabecera = req.headers.cookie;
  if (!cabecera) return null;
  for (const par of cabecera.split(";")) {
    const [k, ...v] = par.trim().split("=");
    if (k === nombre) return decodeURIComponent(v.join("="));
  }
  return null;
}

export function opcionesCookie(maxAgeSeg) {
  return `HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAgeSeg}`;
}

export function crearSesion(db, usuarioId) {
  const token = crypto.randomBytes(32).toString("hex");
  db.prepare("INSERT INTO sesiones (token, usuario_id, ultima_accion) VALUES (?, ?, ?)").run(
    token,
    usuarioId,
    Date.now()
  );
  return token;
}

function hashToken(token) {
  return crypto
    .createHash("sha256")
    .update(token)
    .digest("hex");
}

export function invalidarSesiones(db, usuarioId, motivo) {
  const ahora = Date.now();

  // Conservar el motivo durante 24 horas.
  const expiracion = ahora + 24 * 60 * 60 * 1000;

  db.prepare(
    "DELETE FROM sesiones_invalidadas WHERE expira_en <= ?"
  ).run(ahora);

  const sesiones = db.prepare(
    "SELECT token FROM sesiones WHERE usuario_id = ?"
  ).all(usuarioId);

  const registrar = db.prepare(
    `INSERT OR REPLACE INTO sesiones_invalidadas
     (token_hash, motivo, expira_en)
     VALUES (?, ?, ?)`
  );

  for (const sesion of sesiones) {
    registrar.run(
      hashToken(sesion.token),
      motivo,
      expiracion
    );
  }

  db.prepare(
    "DELETE FROM sesiones WHERE usuario_id = ?"
  ).run(usuarioId);

  return sesiones.length;
}

// Intentos fallidos por usuario: bloqueo temporal tras 5 fallos seguidos.
const intentos = new Map();
const MAX_INTENTOS = 5;
const BLOQUEO_MS = 5 * 60 * 1000;

export function estaBloqueado(usuario) {
  const r = intentos.get(usuario);
  if (!r) return false;
  if (r.hasta && r.hasta > Date.now()) return true;
  if (r.hasta && r.hasta <= Date.now()) intentos.delete(usuario);
  return false;
}

export function registrarFallo(usuario) {
  const r = intentos.get(usuario) ?? { cuenta: 0, hasta: 0 };
  r.cuenta += 1;
  if (r.cuenta >= MAX_INTENTOS) r.hasta = Date.now() + BLOQUEO_MS;
  intentos.set(usuario, r);
}

export function limpiarFallos(usuario) {
  intentos.delete(usuario);
}

export function reiniciarBloqueos() {
  intentos.clear();
}

// Middleware: exige sesión válida, usuario activo y sin exceder la inactividad.
export function exigirSesion(db, minutosInactividad) {
  const limiteMs = minutosInactividad * 60 * 1000;

  return (req, res, next) => {
    const token = leerCookie(req, NOMBRE_COOKIE);
    if (!token) return res.status(401).json({ error: "Sesión requerida" });

    const fila = db
      .prepare(
        `SELECT s.token, s.ultima_accion, u.id, u.usuario, u.nombre, u.rol, u.activo
         FROM sesiones s JOIN usuarios u ON u.id = s.usuario_id
         WHERE s.token = ?`
      )
      .get(token);

  if (!fila) {
    const invalidada = db.prepare(
      `SELECT motivo FROM sesiones_invalidadas
      WHERE token_hash = ? AND expira_en > ?`
    ).get(hashToken(token), Date.now());

    res.setHeader(
      "Set-Cookie",
      `${NOMBRE_COOKIE}=; ${opcionesCookie(0)}`
    );

    return res.status(401).json({
      error: invalidada?.motivo
       ?? "Sesión inválida. Vuelve a iniciar sesión.",
    });
  }

    // Revocación: si el dueño desactivó la cuenta, la sesión deja de responder al instante.
    if (!fila.activo) {
      db.prepare("DELETE FROM sesiones WHERE token = ?").run(token);
      return res.status(401).json({ error: "Acceso revocado" });
    }

    if (Date.now() - fila.ultima_accion > limiteMs) {
      db.prepare("DELETE FROM sesiones WHERE token = ?").run(token);
      registrarAcceso(db, {
        usuarioId: fila.id,
        usuarioTexto: fila.usuario,
        evento: "sesion_expirada",
        detalle: `Más de ${minutosInactividad} min de inactividad`,
      });
      return res.status(401).json({ error: "Sesión expirada por inactividad" });
    }

    db.prepare("UPDATE sesiones SET ultima_accion = ? WHERE token = ?").run(Date.now(), token);
    req.usuario = { id: fila.id, usuario: fila.usuario, nombre: fila.nombre, rol: fila.rol };
    req.token = token;
    next();
  };
}

// Middleware: el rol se valida aquí, en el servidor. Ocultar un botón en pantalla no protege nada.
export function exigirRol(...rolesPermitidos) {
  return (req, res, next) => {
    if (!rolesPermitidos.includes(req.usuario.rol)) {
      return res.status(403).json({ error: "No tienes permiso para esta acción" });
    }
    next();
  };
}
