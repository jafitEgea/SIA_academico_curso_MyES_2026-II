# SIA-Académico: Mesa de mantenimiento (Taller 4)

Prototipo frontend navegable del Sistema de Gestión de Tickets de Mantenimiento y Diagnóstico Evolutivo de SIA-Académico Legacy v3.4.

Equipo: Niurka Beltrán, Jafit Egea, Anthony Iguaran.
Curso: Mantenimiento y Evolución de Productos Software (1018805), Universidad del Magdalena.

## Cómo abrirlo

- **Sin internet:** doble clic en `index.html`. No necesita servidor, build ni conexión: las fuentes y los gráficos son locales.
- **Publicado:** sube la carpeta a un repositorio y activa GitHub Pages (Settings > Pages > rama `main`, carpeta raíz). También funciona en Netlify o Vercel arrastrando la carpeta.
- El estado se guarda en el navegador (`localStorage`). El botón **Reiniciar demo** restaura los datos semilla. Úsalo antes de cada presentación.

## Vistas

| Ruta | Vista | Qué muestra |
| --- | --- | --- |
| `#/tablero` | Tablero de KPIs | 4 indicadores para la socialización, con semáforo, fórmula, umbral y Ley de Lehman. Barras por tipo ISO 14764, componentes en contención (regla C.2) y SLA en riesgo. |
| `#/bandeja` | Bandeja de tickets | TK-01 a TK-06 y los que se registren, con filtros por tipo ISO, estado, prioridad P1 a P4 y nivel de riesgo. Los filtros quedan en la URL. |
| `#/nuevo` | Registro | Identificación, componente, clasificación ISO, prioridad SLA y escala de riesgo de 4 a 16 puntos. Vista previa de QG1 con detección de duplicados. |
| `#/ticket/TK-02` | Detalle y Quality Gates | Riel de 8 estados, QG1 a QG7 con bloqueo visible, excepciones (Rechazado, Bloqueado, Rollback), escala de riesgo, alertas de gobernanza, SLA, trazabilidad Git, historial y JSON del ticket. |
| `#/scm` | Gestión de configuración | Respuestas al bloque SCM de la guía: estrategia de ramas y versionado con GitHub Flow adaptado y feature flags (se socializa), Quality Gates, trazabilidad ticket–código, despliegues y rollback, y la pregunta de cierre. |

## De dónde sale cada regla

| Elemento | Fuente |
| --- | --- |
| Estados, transiciones, QG1 a QG7 y responsables | Taller 2, Parte A (matriz A.1) |
| Campos del ticket y nombres en el JSON | Taller 2, Parte B (ficha y JSON de TK-02) |
| SLA P1 a P4, aviso al 80 % y pausa en Bloqueado | Taller 2, Parte C.1 |
| Regla anti-entropía (≥ 3 correctivos en 30 días o cobertura < 20 %) | Taller 2, Parte C.2 |
| Bus factor < 2 y desarrollador secundario obligatorio | Taller 2, Parte C.3 |
| KPIs y umbrales | Taller 2, Parte D |
| Tickets TK-01 a TK-06 | Taller 1, Parte A |
| Nivel de riesgo y salvaguardas por nivel | Anexo técnico: Escala de Valoración del Nivel de Riesgo (Taller 1) |
| Convención de ramas, commits y SemVer | Taller 3, Parte B |

Las salvaguardas de la escala de riesgo son condiciones de los QG: desde Alto se exige golden master antes de En Ejecución, y en Crítico también mini-spike de aislamiento (QG4) y ventana controlada de despliegue (QG6).

## Datos simulados

- **Tomados de los talleres:** los 6 tickets, `LiquidacionFinanciera.java` (2.850 LOC, complejidad 48, cobertura 0 %, bus factor 1) y las clases de más de 2.500 LOC.
- **Supuestos para la demo:** las demás cifras de componentes, los nombres de desarrolladores (Johan Robles como senior; Niurka Beltrán, Jafit Egea y Antony Iguarán) y 20 tickets cerrados de **histórico simulado**, necesarios para calcular los KPIs. En la bandeja aparecen marcados como "Histórico simulado".
- **Simplificación:** las horas hábiles del SLA se cuentan como horas corridas.
- Con la escala oficial, TK-01 queda Crítico (13), TK-05 Alto (12) y TK-06 Alto (12). En el Taller 1 el equipo los había estimado como Alto, Medio y Medio.

## Recorrido de la demo (TK-02)

1. **Tablero:** 4 de 5 KPIs en alerta.
2. **Bandeja:** filtrar P1 y riesgo Crítico.
3. **Registro:** "Cargar ejemplo". QG1 detecta que duplica a TK-02.
4. **TK-02, QG1 y QG2:** clasificar como Adaptativo, P1.
5. **QG3:** vincular TK-04 (regla C.2), evaluar el riesgo (16/16, Crítico), esfuerzo y plan de rollback.
6. **QG4:** el bus factor 1 exige un secundario. Registrar la rama `feat/TK-02-pasarela-oauth2`, el golden master y el spike.
7. **QG5:** commit, PR y pipeline en verde.
8. **QA:** regresión fallida y devolución a Ejecución. Después, regresión aprobada, revisión y ventana controlada.
9. **QG7:** tag `v3.5.0`, verificación, esfuerzo real y lecciones. Al cerrar, el Factor de bus pasa a 2 (verde).

## Versión simplificada para socializar

La pantalla de Inicio muestra los cuatro indicadores más útiles para explicar la rúbrica en vivo y ofrece el botón **Abrir recorrido TK-02**. El recorrido recomendado es: Inicio, Tickets, TK-02 y Detalle. Se conserva el modelo completo de estados y Quality Gates; la simplificación es visual y de presentación, no elimina las reglas del taller.

El guion completo de 8 a 10 minutos está en [GUION_SOCIALIZACION_TALLER4.md](GUION_SOCIALIZACION_TALLER4.md).

## Estructura

```
index.html
css/styles.css
fonts/            Atkinson Hyperlegible, Barlow Condensed, JetBrains Mono (licencia SIL OFL)
js/data.js        semilla: componentes, TK-01..TK-06, histórico, SLA
js/rules.js       QG, transiciones, escala de riesgo, SLA, reglas C.2 y C.3, KPIs
js/store.js       estado y acciones, localStorage
js/ui.js          utilidades de interfaz (riel, chips, aviso)
js/views/         tablero, bandeja, nuevo, detalle, scm
js/router.js      rutas por hash y vista 404
```

Sin frameworks ni dependencias externas.
