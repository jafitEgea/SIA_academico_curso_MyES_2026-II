/* Utilidades de interfaz compartidas por las vistas. */
(function () {
  'use strict';
  var d = window.SIA.data, R = window.SIA.rules;

  function esc(v) {
    return String(v === null || v === undefined ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function horas(h) {
    if (h < 1) return Math.round(h * 60) + ' min';
    if (h < 48) return (Math.round(h * 10) / 10).toString().replace('.', ',') + ' h';
    return Math.round(h / 24) + ' días';
  }

  function fecha(isoStr) {
    if (!isoStr) return '—';
    var f = new Date(isoStr);
    return f.toLocaleDateString('es-CO', { day: '2-digit', month: 'short' }) + ' ' + f.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });
  }

  function slug(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-'); }

  function chipNivel(t) {
    var p = R.puntaje(t.riesgo), n = R.nivel(t);
    if (!n) return '<span class="chip chip-vacio">Sin evaluar</span>';
    return '<span class="chip nivel-' + slug(n) + '">' + esc(n) + ' <span class="chip-num">' + p + '/16</span></span>';
  }

  function chipPrioridad(p) { return p ? '<span class="chip prio prio-' + esc(p.toLowerCase()) + '">' + esc(p) + '</span>' : '<span class="chip chip-vacio">Sin prioridad</span>'; }
  function chipTipo(tp) { return tp ? '<span class="chip tipo">' + esc(tp) + '</span>' : '<span class="chip chip-vacio">Sin clasificar</span>'; }

  function chipEstado(t) {
    var cls = t.estado === 'Bloqueado' || t.estado === 'Rollback' ? 'estado-alerta' : t.estado === 'Rechazado' ? 'estado-fin' : t.estado === 'Cerrado' ? 'estado-ok' : '';
    return '<span class="estado ' + cls + '">' + esc(t.estado) + '</span>';
  }

  // Posición en el riel: el estado actual, o el estado previo si está en excepción.
  function posRiel(t) {
    var i = R.idx(t.estado);
    if (i >= 0) return i;
    if (t.estado === 'Bloqueado') return R.idx(t.estado_previo);
    if (t.estado === 'Rollback') return 6;
    if (t.estado === 'Rechazado') {
      var h = t.HistorialEstados[t.HistorialEstados.length - 1];
      return h ? R.idx(h.estado_anterior) : 0;
    }
    return 0;
  }

  function miniRiel(t) {
    var p = posRiel(t), s = '<span class="mini-riel" aria-hidden="true">';
    for (var i = 0; i < 8; i++) s += '<i class="' + (i < p ? 'hecho' : i === p ? 'actual' : '') + '"></i>';
    return s + '</span>';
  }

  var CORTOS = ['Recepción', 'Triaje', 'Análisis', 'Priorizado', 'Ejecución', 'QA', 'Despliegue', 'Cerrado'];

  function riel(t) {
    var p = posRiel(t);
    var exc = R.idx(t.estado) < 0;
    var s = '<ol class="riel' + (exc ? ' riel-exc' : '') + '" aria-label="Ciclo de vida del ticket" style="--pos:' + p + '">';
    s += '<span class="riel-barra" aria-hidden="true"><span class="riel-avance"></span></span>';
    for (var i = 0; i < 8; i++) {
      var cls = i < p ? 'hecho' : i === p ? 'actual' : 'pendiente';
      s += '<li class="estacion ' + cls + '"' + (i === p ? ' aria-current="step"' : '') + ' title="' + esc(d.ESTADOS[i]) + '">';
      s += '<span class="estacion-num">' + (i + 1) + '</span><span class="estacion-nombre">' + CORTOS[i] + '</span>';
      if (i < 7) s += '<span class="qg ' + (i < p ? 'abierto' : 'cerrado') + '" title="QG' + (i + 1) + '">QG' + (i + 1) + '</span>';
      s += '</li>';
    }
    return s + '</ol>';
  }

  var toastTimer = null;
  function toast(msg, tipo) {
    var el = document.getElementById('toast');
    el.textContent = msg;
    el.className = 'toast visible' + (tipo ? ' toast-' + tipo : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.className = 'toast'; }, 3800);
  }

  function opciones(lista, sel, etiquetas, vacioLabel) {
    var s = '<option value="">' + esc(vacioLabel || 'Elegir…') + '</option>';
    lista.forEach(function (v, i) { s += '<option value="' + esc(v) + '"' + (v === sel ? ' selected' : '') + '>' + esc(etiquetas ? etiquetas[i] : v) + '</option>'; });
    return s;
  }

  window.SIA.ui = { esc: esc, horas: horas, fecha: fecha, slug: slug, chipNivel: chipNivel, chipPrioridad: chipPrioridad, chipTipo: chipTipo, chipEstado: chipEstado, miniRiel: miniRiel, riel: riel, toast: toast, opciones: opciones, posRiel: posRiel };
})();
