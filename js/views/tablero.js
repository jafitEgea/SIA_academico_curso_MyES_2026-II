/* Vista 1: tablero de diagnóstico evolutivo. KPIs del Taller 2 (Parte D) calculados en vivo. */
(function () {
  'use strict';
  window.SIA.views = window.SIA.views || {};
  var d = window.SIA.data, R = window.SIA.rules, S = window.SIA.store, ui = window.SIA.ui;
  var esc = ui.esc;

  var PALABRA = { verde: 'En umbral', ambar: 'Cerca del umbral', rojo: 'Alerta' };

  function instrumento(k) {
    var val = k.valor.toFixed(k.dec).replace('.', ',');
    return '<a class="kpi kpi-' + k.estado + '" href="' + esc(k.enlace) + '">' +
      '<span class="kpi-nombre">' + esc(k.nombre) + '</span>' +
      '<span class="kpi-valor">' + val + '<span class="kpi-unidad">' + esc(k.unidad) + '</span></span>' +
      '<span class="kpi-estado"><span class="kpi-luz" aria-hidden="true"></span>' + PALABRA[k.estado] + '</span>' +
      '<span class="kpi-umbral">Umbral: ' + esc(k.umbral) + '</span>' +
      '<span class="kpi-detalle">' + esc(k.detalle) + '</span>' +
      '<span class="kpi-formula">' + esc(k.formula) + '</span>' +
      '<span class="kpi-ley">' + esc(k.ley) + '</span></a>';
  }

  function barrasTipo(tickets) {
    var datos = R.porTipo(tickets);
    var max = Math.max.apply(null, datos.map(function (x) { return x.abiertos + x.cerrados; })) || 1;
    var s = '<ul class="barras" aria-label="Tickets por tipo ISO 14764">';
    datos.forEach(function (x) {
      var tot = x.abiertos + x.cerrados;
      s += '<li><a href="#/bandeja?tipo=' + encodeURIComponent(x.tipo) + '&historico=1" class="barra-fila"><span class="barra-label">' + esc(x.tipo) + '</span>' +
        '<span class="barra-pista"><span class="seg seg-cerrado" style="width:' + (x.cerrados / max * 100).toFixed(1) + '%"></span><span class="seg seg-abierto" style="width:' + (x.abiertos / max * 100).toFixed(1) + '%"></span></span>' +
        '<span class="barra-num">' + tot + '<small>' + x.abiertos + (x.abiertos === 1 ? ' abierto' : ' abiertos') + '</small></span></a></li>';
    });
    s += '</ul><p class="leyenda"><span class="ley-cerrado"></span>Cerrados <span class="ley-abierto"></span>Abiertos</p>';
    return s;
  }

  function html() {
    var now = S.now();
    var tickets = S.tickets();
    // Para la socialización se muestran cuatro indicadores: los tres exigidos
    // por la guía y el factor de bus como KPI propio. Los demás siguen
    // calculándose en rules.js y quedan disponibles para futuras ampliaciones.
    var ks = R.kpis(tickets, now).slice(0, 4);
    var rojos = ks.filter(function (k) { return k.estado === 'rojo'; }).length;
    var abiertos = tickets.filter(function (t) { return R.abierto(t) && !t.historico; });

    var s = '<header class="page-head"><div><h1>Diagnóstico evolutivo</h1>' +
      '<p class="lead">' + (rojos ? rojos + ' de 4 indicadores en alerta.' : 'Los 4 indicadores están dentro del umbral.') + ' ' + abiertos.length + ' tickets abiertos en SIA-Académico v3.4.</p></div>' +
      '<a class="btn btn-primario" href="#/ticket/TK-02">Abrir recorrido TK-02</a></header>';

    s += '<section class="kpis" aria-label="Indicadores clave">' + ks.map(instrumento).join('') + '</section>';
    s += '<p class="nota-datos">Recorrido recomendado: tablero → tickets → TK-02 → Quality Gates. Los 20 tickets cerrados son histórico simulado para calcular los indicadores.</p>';

    s += '<section class="panel ruta-demo"><div class="panel-head"><h2>Ruta de la demostración</h2><span class="muted">4 decisiones, 4 vistas</span></div><ol>' +
      '<li><strong>Diagnosticar:</strong> leer los KPI y detectar el hotspot de Pagos.</li>' +
      '<li><strong>Priorizar:</strong> abrir la bandeja y ubicar TK-02 como P1 Adaptativo.</li>' +
      '<li><strong>Gobernar:</strong> verificar riesgo, cobertura, bus factor y Quality Gates.</li>' +
      '<li><strong>Trazar:</strong> mostrar rama, PR, versión y rollback del cambio.</li></ol>' +
      '<p class="muted">El cuarto KPI propio es el factor de bus: hace visible la concentración de conocimiento en componentes críticos.</p></section>';

    s += '<div class="tablero-grid">';
    s += '<section class="panel"><div class="panel-head"><h2>Tickets por tipo ISO 14764</h2><a href="#/bandeja?historico=1">Ver todos</a></div>' + barrasTipo(tickets) + '</section>';

    var cont = R.modulosEnContencion(tickets, now);
    s += '<section class="panel"><div class="panel-head"><h2>Componentes en contención</h2><span class="muted">Regla C.2</span></div>';
    if (!cont.length) s += '<p class="muted">Ningún componente cumple la condición de la regla C.2.</p>';
    else {
      s += '<ul class="contencion">';
      cont.forEach(function (x) {
        var bf = R.busFactor(x.comp.id_componente, tickets, now);
        s += '<li><a href="#/bandeja?componente=' + esc(x.comp.id_componente) + '"><span class="mono">' + esc(x.comp.nombre_clase) + '</span>' +
          '<span class="muted">' + esc(x.motivos.join('; ')) + '</span>' +
          (x.comp.critico && bf < 2 ? '<span class="chip chip-error">Bus factor ' + bf + '</span>' : '') + '</a></li>';
      });
      s += '</ul>';
    }
    s += '</section>';

    var enRiesgo = abiertos.map(function (t) { return { t: t, e: R.slaActivo(t, now) }; })
      .filter(function (x) { return x.e && x.e.alerta; })
      .sort(function (a, b) { return b.e.pct - a.e.pct; });
    s += '<section class="panel"><div class="panel-head"><h2>SLA en riesgo</h2><span class="muted">80 % del plazo o más</span></div>';
    if (!enRiesgo.length) s += '<p class="muted">Ningún ticket abierto pasa del 80 % de su plazo.</p>';
    else {
      s += '<ul class="sla-lista">';
      enRiesgo.forEach(function (x) {
        s += '<li><a href="#/ticket/' + esc(x.t.id_ticket) + '"><span class="tk-id">' + esc(x.t.id_ticket) + '</span>' + ui.chipPrioridad(x.t.prioridad_sla) +
          '<span>' + esc(x.e.nombre) + ': ' + Math.round(x.e.pct * 100) + ' %</span>' + (x.e.vencida ? '<span class="chip chip-error">Vencido</span>' : '') + '</a></li>';
      });
      s += '</ul>';
    }
    s += '</section>';

    s += '<section class="panel"><div class="panel-head"><h2>Leyes de Lehman vigiladas</h2></div><dl class="leyes">' +
      '<div><dt>2.ª Complejidad creciente</dt><dd>MTTR y capacidad preventiva</dd></div>' +
      '<div><dt>5.ª Conservación de la familiaridad</dt><dd>Densidad de regresiones y factor de bus</dd></div>' +
      '<div><dt>7.ª Calidad decreciente</dt><dd>Mantenimiento reactivo y capacidad preventiva</dd></div></dl></section>';
    s += '</div>';
    return s;
  }

  window.SIA.views.tablero = { html: html };
})();
