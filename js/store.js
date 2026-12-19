/* Estado de la demo: en memoria y en localStorage. "Reiniciar demo" vuelve a la semilla. */
(function () {
  'use strict';
  var d = window.SIA.data, R = window.SIA.rules;
  var KEY = 'sia-mesa-mantenimiento-taller4-v3';
  var state = null;
  var oyentes = [];

  function now() { return Date.now(); }
  function iso(ms) { return new Date(ms).toISOString(); }

  function guardar() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* modo privado: solo memoria */ }
    oyentes.forEach(function (f) { f(); });
  }

  function cargar() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var guardado = JSON.parse(raw);
        // Solo se usa si tiene la forma de este prototipo; si no, se vuelve a la semilla.
        if (guardado && Array.isArray(guardado.tickets)) { state = guardado; return; }
      }
    } catch (e) { /* ignora y usa semilla */ }
    state = d.construirSemilla(now());
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* nada */ }
  }

  function reiniciar() { state = d.construirSemilla(now()); guardar(); }

  function tickets() { return state.tickets; }
  function ticket(id) {
    for (var i = 0; i < state.tickets.length; i++) if (state.tickets[i].id_ticket === id) return state.tickets[i];
    return null;
  }

  function registrarHistorial(t, desde, hasta, resp, obs) {
    t.HistorialEstados.push({ id_historial: t.HistorialEstados.length + 1, estado_anterior: desde, estado_nuevo: hasta, fecha_cambio: iso(now()), responsable: resp, observacion: obs || '' });
  }

  function setCampo(id, campo, valor) {
    var t = ticket(id);
    if (!t) return;
    if (campo === 'clase_componente') {
      var c = d.COMPONENTES[valor];
      t.clase_componente = valor;
      if (c) { t.modulo_afectado = c.id_modulo; t.cobertura_est = c.cobertura_pct; t.tiene_pruebas_auto = c.cobertura_pct > 0; }
    } else if (campo === 'esfuerzo_estimado_h' || campo === 'esfuerzo_real_h') {
      var n = parseFloat(valor);
      t[campo] = isNaN(n) ? null : n;
    } else {
      t[campo] = valor;
    }
    guardar();
  }

  function setRiesgo(id, riesgo) {
    var t = ticket(id);
    if (!t) return;
    t.riesgo = riesgo;
    guardar();
  }

  // Avance por el ciclo feliz. Solo si el QG está completo.
  function avanzar(id) {
    var t = ticket(id);
    var g = R.gateDeEstado(t);
    if (!g) return { ok: false, error: 'Este estado no tiene siguiente paso.' };
    var pend = R.condiciones(t, g, state.tickets, now()).filter(function (c) { return !c.ok; });
    if (pend.length) return { ok: false, error: 'Falta: ' + pend.map(function (c) { return c.texto; }).join('; ') + '.' };
    var desde = t.estado, hasta = d.ESTADOS[g];
    t.estado = hasta;
    if (hasta === 'Cerrado') t.fecha_cierre = iso(now());
    registrarHistorial(t, desde, hasta, R.RESPONSABLE[g - 1], 'QG' + g + ' cumplido');
    guardar();
    return { ok: true, estado: hasta, gate: g };
  }

  function excepcion(id, accion, texto) {
    var t = ticket(id);
    var desde = t.estado;
    var resp = 'Líder de Triaje';
    switch (accion) {
      case 'rechazar':
        t.estado = 'Rechazado'; t.motivo = texto; t.fecha_cierre = iso(now());
        registrarHistorial(t, desde, 'Rechazado', resp, 'Motivo: ' + texto + '. Solicitante notificado.');
        break;
      case 'bloquear':
        t.estado_previo = desde; t.estado = 'Bloqueado'; t.pausa_desde = iso(now());
        registrarHistorial(t, desde, 'Bloqueado', 'Desarrollador / Líder', 'Causa: ' + texto + '. Reloj SLA en pausa.');
        break;
      case 'desbloquear':
        t.pausado_ms += now() - new Date(t.pausa_desde).getTime(); t.pausa_desde = null;
        t.estado = t.estado_previo; t.estado_previo = '';
        registrarHistorial(t, 'Bloqueado', t.estado, 'Desarrollador / Líder', 'Dependencia resuelta. Vuelve al estado donde estaba.');
        break;
      case 'devolver':
        t.EvidenciaPruebas.push({ id_evidencia: t.EvidenciaPruebas.length + 1, id_ticket: t.id_ticket, tipo_prueba: 'Regresión', resultado: 'Fallida', fecha_ejecucion: iso(now()), url_reporte: 'ci/reportes/' + t.id_ticket + '/regresion-' + (t.EvidenciaPruebas.length + 1) + '.html' });
        t.estado = 'En Ejecución'; t.revision_aprobada = false;
        registrarHistorial(t, desde, 'En Ejecución', 'Revisor QA / Arquitecto', 'Regresión fallida: ' + texto + '. Se corrige en la misma rama.');
        break;
      case 'rollback':
        t.estado = 'Rollback'; t.despliegue_verificado = false;
        registrarHistorial(t, desde, 'Rollback', 'Gestor de Configuración', 'Falló la verificación: ' + texto + '. Se restauró la versión anterior.');
        break;
      case 'reabrir':
        t.estado = 'En Ejecución'; t.num_reaperturas += 1;
        registrarHistorial(t, 'Rollback', 'En Ejecución', 'Gestor de Configuración', 'Ticket reabierto tras rollback (reapertura ' + t.num_reaperturas + ').');
        break;
    }
    guardar();
    return t.estado;
  }

  function agregarEvidencia(id, tipo) {
    var t = ticket(id);
    var n = t.EvidenciaPruebas.length + 1;
    t.EvidenciaPruebas.push({ id_evidencia: n, id_ticket: id, tipo_prueba: tipo, resultado: 'Aprobada', fecha_ejecucion: iso(now()), url_reporte: 'ci/reportes/' + id + '/' + tipo.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') + '-' + n + '.html' });
    guardar();
  }

  function nuevoId() { var n = state.siguiente++; return 'TK-' + (n < 10 ? '0' + n : n); }

  function crear(datos) {
    var t = d.baseTicket(datos);
    t.id_ticket = nuevoId();
    t.fecha_creacion = iso(now());
    t.estado = d.ESTADOS[0];
    state.tickets.push(t);
    guardar();
    return t;
  }

  // Regla C.2: vincula el preventivo abierto del componente o crea uno nuevo.
  function vincularPreventivo(id) {
    var t = ticket(id);
    var cand = R.preventivoCandidato(t, state.tickets);
    if (!cand) {
      var c = d.COMPONENTES[t.clase_componente];
      cand = d.baseTicket({
        titulo: 'Pruebas de caracterización y refactorización de ' + c.nombre_clase,
        descripcion: 'Sub-ticket preventivo creado por la regla C.2 desde ' + t.id_ticket + '.',
        descripcion_reproducible: true, evidencia_adjunta: 'Regla C.2', solicitante: 'Sistema (regla C.2)', canal: 'Automático',
        tipo_mantenimiento: 'Preventivo', subcausa_raiz: 'Contención de deuda técnica (regla C.2)', severidad: 'Media', prioridad_sla: 'P2',
        clase_componente: t.clase_componente, preventivo_vinculado: t.id_ticket
      });
      cand.id_ticket = nuevoId();
      cand.fecha_creacion = iso(now());
      state.tickets.push(cand);
    }
    t.preventivo_vinculado = cand.id_ticket;
    registrarHistorial(t, t.estado, t.estado, 'Sistema (regla C.2)', 'Vinculado el preventivo ' + cand.id_ticket + '.');
    guardar();
    return cand.id_ticket;
  }

  function suscribir(f) { oyentes.push(f); }

  cargar();
  window.SIA.store = {
    tickets: tickets, ticket: ticket, setCampo: setCampo, setRiesgo: setRiesgo, avanzar: avanzar, excepcion: excepcion,
    agregarEvidencia: agregarEvidencia, crear: crear, vincularPreventivo: vincularPreventivo, reiniciar: reiniciar,
    suscribir: suscribir, now: now
  };
})();
