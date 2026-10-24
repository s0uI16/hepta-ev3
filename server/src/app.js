import express from "express";
import helmet from "helmet";
import path from "node:path";
import fs from "node:fs";
import { exigirSesion } from "./auth.js";
import { rutasSesion } from "./rutas/sesion.js";
import { rutasUsuarios } from "./rutas/usuarios.js";
import { rutasAccesos } from "./rutas/accesos.js";
import { rutasIncidentes } from "./rutas/incidentes.js";
import { rutasExportar } from "./rutas/exportar.js";

export function crearApp(db, { minutosSesion = 15, carpetaCliente = null } = {}) {
  const app = express();
  app.disable("x-powered-by");

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "https://fonts.googleapis.com"],
          fontSrc: ["'self'", "https://fonts.gstatic.com"],
          imgSrc: ["'self'", "data:"],
        },
      },
    })
  );
  app.use(express.json({ limit: "20kb" }));

  const exigir = exigirSesion(db, minutosSesion);

  app.get("/api/salud", (req, res) => res.json({ estado: "ok" }));
  app.use("/api/sesion", rutasSesion(db, exigir, minutosSesion));
  app.use("/api/usuarios", rutasUsuarios(db, exigir));
  app.use("/api/accesos", rutasAccesos(db, exigir));
  app.use("/api/incidentes", rutasIncidentes(db, exigir));
  app.use("/api/exportar", rutasExportar(db, exigir));

  app.use("/api", (req, res) => res.status(404).json({ error: "Ruta no encontrada" }));

  // Si existe el build del cliente, el mismo servidor lo entrega: una sola dirección, un solo comando.
  if (carpetaCliente && fs.existsSync(path.join(carpetaCliente, "index.html"))) {
    app.use(express.static(carpetaCliente));
    app.get("/{*resto}", (req, res) => res.sendFile(path.join(carpetaCliente, "index.html")));
  }

  // Cualquier error inesperado responde sin exponer detalles internos.
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err.type === "entity.parse.failed") return res.status(400).json({ error: "JSON inválido" });
    console.error(err);
    res.status(500).json({ error: "Error interno" });
  });

  return app;
}
