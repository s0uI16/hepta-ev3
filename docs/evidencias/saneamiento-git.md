# Saneamiento de informacion sensible

Fecha: 06/12/2026
Control: A.8.12 - Prevencion de fuga de datos

## Hallazgo

Una captura de DevTools contenia un token
de sesion visible.

## Acciones realizadas

- Creacion de un respaldo local.
- Recuperacion del repositorio.
- Creacion de una copia independiente.
- Saneamiento mediante git-filter-repo.
- Verificacion de ausencia de cookie.png
  en el historial alcanzable.
- Comparacion de integridad de los archivos.

## Resultados

Commits originales: 35.
Commits posteriores: 34.
Integridad del arbol de archivos: True.
Captura sensible en historial alcanzable: No.

## Pendiente

Confirmar la invalidacion del token original.

El respaldo original se mantiene fuera del
repositorio destinado a publicacion.
