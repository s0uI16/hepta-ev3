// Hepta usa el SQLite que ya trae Node (node:sqlite): no hay nada que compilar.
// Eso exige Node 22.13 o superior. Si no, avisamos con claridad en vez de dejar
// que el usuario vea un error de módulo desconocido.
export function verificarNode() {
  const [mayor, menor] = process.versions.node.split(".").map(Number);
  if (mayor < 22 || (mayor === 22 && menor < 13)) {
    console.error(
      `\nHepta necesita Node 22.13 o superior y tienes la versión ${process.versions.node}.\n` +
        "Descarga la versión LTS desde https://nodejs.org y vuelve a intentar.\n"
    );
    process.exit(1);
  }
}
