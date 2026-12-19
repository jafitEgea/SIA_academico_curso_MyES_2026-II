# Guion de socialización, Taller 4

## Objetivo

Mostrar en 8 a 10 minutos cómo el prototipo convierte TK-02 en una decisión controlada: clasificación, prioridad, riesgo, Quality Gates, Git, pruebas y rollback.

## Reparto sugerido

| Integrante | Parte | Tiempo |
| --- | --- | ---: |
| Niurka Beltrán | Contexto y tablero de KPI | 2 min |
| Jafit Egea | Bandeja, ISO 14764, prioridad y riesgo | 2–3 min |
| Anthony Iguaran | Detalle, Quality Gates, Git y rollback | 3–4 min |
| Todos | Preguntas y cierre | 1 min |

## Recorrido

1. Abrir `index.html`, pulsar **Reiniciar demo** y entrar a **Tickets**.
2. Abrir **TK-02**, la pasarela de pagos que exige OAuth 2.0 y SHA-256.
3. En QG1 verificar: solicitante `Dirección de TI`, versión `v3.4`, descripción reproducible y evidencia `aviso-proveedor-pasarela.pdf`.
4. En QG2 registrar: tipo `Adaptativo`, subcausa `Cambio externo del proveedor: OAuth 2.0 y TLS`, severidad `Alta` y prioridad `P1`.
5. En QG3 seleccionar `LiquidacionFinanciera.java`, estimar `40` horas, evaluar las cuatro dimensiones con nivel `4` y confirmar `16/16, Crítico`. Usar como rollback: `Apagar el feature flag y restaurar SIA.war v3.4.0; conservar columnas nuevas y conciliar pagos.`
6. En QG4 usar `Sprint 24`, principal `R. Medina (senior)`, secundario `L. Ortiz`, rama `feat/TK-02-pasarela-oauth2`, registrar el golden master y escribir: `Aislar IPasarelaPago con adaptador OAuth2 y comparar 20 pagos anonimizados contra golden master.`
7. En QG5 usar commit `3f9a1c2`, PR `https://git.sia.local/sia-academico/pulls/62` y registrar pipeline en verde.
8. En QG6 registrar regresión aprobada, aprobar revisión técnica y usar la ventana: `Sábado 06:00–08:00; activar al 10 % y monitorear 15 minutos.`
9. En QG7 usar tag `v3.5.0`, verificar despliegue, esfuerzo real `36` horas, escribir una lección aprendida y vincular `TK-04` como preventivo.

## Frases clave

> “TK-02 es adaptativo porque responde a un cambio externo; es P1 porque, sin el cambio, fallan los pagos.”

> “El componente tiene 2.850 líneas, cobertura 0 % y bus factor 1. Por eso el riesgo crítico activa pruebas de caracterización, mini-spike, desarrollador secundario y despliegue controlado.”

> “La trazabilidad conecta ticket, rama, commit, Pull Request, versión y rollback.”

> “Los tickets históricos son simulados para calcular KPI; TK-01 a TK-06 corresponden al caso del Taller 1.”

## Qué mostrar de la rúbrica

- Navegabilidad: Inicio, Tickets, Nuevo ticket y Detalle.
- Fidelidad: estados, campos del ticket, SLA, riesgo y Quality Gates.
- Gobernanza: cobertura menor al 20 %, bus factor, bloqueos, Git y rollback.
- KPI y SCM: mantenimiento reactivo, MTTR, regresiones, factor de bus, ramas, PR, SemVer y feature flag.

## Preguntas probables

**¿Por qué no hay backend?** La guía permite mock data local; el objetivo es demostrar navegación y reglas.

**¿Por qué TK-02 no es preventivo?** Es adaptativo por la causa externa. Las pruebas y la refactorización son salvaguardas preventivas.

**¿Qué pasa si falla producción?** Se apaga el feature flag, se restaura `v3.4.0` si hace falta y se concilian pagos sin borrar la base de datos.

