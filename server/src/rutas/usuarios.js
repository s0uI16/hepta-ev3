import { Router } from "express";
import { exigirRol, hashearClave, claveValida } from "../auth.js";
import { registrarAcceso } from "../db.js";

export function rutasUsuarios(db, exigir) {
  const router = Router();
  const soloDueno = [exigir, exigirRol("dueno")];

  // GET /api/usuarios — nunca devuelve hash_clave
  router.get("/", ...soloDueno, (req, res) => {
    const filas = db
      .prepare(
        `SELECT u.id, u.usuario, u.nombre, u.rol, u.activo, u.creado_en,
                (SELECT MAX(fecha) FROM registro_accesos r WHERE r.usuario_id = u.id AND r.evento = 'login') AS ultimo_login
         FROM usuarios u ORDER BY u.activo DESC, u.nombre`
      )
      .all();
    res.json(filas);
  });

  // POST /api/usuarios — crea una cuenta individual para un trabajador
  router.post("/", ...soloDueno, (req, res) => {
    const usuario = String(req.body?.usuario ?? "").trim().toLowerCase();
    const nombre = String(req.body?.nombre ?? "").trim();
    const clave = req.body?.clave;

    if (!/^[a-z0-9._-]{3,30}$/.test(usuario)) {
      return res.status(400).json({ error: "El usuario debe tener 3 a 30 caracteres: letras, números, punto, guion o guion bajo" });
    }
    if (nombre.length < 2 || nombre.length > 60) {
      return res.status(400).json({ error: "Ingresa el nombre del trabajador" });
    }
    if (!claveValida(clave)) {
      return res.status(400).json({ error: "La contraseña inicial debe tener al menos 8 caracteres" });
    }

    const existe = db.prepare("SELECT id FROM usuarios WHERE usuario = ?").get(usuario);
    if (existe) return res.status(409).json({ error: "Ese nombre de usuario ya existe" });

    const info = db
      .prepare("INSERT INTO usuarios (usuario, nombre, rol, hash_clave) VALUES (?, ?, 'trabajador', ?)")
      .run(usuario, nombre, hashearClave(clave));

    registrarAcceso(db, {
      usuarioId: req.usuario.id,
      usuarioTexto: req.usuario.usuario,
      evento: "cuenta_creada",
      detalle: `Cuenta '${usuario}' creada`,
    });

    res.status(201).json({ id: info.lastInsertRowid, usuario, nombre, rol: "trabajador", activo: 1 });
  });

  // POST /api/usuarios/:id/revocar — cierra el acceso y todas sus sesiones, y deja constancia
  router.post("/:id/revocar", ...soloDueno, (req, res) => {
    const inicio = Date.now();
    const id = Number(req.params.id);
    const motivo = String(req.body?.motivo ?? "").trim().slice(0, 200) || null;

    const objetivo = db.prepare("SELECT id, usuario, rol, activo FROM usuarios WHERE id = ?").get(id);
    if (!objetivo) return res.status(404).json({ error: "Usuario no encontrado" });
    if (objetivo.id === req.usuario.id) {
      return res.status(400).json({ error: "No puedes revocar tu propio acceso" });
    }
    if (!objetivo.activo) return res.status(409).json({ error: "Ese acceso ya estaba revocado" });

    const ejecutar = db.transaction(() => {
      db.prepare("UPDATE usuarios SET activo = 0 WHERE id = ?").run(id);
      db.prepare("DELETE FROM sesiones WHERE usuario_id = ?").run(id);
      const ms = Date.now() - inicio;
      db.prepare(
        "INSERT INTO revocaciones (usuario_id, ejecutado_por, motivo, ms_en_ejecutar) VALUES (?, ?, ?, ?)"
      ).run(id, req.usuario.id, motivo, ms);
      registrarAcceso(db, {
        usuarioId: req.usuario.id,
        usuarioTexto: req.usuario.usuario,
        evento: "acceso_revocado",
        detalle: `Acceso de '${objetivo.usuario}' revocado${motivo ? `: ${motivo}` : ""}`,
      });
      return ms;
    });

    const ms = ejecutar();
    res.json({ ok: true, usuario: objetivo.usuario, ms_en_ejecutar: ms });
  });

  // POST /api/usuarios/:id/reactivar
  router.post("/:id/reactivar", ...soloDueno, (req, res) => {
    const id = Number(req.params.id);
    const objetivo = db.prepare("SELECT id, usuario, activo FROM usuarios WHERE id = ?").get(id);
    if (!objetivo) return res.status(404).json({ error: "Usuario no encontrado" });
    if (objetivo.activo) return res.status(409).json({ error: "Ese acceso ya está activo" });

    db.prepare("UPDATE usuarios SET activo = 1 WHERE id = ?").run(id);
    registrarAcceso(db, {
      usuarioId: req.usuario.id,
      usuarioTexto: req.usuario.usuario,
      evento: "acceso_reactivado",
      detalle: `Acceso de '${objetivo.usuario}' reactivado`,
    });
    res.json({ ok: true });
  });

  // GET /api/usuarios/revocaciones — acta de revocaciones
  router.get("/revocaciones", ...soloDueno, (req, res) => {
    const filas = db
      .prepare(
        `SELECT r.id, r.fecha, r.motivo, r.ms_en_ejecutar,
                u.usuario AS revocado, e.usuario AS ejecutado_por
         FROM revocaciones r
         JOIN usuarios u ON u.id = r.usuario_id
         JOIN usuarios e ON e.id = r.ejecutado_por
         ORDER BY r.id DESC`
      )
      .all();
    res.json(filas);
  });

  return router;
}
