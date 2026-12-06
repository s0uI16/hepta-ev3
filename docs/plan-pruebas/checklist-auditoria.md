# Programa y checklist previa — EV3

Alcance: aplicación React, API Express, SQLite, configuración, pruebas y documentación; registrar hash real antes de auditar. Criterios: SoA EV3, requisitos de E1 trazados en plan.md, Definition of Done de E1 y enunciado EV3. Métodos: revisión documental, inspección del código, observación y reproducción técnica (ISO 19011:2018).

Roles: desarrollador/auditado implementa y entrega evidencias; auditor (misma persona, en sesión separada) compara contra criterios previamente versionados. Salvaguardas: commit previo, separación temporal, resultados reproducibles, conservar fallos y solicitar revisión independiente si es posible. No equivale a certificación ISO.

| Control | Criterio verificable | Método / casos | Resultado |
|---|---|---|---|
| A.5.15 | Roles en servidor, revocación e inactividad | CP02–04, CP11 | Pendiente |
| A.5.17 | Identidades individuales, reset invalida sesiones | CP01, CP02, CP10 | Pendiente |
| A.8.24 | Hash, HTTPS y cookie Secure | CP05, CP14 | Pendiente |
| A.8.12 | No exponer hash ni datos de clientes; neutralizar CSV | CP05, CP09, CP14 | Pendiente |
| A.8.16 | Registro inmutable, fallos, incidentes y edición auditada | CP06–08, CP10 | Pendiente |
| A.8.8 | Auditoría de dependencias y tratamiento de avisos | CP15 | Pendiente |
| A.8.29 | Plan previo y pruebas reproducibles | CP01–17 | Pendiente |
| A.7.4 | Exclusión: seguridad física fuera del alcance de software | Revisión documental | Pendiente |

Clasificar resultados como conformidad, no conformidad mayor/menor, observación u oportunidad de mejora. Cada hallazgo: criterio, evidencia, causa, acción, responsable, fecha, cierre y riesgo residual. El dueño autoriza aceptación de riesgo; no presumir su aprobación.
