# Autoauditoría interna Hepta EV3

Versión revisada: `3f7a37efa601267ee7d38403e5a38b7d23c2b535`. Fecha: 06-12-2026. Tag ev3 pendiente. Revisión documental del ZIP, sin nueva ejecución.

Alcance: React, Express, SQLite, configuración y documentación. Criterios: SoA, DoD E1 y plan versionado e4d444f. Métodos: revisión documental, inspección de código, evidencias de observación y reproducción previa. ISO 19011:2018 según enunciado; cláusula 9.2 ISO/IEC 27001:2022. El desarrollador y auditor son la misma persona; separación de fases, criterios previos y revisión externa propuesta, no confirmada.

| Control | Clasificación | Justificación | Evidencia |
|---|---|---|---|
| A.5.15 | Observación | Roles, revocación e inactividad probados; revisar pérdida de cookie sin mensaje. | CP02–04, CP11 |
| A.5.17 | Conformidad | Cuentas individuales y reset invalidan sesiones; pruebas aprobadas. | CP01, CP02, CP10 |
| A.8.24 | No conformidad menor | bcrypt funciona; HTTP y cookie sin Secure incumplen SoA. | CP05, CP14; auth.js |
| A.8.12 | Observación | CSV neutralizado; no-store ausente; captura de cookie expone token; almacenamiento no documentado. | CP05, CP09, CP14 |
| A.8.16 | Conformidad | Triggers y eventos comprobados; bloqueo en memoria. | CP06–08, CP10 |
| A.8.8 | Conformidad | Sin avisos conocidos según pnpm audit; falta periodicidad. | CP15 |
| A.8.29 | Observación | Plan previo y pruebas; faltan cobertura responsiva completa y reproducción limpia. | CP01–17 |
| A.7.4 | No aplica | Seguridad física fuera de alcance; no equivale a cumplimiento. | SoA |

## Matriz de ejecución
| Caso | Origen | Tipo | Control | Resultado | Evidencia |
|---|---|---|---|---|---|
| CP01 | RF01 | Integración | A.5.17 | Aprobado | pruebas-finales.txt |
| CP02 | RF04 | Seguridad | A.5.15 / A.5.17 | Aprobado | pruebas-finales.txt |
| CP03 | RF01 | Seguridad | A.5.15 | Aprobado | pruebas-finales.txt |
| CP04 | RNF01 | Integración | A.5.15 | Aprobado | pruebas-finales.txt |
| CP05 | RNF02 | Seguridad | A.8.24 | Aprobado | pruebas-finales.txt |
| CP06 | RF02 | Integración | A.8.16 | Aprobado | pruebas-finales.txt |
| CP07 | RNF01 | Seguridad | A.8.16 | Aprobado | pruebas-finales.txt |
| CP08 | RF03 | Integración | A.8.16 | Aprobado | pruebas-finales.txt |
| CP09 | RF05 | Unitaria | A.8.12 | Aprobado | pruebas-finales.txt |
| CP10 | RF01 | Integración | A.5.17 | Aprobado | pruebas-finales.txt |
| CP11 | RF04 | Manual | A.5.15 | Aprobado | revocacion-manual.md; revocar sesion.png |
| CP12 | RNF03 | Responsiva | A.8.29 | Parcial | Vista movil.png; Vista tablet.png; login.png |
| CP13 | RNF03 | Accesibilidad | A.8.29 | Parcial: puntajes cumplen | lighthouse.md; performance.png |
| CP14 | RNF02 | Seguridad | A.8.24 / A.8.12 | No cumple HTTPS; resto parcial | auth.js; app.js; cookie.png (no publicar) |
| CP15 | RNF04 | Seguridad | A.8.8 | Aprobado con pnpm | audit-dependencias.txt |
| CP16 | RNF03 | Manual | A.8.29 | Pendiente / evidencia parcial | Capturas de estados vacíos; falta simular fallos |
| CP17 | RNF05 | Manual | A.8.29 | Pendiente | README actualizado; falta ejecución limpia |
