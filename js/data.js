/* Datos simulados del prototipo.
   Fuentes: Taller 1 (TK-01..TK-06, tipo ISO y prioridad), Taller 2 (estados, ficha del ticket,
   JSON de TK-02, SLA C.1, reglas C.2 y C.3, KPIs) y Taller 3 (ramas, commits y SemVer).
   Las cifras marcadas como "supuesto" no vienen de los talleres. */
(function () {
  'use strict';

  var ESTADOS = [
    'Recepción / Nuevo',
    'Triaje y Clasificación',
    'Análisis de Impacto y Riesgo',
    'Priorizado en Backlog',
    'En Ejecución',
    'Revisión Técnica / QA',
    'Despliegue / Control de Configuración',
    'Cerrado'
  ];
  var EXCEPCIONES = ['Rechazado', 'Bloqueado', 'Rollback'];

  var TIPOS = ['Correctivo', 'Adaptativo', 'Perfectivo', 'Preventivo'];
  var PRIORIDADES = ['P1', 'P2', 'P3', 'P4'];
  var NIVELES = ['Bajo', 'Medio', 'Alto', 'Crítico'];
  var CANALES = ['Formulario de mesa de servicios', 'Correo', 'Correo (aviso del proveedor)', 'Escaneo de seguridad', 'Comité de arquitectura', 'Solicitud de decanatura'];

  // Taller 2, Parte C.1. Horas. Las horas "hábiles" se simulan como horas corridas.
  var SLA = {
    P1: { respuesta: 0.5, diagnostico: 4, resolucion: 24, horario: '7×24', descripcion: 'Flujo financiero o académico detenido, o riesgo legal, sin alternativa operativa.' },
    P2: { respuesta: 2, diagnostico: 8, resolucion: 24, horario: 'Horario hábil', descripcion: 'Función clave degradada con alternativa manual, o riesgo alto de recaída.' },
    P3: { respuesta: 8, diagnostico: 24, resolucion: 80, horario: 'Horario hábil', descripcion: 'Afecta a un grupo reducido y existe solución temporal.' },
    P4: { respuesta: 16, diagnostico: 40, resolucion: 720, horario: 'Horario hábil', descripcion: 'Mejora o ajuste sin impacto en la operación.' }
  };

  var MODULOS = {
    'MOD-PAG': { nombre: 'Pagos', core: true },
    'MOD-MAT': { nombre: 'Matrícula', core: true },
    'MOD-CAL': { nombre: 'Calificaciones', core: true },
    'MOD-REP': { nombre: 'Reportes', core: false },
    'MOD-INF': { nombre: 'Infraestructura y librerías', core: false },
    'MOD-ANA': { nombre: 'Analítica académica', core: false }
  };

  // ComponenteSistema. COMP-017 sale del JSON del Taller 2. Las demás cifras son supuesto.
  var COMPONENTES = {
    'COMP-017': { id_componente: 'COMP-017', id_modulo: 'MOD-PAG', nombre_clase: 'LiquidacionFinanciera.java', loc: 2850, complejidad_ciclomatica: 48, cobertura_pct: 0, dependencias_circulares: true, sql_nativo: true, conocedores: 1, documentado: false, critico: true },
    'COMP-003': { id_componente: 'COMP-003', id_modulo: 'MOD-MAT', nombre_clase: 'MatriculaService.java', loc: 2640, complejidad_ciclomatica: 41, cobertura_pct: 6, dependencias_circulares: false, sql_nativo: true, conocedores: 2, documentado: false, critico: true },
    'COMP-009': { id_componente: 'COMP-009', id_modulo: 'MOD-CAL', nombre_clase: 'CalificacionesController.java', loc: 2710, complejidad_ciclomatica: 44, cobertura_pct: 5, dependencias_circulares: false, sql_nativo: true, conocedores: 3, documentado: false, critico: true },
    'COMP-012': { id_componente: 'COMP-012', id_modulo: 'MOD-REP', nombre_clase: 'ReportesService.java', loc: 1150, complejidad_ciclomatica: 22, cobertura_pct: 18, dependencias_circulares: false, sql_nativo: true, conocedores: 3, documentado: false, critico: false },
    'COMP-021': { id_componente: 'COMP-021', id_modulo: 'MOD-INF', nombre_clase: 'pom.xml (log4j, conector JDBC)', loc: 420, complejidad_ciclomatica: 1, cobertura_pct: 8, dependencias_circulares: false, sql_nativo: false, conocedores: 3, documentado: false, critico: false },
    'COMP-030': { id_componente: 'COMP-030', id_modulo: 'MOD-ANA', nombre_clase: 'TableroDesercion (módulo nuevo)', loc: 150, complejidad_ciclomatica: 6, cobertura_pct: 50, dependencias_circulares: false, sql_nativo: false, conocedores: 4, documentado: true, critico: false }
  };

  var DESARROLLADORES = ['Johan Robles (senior)', 'Niurka Beltrán', 'Jafit Egea', 'Antony Iguarán'];

  var H = 3600 * 1000;
  var D = 24 * H;

  function iso(ms) { return new Date(ms).toISOString(); }

  function baseTicket(o) {
    var t = {
      id_ticket: '', titulo: '', descripcion: '', fecha_creacion: '', solicitante: '', canal: '', version_sistema: 'v3.4',
      descripcion_reproducible: false, evidencia_adjunta: '',
      tipo_mantenimiento: '', subcausa_raiz: '', severidad: '', prioridad_sla: '',
      modulo_afectado: '', clase_componente: '', tiene_pruebas_auto: false, cobertura_est: 0,
      riesgo: { acoplamiento: null, pruebas: null, impacto: null, conocimiento: null, confirmado: false },
      rama_git: '', id_commit: '', url_pull_request: '', plan_rollback: '', num_reaperturas: 0, tag_version: '',
      sprint: '', dev_principal: '', dev_secundario: '',
      esfuerzo_estimado_h: null, esfuerzo_real_h: null, deuda_tecnica_generada: null, lecciones: '',
      revision_aprobada: false, despliegue_verificado: false, spike_aislamiento: '', ventana_despliegue: '',
      preventivo_vinculado: '', motivo: '',
      estado: ESTADOS[0], estado_previo: '', fecha_cierre: null, pausado_ms: 0, pausa_desde: null,
      historico: false,
      HistorialEstados: [], EvidenciaPruebas: []
    };
    for (var k in o) { if (Object.prototype.hasOwnProperty.call(o, k)) t[k] = o[k]; }
    var c = COMPONENTES[t.clase_componente];
    if (c) { t.modulo_afectado = c.id_modulo; t.cobertura_est = c.cobertura_pct; t.tiene_pruebas_auto = c.cobertura_pct > 0; }
    return t;
  }

  function hist(t, desde, hasta, ms, resp, obs) {
    t.HistorialEstados.push({ id_historial: t.HistorialEstados.length + 1, estado_anterior: desde, estado_nuevo: hasta, fecha_cambio: iso(ms), responsable: resp, observacion: obs || '' });
  }

  // Recorre el ciclo feliz hasta el índice indicado, repartiendo el tiempo.
  function avanzarHasta(t, idx, inicio, fin) {
    var resp = ['Mesa de Ayuda', 'Líder de Triaje', 'Líder de Triaje', 'Líder de Triaje', 'Desarrollador', 'Revisor QA / Arquitecto', 'Gestor de Configuración'];
    var paso = (fin - inicio) / Math.max(idx, 1);
    for (var i = 0; i < idx; i++) hist(t, ESTADOS[i], ESTADOS[i + 1], inicio + paso * (i + 1), resp[i], 'Compuerta QG' + (i + 1) + ' cumplida');
    t.estado = ESTADOS[idx];
  }

  // Histórico simulado: [id, tipo, componente, dev, días desde el cierre, horas de resolución, reaperturas, esfuerzo real h]
  var HISTORICO = [
    ['H-01', 'Correctivo', 'COMP-009', 'Niurka Beltrán', 3, 30, 0, 6],
    ['H-02', 'Correctivo', 'COMP-003', 'Jafit Egea', 5, 40, 0, 8],
    ['H-03', 'Preventivo', 'COMP-009', 'Antony Iguarán', 6, 36, 0, 6],
    ['H-04', 'Correctivo', 'COMP-017', 'Johan Robles (senior)', 8, 44, 1, 10],
    ['H-05', 'Perfectivo', 'COMP-012', 'Jafit Egea', 10, 50, 0, 12],
    ['H-06', 'Correctivo', 'COMP-009', 'Jafit Egea', 12, 28, 0, 5],
    ['H-07', 'Adaptativo', 'COMP-021', 'Antony Iguarán', 13, 30, 0, 13],
    ['H-08', 'Correctivo', 'COMP-003', 'Niurka Beltrán', 18, 38, 0, 7],
    ['H-09', 'Perfectivo', 'COMP-012', 'Antony Iguarán', 21, 45, 0, 10],
    ['H-10', 'Correctivo', 'COMP-017', 'Johan Robles (senior)', 25, 40, 0, 9],
    ['H-11', 'Preventivo', 'COMP-003', 'Jafit Egea', 28, 32, 0, 8],
    ['H-12', 'Correctivo', 'COMP-017', 'Johan Robles (senior)', 40, 42, 0, 9],
    ['H-13', 'Perfectivo', 'COMP-009', 'Niurka Beltrán', 55, 36, 0, 8],
    ['H-14', 'Adaptativo', 'COMP-003', 'Antony Iguarán', 70, 34, 0, 9],
    ['H-15', 'Correctivo', 'COMP-017', 'Johan Robles (senior)', 85, 38, 0, 8],
    ['H-16', 'Correctivo', 'COMP-017', 'Johan Robles (senior)', 100, 31, 0, 7],
    ['H-17', 'Correctivo', 'COMP-009', 'Jafit Egea', 120, 30, 0, 6],
    ['H-18', 'Perfectivo', 'COMP-012', 'Niurka Beltrán', 140, 32, 0, 9],
    ['H-19', 'Correctivo', 'COMP-003', 'Jafit Egea', 160, 31, 0, 7],
    ['H-20', 'Preventivo', 'COMP-009', 'Antony Iguarán', 175, 30, 0, 8]
  ];

  var RESUMENES = {
    Correctivo: 'Corrección de defecto en producción',
    Adaptativo: 'Ajuste por cambio del entorno',
    Perfectivo: 'Mejora solicitada por usuarios',
    Preventivo: 'Pruebas y refactorización preventiva'
  };

  function construirSemilla(now) {
    var tickets = [];

    HISTORICO.forEach(function (r) {
      var cierre = now - r[4] * D;
      var creacion = cierre - r[5] * H;
      var comp = COMPONENTES[r[2]];
      var t = baseTicket({
        id_ticket: r[0], titulo: RESUMENES[r[1]] + ' en ' + comp.nombre_clase, descripcion: 'Ticket cerrado de histórico simulado.',
        fecha_creacion: iso(creacion), solicitante: 'Histórico', canal: 'Formulario de mesa de servicios',
        tipo_mantenimiento: r[1], prioridad_sla: r[1] === 'Correctivo' ? 'P2' : 'P3', severidad: 'Media', clase_componente: r[2],
        dev_principal: r[3], num_reaperturas: r[6], esfuerzo_real_h: r[7], esfuerzo_estimado_h: r[7],
        historico: true, fecha_cierre: iso(cierre), tag_version: 'v3.4.0'
      });
      t.riesgo = { acoplamiento: 2, pruebas: 3, impacto: 2, conocimiento: 2, confirmado: true };
      avanzarHasta(t, 7, creacion, cierre);
      tickets.push(t);
    });

    // TK-01..TK-06 (Taller 1). Riesgo con la escala oficial del anexo del Taller 1.
    var tk01 = baseTicket({
      id_ticket: 'TK-01', titulo: 'Certificado de notas duplica créditos electivos en doble programa',
      descripcion: 'Al generar el certificado de notas de estudiantes con doble programa, el promedio ponderado duplica los créditos electivos en producción. Se reproduce con el estudiante de prueba 2019-1180.',
      descripcion_reproducible: true, evidencia_adjunta: 'certificado-2019-1180.pdf',
      fecha_creacion: iso(now - 20 * H), solicitante: 'Registro Académico', canal: 'Formulario de mesa de servicios',
      tipo_mantenimiento: 'Correctivo', subcausa_raiz: 'Defecto de cálculo en producción', severidad: 'Alta', prioridad_sla: 'P1',
      clase_componente: 'COMP-009', esfuerzo_estimado_h: 12, plan_rollback: 'Restaurar SIA.war v3.4.0 guardado',
      sprint: 'Sprint 24', dev_principal: 'Jafit Egea', dev_secundario: 'Niurka Beltrán', rama_git: 'hotfix/TK-01-promedio-doble-programa'
    });
    tk01.riesgo = { acoplamiento: 4, pruebas: 4, impacto: 3, conocimiento: 2, confirmado: true };
    tk01.EvidenciaPruebas.push({ id_evidencia: 1, id_ticket: 'TK-01', tipo_prueba: 'Caracterización', resultado: 'Aprobada', fecha_ejecucion: iso(now - 9 * H), url_reporte: 'ci/reportes/TK-01/caracterizacion-01.html' });
    tk01.spike_aislamiento = 'Spike: cálculo de promedio aislado en CalculoPromedio con golden master de 40 certificados';
    avanzarHasta(tk01, 4, now - 20 * H, now - 6 * H);

    var tk02 = baseTicket({
      id_ticket: 'TK-02', titulo: 'Pasarela de pagos exige OAuth 2.0 con SHA-256 y retira TLS 1.1',
      descripcion: 'El proveedor de la pasarela de pagos desactivará TLS 1.1 y exigirá autenticación OAuth 2.0 con firma SHA-256 a partir del 15 de enero. Sin el cambio, los pagos de matrícula fallarán.',
      descripcion_reproducible: true, evidencia_adjunta: 'aviso-proveedor-pasarela.pdf',
      fecha_creacion: iso(now - 15 * 60 * 1000), solicitante: 'Dirección de TI', canal: 'Correo (aviso del proveedor)',
      clase_componente: 'COMP-017'
    });

    var tk03 = baseTicket({
      id_ticket: 'TK-03', titulo: 'Tablero de deserción por cohorte con exportación PDF y Excel',
      descripcion: 'Decanatura solicita un nuevo tablero analítico con exportación en PDF y Excel para visualizar tasas de deserción por cohorte.',
      descripcion_reproducible: true, evidencia_adjunta: 'solicitud-decanatura.docx',
      fecha_creacion: iso(now - 4 * D), solicitante: 'Decanatura', canal: 'Solicitud de decanatura',
      tipo_mantenimiento: 'Perfectivo', subcausa_raiz: 'Nueva funcionalidad solicitada', severidad: 'Baja', prioridad_sla: 'P4',
      clase_componente: 'COMP-030', esfuerzo_estimado_h: 32, plan_rollback: 'Desactivar el módulo con su feature flag'
    });
    tk03.riesgo = { acoplamiento: 1, pruebas: 2, impacto: 1, conocimiento: 1, confirmado: true };
    avanzarHasta(tk03, 3, now - 4 * D, now - 2 * D);

    var tk04 = baseTicket({
      id_ticket: 'TK-04', titulo: 'Pruebas de caracterización y extracción de interfaces en LiquidacionFinanciera',
      descripcion: 'Arquitectura detectó que LiquidacionFinanciera.java tiene dependencias circulares y cero pruebas unitarias. Se propone extraer IPasarelaPago y crear pruebas de caracterización antes del cierre de semestre.',
      descripcion_reproducible: true, evidencia_adjunta: 'informe-arquitectura-dependencias.pdf',
      fecha_creacion: iso(now - 6 * H), solicitante: 'Arquitectura', canal: 'Comité de arquitectura',
      tipo_mantenimiento: 'Preventivo', subcausa_raiz: 'Deuda técnica: acoplamiento y falta de pruebas', severidad: 'Alta', prioridad_sla: 'P2',
      clase_componente: 'COMP-017'
    });
    tk04.riesgo = { acoplamiento: 4, pruebas: 4, impacto: 4, conocimiento: 4, confirmado: false };
    avanzarHasta(tk04, 2, now - 6 * H, now - 3 * H);

    var tk05 = baseTicket({
      id_ticket: 'TK-05', titulo: 'Sábana de calificaciones tarda 28 s con más de 400 estudiantes',
      descripcion: 'El reporte de sábana de calificaciones tarda 28 segundos en cargar con más de 400 estudiantes activos. Los docentes piden reducirlo a menos de 3 segundos.',
      descripcion_reproducible: true, evidencia_adjunta: 'medicion-tiempos-sabana.xlsx',
      fecha_creacion: iso(now - 5 * H), solicitante: 'Docentes', canal: 'Formulario de mesa de servicios',
      tipo_mantenimiento: 'Perfectivo', subcausa_raiz: 'Rendimiento', severidad: 'Media', prioridad_sla: 'P3',
      clase_componente: 'COMP-009'
    });
    tk05.riesgo = { acoplamiento: 4, pruebas: 4, impacto: 2, conocimiento: 2, confirmado: false };
    avanzarHasta(tk05, 1, now - 5 * H, now - 4 * H);

    var tk06 = baseTicket({
      id_ticket: 'TK-06', titulo: 'CVE críticos en log4j y conector JDBC',
      descripcion: 'La librería log4j y el conector JDBC presentan vulnerabilidades críticas (CVE) en el escaneo de seguridad, aunque aún no se registra un incidente en producción.',
      descripcion_reproducible: true, evidencia_adjunta: 'escaneo-dependencias-dic.html',
      fecha_creacion: iso(now - 18 * H), solicitante: 'Seguridad TI', canal: 'Escaneo de seguridad',
      tipo_mantenimiento: 'Preventivo', subcausa_raiz: 'Vulnerabilidad en dependencia', severidad: 'Alta', prioridad_sla: 'P1',
      clase_componente: 'COMP-021', esfuerzo_estimado_h: 10, plan_rollback: 'Restaurar SIA.war v3.4.0 y pom.xml anterior',
      sprint: 'Sprint 24', dev_principal: 'Antony Iguarán', dev_secundario: 'Jafit Egea', rama_git: 'fix/TK-06-actualiza-log4j-jdbc',
      id_commit: 'a41c9e2', url_pull_request: 'https://git.sia.local/sia-academico/pulls/58'
    });
    tk06.riesgo = { acoplamiento: 2, pruebas: 4, impacto: 4, conocimiento: 2, confirmado: true };
    tk06.EvidenciaPruebas.push({ id_evidencia: 1, id_ticket: 'TK-06', tipo_prueba: 'Caracterización', resultado: 'Aprobada', fecha_ejecucion: iso(now - 12 * H), url_reporte: 'ci/reportes/TK-06/humo-01.html' });
    tk06.EvidenciaPruebas.push({ id_evidencia: 2, id_ticket: 'TK-06', tipo_prueba: 'Unitaria', resultado: 'Aprobada', fecha_ejecucion: iso(now - 3 * H), url_reporte: 'ci/reportes/TK-06/unitarias-01.html' });
    avanzarHasta(tk06, 5, now - 18 * H, now - 2 * H);

    tickets.push(tk01, tk02, tk03, tk04, tk05, tk06);
    return { tickets: tickets, siguiente: 7, creado: iso(now) };
  }

  window.SIA = window.SIA || {};
  window.SIA.data = {
    ESTADOS: ESTADOS, EXCEPCIONES: EXCEPCIONES, TIPOS: TIPOS, PRIORIDADES: PRIORIDADES, NIVELES: NIVELES, CANALES: CANALES,
    SLA: SLA, MODULOS: MODULOS, COMPONENTES: COMPONENTES, DESARROLLADORES: DESARROLLADORES,
    baseTicket: baseTicket, construirSemilla: construirSemilla, H: H, D: D
  };
})();
