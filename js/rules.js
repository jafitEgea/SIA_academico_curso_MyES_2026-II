/* Reglas del sistema como funciones puras.
   Taller 2: matriz de transición A.1 y compuertas QG1..QG7, SLA C.1, regla anti-entropía C.2,
   protocolo de bus factor C.3 y KPIs de la Parte D.
   Anexo del Taller 1: escala multicriterio de nivel de riesgo (4 a 16 puntos).
   Taller 3: convención de ramas y SemVer. */
(function () {
  'use strict';
  var d = window.SIA.data;
  var E = d.ESTADOS;
  var H = d.H, D = d.D;

  function idx(estado) { return E.indexOf(estado); }
  function abierto(t) { return t.estado !== 'Cerrado' && t.estado !== 'Rechazado'; }
  function ms(isoStr) { return isoStr ? new Date(isoStr).getTime() : null; }
  function vacio(v) { return v === null || v === undefined || String(v).trim() === ''; }

  /* ---------- Escala de riesgo (anexo Taller 1) ---------- */
  var DIMENSIONES = [
    { clave: 'acoplamiento', nombre: 'Acoplamiento y tamaño (LOC)', niveles: [
      'Componente aislado, < 300 LOC, sin SQL nativo acoplado.',
      'Acoplamiento moderado, 300–800 LOC, dependencias claras.',
      'Clase extensa (800–2.000 LOC) con lógica mezclada.',
      'Clase monolítica (> 2.500 LOC) con dependencias circulares.'] },
    { clave: 'pruebas', nombre: 'Déficit de pruebas automatizadas', niveles: [
      'Cobertura ≥ 70 % con pruebas unitarias y de integración.',
      'Cobertura entre 40 % y 69 % en flujos principales.',
      'Cobertura entre 10 % y 39 %; pruebas manuales parciales.',
      'Cobertura < 10 % (o 0 %) sin pruebas de regresión.'] },
    { clave: 'impacto', nombre: 'Impacto operativo y de negocio', niveles: [
      'Cosmético o reporte interno no crítico sin fecha límite.',
      'Afecta usabilidad o tiempos de consulta secundarios.',
      'Afecta procesos académicos clave (notas, certificados).',
      'Bloquea recaudo financiero, seguridad (CVE) o plazo legal.'] },
    { clave: 'conocimiento', nombre: 'Concentración de conocimiento', niveles: [
      'Todo el equipo domina el módulo y existe documentación.',
      'Al menos 3 desarrolladores conocen el componente.',
      'Solo 2 integrantes lo conocen; documentación desactualizada.',
      'Bus factor = 1 (solo 1 senior lo conoce; historial de regresiones).'] }
  ];

  var RANGOS = [
    { nivel: 'Bajo', min: 4, max: 6, salvaguarda: 'Rama aislada en Git + revisión de pares (Pull Request) + pruebas funcionales en staging.' },
    { nivel: 'Medio', min: 7, max: 9, salvaguarda: 'Validación de compatibilidad en Java 8 / Spring Boot 2.1 + pruebas de humo en staging + respaldo de .war.' },
    { nivel: 'Alto', min: 10, max: 12, salvaguarda: 'Pruebas de caracterización (Golden Master) antes de editar código + PR revisado por senior + plan de rollback.' },
    { nivel: 'Crítico', min: 13, max: 16, salvaguarda: 'Todos los controles de riesgo Alto + mini-spike de aislamiento previo + despliegue en ventana controlada y monitoreo.' }
  ];

  // Sugiere 3 de las 4 dimensiones desde los datos del componente. El impacto lo decide quien registra.
  function sugerirRiesgo(compId) {
    var c = d.COMPONENTES[compId];
    if (!c) return { acoplamiento: null, pruebas: null, conocimiento: null };
    var a = c.loc > 2500 ? 4 : c.loc > 800 ? 3 : (c.loc >= 300 || c.sql_nativo) ? 2 : 1;
    var p = c.cobertura_pct >= 70 ? 1 : c.cobertura_pct >= 40 ? 2 : c.cobertura_pct >= 10 ? 3 : 4;
    var k = (c.conocedores >= 4 && c.documentado) ? 1 : c.conocedores >= 3 ? 2 : c.conocedores === 2 ? 3 : 4;
    return { acoplamiento: a, pruebas: p, conocimiento: k };
  }

  function puntaje(r) {
    if (!r) return null;
    var v = [r.acoplamiento, r.pruebas, r.impacto, r.conocimiento];
    for (var i = 0; i < v.length; i++) if (!v[i]) return null;
    return v[0] + v[1] + v[2] + v[3];
  }

  function rango(score) {
    if (!score) return null;
    for (var i = 0; i < RANGOS.length; i++) if (score >= RANGOS[i].min && score <= RANGOS[i].max) return RANGOS[i];
    return null;
  }

  function nivel(t) { var r = rango(puntaje(t.riesgo)); return r ? r.nivel : null; }
  function nivelAlMenos(t, n) { var lv = nivel(t); return lv ? d.NIVELES.indexOf(lv) >= d.NIVELES.indexOf(n) : false; }

  /* ---------- Duplicados (QG1) ---------- */
  function palabras(s) {
    return (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .split(/[^a-z0-9]+/).filter(function (w) { return w.length >= 5; });
  }
  function duplicadoDe(t, tickets) {
    if (!t.clase_componente) return null;
    var mias = palabras(t.titulo);
    for (var i = 0; i < tickets.length; i++) {
      var o = tickets[i];
      if (o.id_ticket === t.id_ticket || !abierto(o) || o.clase_componente !== t.clase_componente) continue;
      // Solo es duplicado el ticket más reciente: el original no se bloquea por una copia posterior.
      if (t.fecha_creacion && ms(o.fecha_creacion) > ms(t.fecha_creacion)) continue;
      if (t.tipo_mantenimiento && t.tipo_mantenimiento === o.tipo_mantenimiento) return o;
      var comunes = palabras(o.titulo).filter(function (w) { return mias.indexOf(w) >= 0; });
      if (comunes.length >= 2) return o;
    }
    return null;
  }

  /* ---------- Regla C.2 y C.3 ---------- */
  function correctivosModulo30d(modulo, tickets, now) {
    return tickets.filter(function (t) {
      return t.modulo_afectado === modulo && t.tipo_mantenimiento === 'Correctivo' && now - ms(t.fecha_creacion) <= 30 * D;
    }).length;
  }

  function reglaC2(compId, tickets, now) {
    var c = d.COMPONENTES[compId];
    if (!c) return { aplica: false, motivos: [] };
    var motivos = [];
    var n = correctivosModulo30d(c.id_modulo, tickets, now);
    if (n >= 3) motivos.push(n + ' tickets correctivos en 30 días en ' + d.MODULOS[c.id_modulo].nombre);
    if (c.cobertura_pct < 20) motivos.push('cobertura de ' + c.cobertura_pct + ' % en ' + c.nombre_clase);
    return { aplica: motivos.length > 0, motivos: motivos };
  }

  function busFactor(compId, tickets, now) {
    var devs = {};
    tickets.forEach(function (t) {
      if (t.clase_componente !== compId || t.estado !== 'Cerrado' || now - ms(t.fecha_cierre) > 90 * D) return;
      if (t.dev_principal) devs[t.dev_principal] = true;
      if (t.dev_secundario) devs[t.dev_secundario] = true;
    });
    return Object.keys(devs).length;
  }

  function preventivoCandidato(t, tickets) {
    for (var i = 0; i < tickets.length; i++) {
      var o = tickets[i];
      if (o.id_ticket !== t.id_ticket && abierto(o) && o.tipo_mantenimiento === 'Preventivo' && o.clase_componente === t.clase_componente) return o;
    }
    return null;
  }

  function necesitaPreventivo(t, tickets, now) {
    return t.tipo_mantenimiento !== 'Preventivo' && reglaC2(t.clase_componente, tickets, now).aplica;
  }

  function necesitaSecundario(t, tickets, now) {
    var c = d.COMPONENTES[t.clase_componente];
    return !!c && (c.critico || busFactor(t.clase_componente, tickets, now) < 2);
  }

  /* ---------- Evidencias ---------- */
  function ultimaEntrada(t, estado) {
    var f = null;
    t.HistorialEstados.forEach(function (h) { if (h.estado_nuevo === estado) f = ms(h.fecha_cambio); });
    return f;
  }
  function evidencia(t, tipo, desde) {
    return t.EvidenciaPruebas.some(function (e) {
      return e.tipo_prueba === tipo && e.resultado === 'Aprobada' && (!desde || ms(e.fecha_ejecucion) >= desde);
    });
  }

  /* ---------- Convenciones Taller 3 ---------- */
  var RE_RAMA = /^(hotfix|fix|feat|refactor|test|chore)\/TK-(\d{2,})-[a-z0-9]+(-[a-z0-9]+)*$/;
  var RE_TAG = /^v\d+\.\d+\.\d+(-rc\d+)?$/;
  var RE_SHA = /^[0-9a-f]{7,40}$/;

  function ramaValida(t) {
    var m = RE_RAMA.exec(t.rama_git || '');
    return !!m && ('TK-' + m[2]) === t.id_ticket;
  }

  /* ---------- Quality Gates ---------- */
  var RESPONSABLE = ['Mesa de Ayuda', 'Líder de Triaje', 'Líder de Triaje', 'Líder de Triaje', 'Desarrollador', 'Revisor QA / Arquitecto', 'Gestor de Configuración'];

  function item(ok, texto, fix) { return { ok: !!ok, texto: texto, fix: fix || null }; }

  function condiciones(t, gate, tickets, now) {
    var c = d.COMPONENTES[t.clase_componente];
    var L = [];
    switch (gate) {
      case 1: {
        L.push(item(!vacio(t.solicitante), 'Solicitante registrado', { tipo: 'text', campo: 'solicitante', ph: 'Dependencia o persona' }));
        L.push(item(!vacio(t.version_sistema), 'Sistema y versión afectada', { tipo: 'text', campo: 'version_sistema', ph: 'v3.4' }));
        L.push(item((t.descripcion || '').length >= 30 && t.descripcion_reproducible, 'Descripción reproducible', { tipo: 'check', campo: 'descripcion_reproducible', label: 'Se reproduce con la descripción' }));
        L.push(item(!vacio(t.evidencia_adjunta), 'Evidencia adjunta', { tipo: 'text', campo: 'evidencia_adjunta', ph: 'captura.png, log, informe' }));
        var dup = duplicadoDe(t, tickets);
        L.push(item(!dup, dup ? 'Duplica a ' + dup.id_ticket + ', que sigue abierto' : 'No duplica un ticket abierto', dup ? { tipo: 'link', href: '#/ticket/' + dup.id_ticket, label: 'Abrir ' + dup.id_ticket } : null));
        break;
      }
      case 2:
        L.push(item(!vacio(t.tipo_mantenimiento), 'Tipo de mantenimiento ISO 14764', { tipo: 'select', campo: 'tipo_mantenimiento', opciones: d.TIPOS }));
        L.push(item(!vacio(t.subcausa_raiz), 'Tipo justificado (subcausa raíz)', { tipo: 'text', campo: 'subcausa_raiz', ph: 'Ej.: cambio externo (API)' }));
        L.push(item(!vacio(t.severidad), 'Severidad definida', { tipo: 'select', campo: 'severidad', opciones: ['Baja', 'Media', 'Alta', 'Crítica'] }));
        L.push(item(!vacio(t.prioridad_sla), 'Prioridad SLA preliminar', { tipo: 'select', campo: 'prioridad_sla', opciones: d.PRIORIDADES }));
        break;
      case 3:
        L.push(item(!!c, 'Módulo y clase afectados identificados', { tipo: 'select', campo: 'clase_componente', opciones: Object.keys(d.COMPONENTES), etiquetas: Object.keys(d.COMPONENTES).map(function (k) { return d.COMPONENTES[k].nombre_clase; }) }));
        L.push(item(puntaje(t.riesgo) && t.riesgo.confirmado, 'Riesgo de intervención evaluado con la escala', { tipo: 'action', accion: 'irRiesgo', label: 'Evaluar riesgo' }));
        L.push(item(t.esfuerzo_estimado_h > 0, 'Esfuerzo estimado', { tipo: 'number', campo: 'esfuerzo_estimado_h', ph: 'horas' }));
        L.push(item(!vacio(t.plan_rollback), 'Plan de rollback definido', { tipo: 'text', campo: 'plan_rollback', ph: 'Ej.: restaurar SIA.war v3.4.0' }));
        break;
      case 4: {
        L.push(item(!vacio(t.sprint), 'Asignado a un sprint', { tipo: 'select', campo: 'sprint', opciones: ['Sprint 24', 'Sprint 25'] }));
        L.push(item(!vacio(t.dev_principal), 'Desarrollador principal asignado', { tipo: 'select', campo: 'dev_principal', opciones: d.DESARROLLADORES }));
        if (necesitaSecundario(t, tickets, now)) {
          var bf = busFactor(t.clase_componente, tickets, now);
          L.push(item(!vacio(t.dev_secundario) && t.dev_secundario !== t.dev_principal, 'Desarrollador secundario (regla C.3: componente crítico, bus factor ' + bf + ')', { tipo: 'select', campo: 'dev_secundario', opciones: d.DESARROLLADORES.filter(function (x) { return x !== t.dev_principal; }) }));
        }
        L.push(item(ramaValida(t), 'Rama Git creada con la convención', { tipo: 'text', campo: 'rama_git', ph: 'feat/' + t.id_ticket + '-descripcion-corta', mono: true }));
        if (nivelAlMenos(t, 'Alto')) L.push(item(evidencia(t, 'Caracterización'), 'Pruebas de caracterización (Golden Master) aprobadas (salvaguarda de riesgo ' + nivel(t) + ')', { tipo: 'action', accion: 'evCaracterizacion', label: 'Registrar golden master aprobado' }));
        if (nivelAlMenos(t, 'Crítico')) L.push(item(!vacio(t.spike_aislamiento), 'Mini-spike de aislamiento previo (salvaguarda de riesgo Crítico)', { tipo: 'text', campo: 'spike_aislamiento', ph: 'Qué se aisló y cómo' }));
        break;
      }
      case 5: {
        L.push(item(RE_SHA.test(t.id_commit || ''), 'Cambio confirmado en su rama (commit)', { tipo: 'text', campo: 'id_commit', ph: 'sha, ej. 3f9a1c2', mono: true }));
        L.push(item(!vacio(t.url_pull_request), 'Pull request abierto', { tipo: 'text', campo: 'url_pull_request', ph: 'URL del PR', mono: true }));
        L.push(item(evidencia(t, 'Unitaria', ultimaEntrada(t, 'En Ejecución')), 'Pruebas automatizadas en verde', { tipo: 'action', accion: 'evUnitaria', label: 'Registrar pipeline en verde' }));
        break;
      }
      case 6: {
        L.push(item(evidencia(t, 'Regresión', ultimaEntrada(t, 'Revisión Técnica / QA')), 'Evidencia de prueba de regresión aprobada', { tipo: 'action', accion: 'evRegresion', label: 'Registrar regresión aprobada' }));
        L.push(item(t.revision_aprobada, 'Revisión técnica aprobada', { tipo: 'check', campo: 'revision_aprobada', label: 'Revisión técnica aprobada' }));
        if (nivelAlMenos(t, 'Medio')) L.push(item(!vacio(t.plan_rollback), 'Respaldo del .war anterior (salvaguarda de riesgo ' + nivel(t) + ')', { tipo: 'text', campo: 'plan_rollback', ph: 'Respaldo y forma de volver' }));
        if (nivelAlMenos(t, 'Crítico')) L.push(item(!vacio(t.ventana_despliegue), 'Ventana de despliegue controlada con monitoreo (salvaguarda de riesgo Crítico)', { tipo: 'text', campo: 'ventana_despliegue', ph: 'Ej.: sábado 6:00–8:00, monitoreo 2 h' }));
        break;
      }
      case 7: {
        L.push(item(RE_TAG.test(t.tag_version || ''), 'Versión registrada (SemVer)', { tipo: 'text', campo: 'tag_version', ph: 'v3.5.0', mono: true }));
        L.push(item(t.despliegue_verificado, 'Despliegue verificado en producción', { tipo: 'check', campo: 'despliegue_verificado', label: 'Verificado en producción' }));
        L.push(item(t.esfuerzo_real_h > 0, 'Esfuerzo real registrado', { tipo: 'number', campo: 'esfuerzo_real_h', ph: 'horas' }));
        L.push(item(!vacio(t.lecciones), 'Lecciones aprendidas', { tipo: 'text', campo: 'lecciones', ph: 'Qué aprendimos' }));
        if (necesitaPreventivo(t, tickets, now)) {
          var cand = preventivoCandidato(t, tickets);
          L.push(item(!vacio(t.preventivo_vinculado), 'Sub-ticket preventivo vinculado (regla C.2)', { tipo: 'action', accion: 'vincularPreventivo', label: cand ? 'Vincular ' + cand.id_ticket : 'Crear sub-ticket preventivo' }));
        }
        break;
      }
    }
    return L;
  }

  function gateDeEstado(t) {
    var i = idx(t.estado);
    return (i >= 0 && i < 7) ? i + 1 : null;
  }

  /* ---------- Transiciones de excepción (matriz A.1) ---------- */
  function excepciones(t) {
    var i = idx(t.estado);
    var L = [];
    if (i === 1 || i === 2) L.push({ accion: 'rechazar', label: 'Rechazar', pide: 'Motivo del rechazo' });
    if (i >= 1 && i <= 6) L.push({ accion: 'bloquear', label: 'Bloquear', pide: 'Causa del bloqueo (dependencia externa)' });
    if (t.estado === 'Bloqueado') L.push({ accion: 'desbloquear', label: 'Desbloquear y volver a ' + t.estado_previo });
    if (i === 5) L.push({ accion: 'devolver', label: 'Regresión fallida: devolver a En Ejecución', pide: 'Qué falló' });
    if (i === 6) L.push({ accion: 'rollback', label: 'Falló la verificación: hacer rollback', pide: 'Qué falló en producción' });
    if (t.estado === 'Rollback') L.push({ accion: 'reabrir', label: 'Reabrir en En Ejecución' });
    return L;
  }

  /* ---------- SLA (Taller 2, C.1) ---------- */
  function finEtapa(t, estadoMeta) {
    var f = null;
    var meta = idx(estadoMeta);
    t.HistorialEstados.forEach(function (h) {
      if (f) return;
      var j = idx(h.estado_nuevo);
      if ((j >= meta && j >= 0) || h.estado_nuevo === 'Rechazado') f = ms(h.fecha_cambio);
    });
    return f;
  }

  function sla(t, now) {
    var pol = d.SLA[t.prioridad_sla];
    if (!pol) return null;
    var inicio = ms(t.fecha_creacion);
    var pausa = t.pausado_ms + (t.pausa_desde ? now - ms(t.pausa_desde) : 0);
    var etapas = [
      { nombre: 'Primera respuesta', limite: pol.respuesta, fin: finEtapa(t, E[1]) },
      { nombre: 'Diagnóstico', limite: pol.diagnostico, fin: finEtapa(t, E[3]) },
      { nombre: 'Resolución', limite: pol.resolucion, fin: finEtapa(t, E[7]) }
    ];
    return {
      politica: pol, pausado: !!t.pausa_desde,
      etapas: etapas.map(function (e) {
        var hasta = e.fin || now;
        var horas = Math.max(0, (hasta - inicio - (e.fin ? 0 : pausa)) / H);
        var pct = horas / e.limite;
        return { nombre: e.nombre, limite: e.limite, horas: horas, pct: pct, cumplida: !!e.fin, vencida: pct > 1, alerta: pct >= 0.8 };
      })
    };
  }

  // Etapa activa más comprometida, para la bandeja.
  function slaActivo(t, now) {
    var s = sla(t, now);
    if (!s || !abierto(t)) return null;
    var act = s.etapas.filter(function (e) { return !e.cumplida; });
    return act.length ? act[0] : null;
  }

  /* ---------- KPIs (Taller 2, Parte D) ---------- */
  function cerradosEntre(tickets, now, desdeDias, hastaDias) {
    return tickets.filter(function (t) {
      if (t.estado !== 'Cerrado') return false;
      var dias = (now - ms(t.fecha_cierre)) / D;
      return dias >= desdeDias && dias < hastaDias;
    });
  }

  function semaforoMayor(v, umbral) { return v >= umbral ? 'rojo' : v >= 0.8 * umbral ? 'ambar' : 'verde'; }

  function kpis(tickets, now) {
    var c30 = cerradosEntre(tickets, now, 0, 30);
    var corr = c30.filter(function (t) { return t.tipo_mantenimiento === 'Correctivo'; }).length;
    var reactivo = c30.length ? corr / c30.length * 100 : 0;

    var c90 = cerradosEntre(tickets, now, 0, 90);
    var peor = { modulo: '—', v: 0, n: 0, r: 0 };
    Object.keys(d.MODULOS).forEach(function (m) {
      if (!d.MODULOS[m].core) return;
      var cambios = c90.filter(function (t) { return t.modulo_afectado === m; });
      var reab = cambios.filter(function (t) { return t.num_reaperturas > 0; }).length;
      var v = cambios.length ? reab / cambios.length * 100 : 0;
      if (v >= peor.v) peor = { modulo: d.MODULOS[m].nombre, v: v, n: cambios.length, r: reab };
    });

    function mttr(lista) {
      if (!lista.length) return 0;
      return lista.reduce(function (s, t) { return s + (ms(t.fecha_cierre) - ms(t.fecha_creacion)) / H; }, 0) / lista.length;
    }
    var mAct = mttr(c90), mAnt = mttr(cerradosEntre(tickets, now, 90, 180));
    var incremento = mAnt ? (mAct - mAnt) / mAnt * 100 : 0;

    var minBF = { comp: '—', v: Infinity };
    Object.keys(d.COMPONENTES).forEach(function (k) {
      if (!d.COMPONENTES[k].critico) return;
      var v = busFactor(k, tickets, now);
      if (v < minBF.v) minBF = { comp: d.COMPONENTES[k].nombre_clase, v: v };
    });

    var c14 = cerradosEntre(tickets, now, 0, 14);
    var hTot = c14.reduce(function (s, t) { return s + (t.esfuerzo_real_h || 0); }, 0);
    var hPrev = c14.filter(function (t) { return t.tipo_mantenimiento === 'Preventivo'; }).reduce(function (s, t) { return s + (t.esfuerzo_real_h || 0); }, 0);
    var capacidad = hTot ? hPrev / hTot * 100 : 0;

    return [
      { id: 'reactivo', nombre: 'Mantenimiento reactivo', valor: reactivo, unidad: '%', dec: 0,
        umbral: '> 45 % en el mes', estado: semaforoMayor(reactivo, 45), ley: '7.ª Ley: calidad decreciente',
        formula: 'Correctivos cerrados ÷ total cerrados (30 días) × 100', detalle: corr + ' de ' + c30.length + ' tickets cerrados en 30 días',
        enlace: '#/bandeja?tipo=Correctivo&historico=1' },
      { id: 'regresiones', nombre: 'Densidad de regresiones', valor: peor.v, unidad: '%', dec: 0,
        umbral: '> 10 % en módulos core', estado: semaforoMayor(peor.v, 10), ley: '5.ª Ley: familiaridad',
        formula: 'Reabiertos ÷ cambios en el módulo (90 días) × 100', detalle: 'Peor módulo: ' + peor.modulo + ' (' + peor.r + ' de ' + peor.n + ')',
        enlace: '#/bandeja?historico=1' },
      { id: 'mttr', nombre: 'MTTR', valor: mAct, unidad: 'h', dec: 1,
        umbral: '+25 % trimestral', estado: semaforoMayor(incremento, 25), ley: '2.ª Ley: complejidad creciente',
        formula: 'Σ tiempo de resolución ÷ tickets resueltos', detalle: (incremento >= 0 ? '+' : '') + incremento.toFixed(0) + ' % frente al trimestre anterior (' + mAnt.toFixed(1) + ' h)',
        enlace: '#/bandeja?historico=1&estado=Cerrado' },
      { id: 'bus', nombre: 'Factor de bus', valor: minBF.v === Infinity ? 0 : minBF.v, unidad: '', dec: 0,
        umbral: '< 2 en componente crítico', estado: minBF.v < 2 ? 'rojo' : 'verde', ley: '5.ª Ley: familiaridad',
        formula: 'Desarrolladores distintos con ticket cerrado en el componente (90 días)', detalle: 'Mínimo en ' + minBF.comp,
        enlace: '#/bandeja?componente=COMP-017&historico=1' },
      { id: 'preventivo', nombre: 'Capacidad preventiva', valor: capacidad, unidad: '%', dec: 0,
        umbral: '< 20 % del sprint', estado: capacidad < 20 ? 'rojo' : capacidad < 25 ? 'ambar' : 'verde', ley: '7.ª y 2.ª Ley, regla C.2',
        formula: 'Horas reales preventivas ÷ horas del sprint (14 días) × 100', detalle: hPrev + ' de ' + hTot + ' h en el sprint actual',
        enlace: '#/bandeja?tipo=Preventivo&historico=1' }
    ];
  }

  function porTipo(tickets) {
    return d.TIPOS.map(function (tp) {
      var de = tickets.filter(function (t) { return t.tipo_mantenimiento === tp; });
      return { tipo: tp, abiertos: de.filter(abierto).length, cerrados: de.filter(function (t) { return t.estado === 'Cerrado'; }).length };
    });
  }

  function modulosEnContencion(tickets, now) {
    var res = [];
    Object.keys(d.COMPONENTES).forEach(function (k) {
      var r = reglaC2(k, tickets, now);
      if (r.aplica) res.push({ comp: d.COMPONENTES[k], motivos: r.motivos });
    });
    return res;
  }

  window.SIA.rules = {
    idx: idx, abierto: abierto, DIMENSIONES: DIMENSIONES, RANGOS: RANGOS, RESPONSABLE: RESPONSABLE,
    sugerirRiesgo: sugerirRiesgo, puntaje: puntaje, rango: rango, nivel: nivel,
    duplicadoDe: duplicadoDe, reglaC2: reglaC2, busFactor: busFactor, preventivoCandidato: preventivoCandidato,
    necesitaPreventivo: necesitaPreventivo, necesitaSecundario: necesitaSecundario,
    ramaValida: ramaValida, condiciones: condiciones, gateDeEstado: gateDeEstado, excepciones: excepciones,
    sla: sla, slaActivo: slaActivo, kpis: kpis, porTipo: porTipo, modulosEnContencion: modulosEnContencion
  };
})();
