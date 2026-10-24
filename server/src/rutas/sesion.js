import { Router } from "express";
import bcrypt from "bcryptjs";
import { registrarAcceso } from "../db.js";
import {
  NOMBRE_COOKIE,
  opcionesCookie,
  crearSesion,
  estaBloqueado,
  registrarFallo,
  limpiarFallos,
} from "../auth.js";

// Hash falso para igualar el tiempo de respuesta cuando el usuario no existe
// (evita que se pueda adivinar qué usuarios existen midiendo la demora).
const HASH_FALSO = bcrypt.hashSync("no-existe-este-usuario", 12);

export function rutasSesion(db, exigir, minutosSesion) {
  const router = Router();

  router.post("/login", (req, res) => {
    const usuario = String(req.body?.usuario ?? "").trim().toLowerCase();
    const clave = String(req.body?.clave ?? "");

    if (!usuario || !clave) {
      return res.status(400).json({ error: "Ingresa usuario y contraseña" });
    }

    if (estaBloqueado(usuario)) {
      registrarAcceso(db, { usuarioTexto: usuario, evento: "login_bloqueado" });
      return res.status(429).json({ error: "Demasiados intentos. Espera 5 minutos e inténtalo de nuevo." });
    }

    const fila = db.prepare("SELECT * FROM usuarios WHERE usuario = ?").get(usuario);
    const coincide = bcrypt.compareSync(clave, fila?.hash_clave ?? HASH_FALSO);

    if (!fila || !coincide) {
      registrarFallo(usuario);
      registrarAcceso(db, { usuarioId: fila?.id ?? null, usuarioTexto: usuario, evento: "login_fallido" });
      return res.status(401).json({ error: "Usuario o contraseña incorrectos" });
    }

    if (!fila.activo) {
      registrarAcceso(db, {
        usuarioId: fila.id,
        usuarioTexto: usuario,
        evento: "login_rechazado_revocado",
      });
      return res.status(403).json({ error: "Tu acceso fue revocado. Habla con el dueño del local." });
    }

    limpiarFallos(usuario);
    const token = crearSesion(db, fila.id);
    registrarAcceso(db, { usuarioId: fila.id, usuarioTexto: usuario, evento: "login" });

    res.setHeader("Set-Cookie", `${NOMBRE_COOKIE}=${token}; ${opcionesCookie(minutosSesion * 60)}`);
    res.json({ usuario: { id: fila.id, usuario: fila.usuario, nombre: fila.nombre, rol: fila.rol } });
  });

  router.post("/logout", exigir, (req, res) => {
    db.prepare("DELETE FROM sesiones WHERE token = ?").run(req.token);
    registrarAcceso(db, { usuarioId: req.usuario.id, usuarioTexto: req.usuario.usuario, evento: "logout" });
    res.setHeader("Set-Cookie", `${NOMBRE_COOKIE}=; ${opcionesCookie(0)}`);
    res.json({ ok: true });
  });

  router.get("/yo", exigir, (req, res) => {
    res.json({ usuario: req.usuario });
  });

  return router;
}
