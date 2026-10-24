import "dotenv/config";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { abrirBase } from "./db.js";
import { crearApp } from "./app.js";

const aqui = path.dirname(fileURLToPath(import.meta.url));
const db = abrirBase();
const app = crearApp(db, {
  minutosSesion: Number(process.env.SESSION_MINUTES) || 15,
  carpetaCliente: path.join(aqui, "..", "..", "client", "dist"),
});

const puerto = process.env.PORT || 3001;
app.listen(puerto, () => {
  console.log(`Hepta escuchando en http://localhost:${puerto}`);
});
