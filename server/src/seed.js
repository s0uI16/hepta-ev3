import "dotenv/config";
import crypto from "node:crypto";
import { abrirBase, registrarAcceso } from "./db.js";
import { hashearClave } from "./auth.js";

const db = abrirBase();

function claveAleatoria() {
  return crypto.randomBytes(9).toString("base64url");
}

const existe = db.prepare("SELECT id FROM usuarios WHERE usuario = 'dueno'").get();

if (existe) {
  console.log("El usuario 'dueno' ya existe. No se hizo nada.");
} else {
  const clave = process.env.ADMIN_PASSWORD || claveAleatoria();
  db.prepare("INSERT INTO usuarios (usuario, nombre, rol, hash_clave) VALUES ('dueno', 'Dueño del local', 'dueno', ?)").run(
    hashearClave(clave)
  );
  registrarAcceso(db, { usuarioTexto: "sistema", evento: "cuenta_creada", detalle: "Cuenta inicial 'dueno'" });

  console.log("\nCuenta inicial creada");
  console.log("  usuario:    dueno");
  console.log(`  contraseña: ${clave}`);
  console.log("\nGuárdala ahora: no se vuelve a mostrar.\n");
}
