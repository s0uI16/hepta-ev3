import { Router } from "express";
import { exigirRol } from "../auth.js";
import { registrarAcceso } from "../db.js";

export const MODULOS = {
  caja: "Caja",
  pedidos: "Pedidos e inventario",
  whatsapp: "WhatsApp Business",
};

export function rutasAccesos(db, exigir) {
  const router = Router();

  // POST /api/accesos/modulo — el trabajador entra a un módulo del negocio y queda registrado
  router.post("/modulo", exigir, (req, res) => {
    const modulo = String(req.body?.modulo ?? "");
    if (!Object.hasOwn(MODULOS, modulo)) {
      return res.status(400).json({ error: "Módulo no válido" });
    }
    registrarAcceso(db, {
      usuarioId: req.usuario.id,
      usuarioTexto: req.usuario.usuario,
      evento: "acceso_modulo",
      modulo,
    });
    res.status(201).json({ ok: true, modulo: MODULOS[modulo] });
  });

  // GET /api/accesos/mios — cada trabajador ve solo su propio historial
  router.get("/mios", exigir, (req, res) => {
    const filas = db
      .prepare(
        `SELECT id, evento, modulo, detalle, fecha FROM registro_accesos
         WHERE usuario_id = ? ORDER BY id DESC LIMIT 50`
      )
      .all(req.usuario.id);
    res.json(filas);
  });

  // GET /api/accesos — registro completo, solo el dueño. Filtros: usuario, evento, modulo, desde, hasta
  router.get("/", exigir, exigirRol("dueno"), (req, res) => {
    const { usuario, evento, modulo, desde, hasta } = req.query;
    const condiciones = [];
    const valores = [];

    if (usuario) { condiciones.push("usuario_texto = ?"); valores.push(String(usuario).toLowerCase()); }
    if (evento) { condiciones.push("evento = ?"); valores.push(String(evento)); }
    if (modulo) { condiciones.push("modulo = ?"); valores.push(String(modulo)); }
    if (desde) { condiciones.push("date(fecha) >= date(?)"); valores.push(String(desde)); }
    if (hasta) { condiciones.push("date(fecha) <= date(?)"); valores.push(String(hasta)); }

    const donde = condiciones.length ? "WHERE " + condiciones.join(" AND ") : "";
    const filas = db
      .prepare(
        `SELECT id, usuario_texto AS usuario, evento, modulo, detalle, fecha
         FROM registro_accesos ${donde} ORDER BY id DESC LIMIT 500`
      )
      .all(...valores);
    res.json(filas);
  });

  return router;
}
