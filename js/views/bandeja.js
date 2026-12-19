/* Vista 2: bandeja de tickets con filtros (tipo ISO, estado, prioridad SLA, riesgo). Los filtros viven en la URL. */
(function () {
  'use strict';
  window.SIA.views = window.SIA.views || {};
  var d = window.SIA.data, R = window.SIA.rules, S = window.SIA.store, ui = window.SIA.ui;
  var esc = ui.esc;

  var FILTROS = [
    { clave: 'tipo', label: 'Tipo ISO 14764', opciones: d.TIPOS },
    { clave: 'estado', label: 'Estado', opciones: d.ESTADOS.concat(d.EXCEPCIONES) },
    { clave: 'prioridad', label: 'Prioridad SLA', opciones: d.PRIORIDADES },
    { clave: 'riesgo', label: 'Nivel de riesgo', opciones: d.NIVELES.concat(['Sin evaluar']) }
  ];

  function filtrar(lista, q) {
    return lista.filter(function (t) {
      if (!q.historico && t.historico) return false;
      if (q.tipo && t.tipo_mantenimiento !== q.tipo) return false;
      if (q.estado && t.estado !== q.estado) return false;
      if (q.prioridad && t.prioridad_sla !== q.prioridad) return false;
      if (q.componente && t.clase_componente !== q.componente) return false;
      if (q.riesgo) { var n = R.nivel(t) || 'Sin evaluar'; if (n !== q.riesgo) return false; }
      if (q.texto) {
        var s = (t.id_ticket + ' ' + t.titulo + ' ' + ((d.COMPONENTES[t.clase_componente] || {}).nombre_clase || '')).toLowerCase();
        if (s.indexOf(q.texto.toLowerCase()) < 0) return false;
      }
      return true;
    });
  }

  function celdaSla(t, now) {
    var e = R.slaActivo(t, now);
    if (!e) return '<span class="muted">' + (t.estado === 'Cerrado' ? 'Cumplido' : t.estado === 'Rechazado' ? 'No aplica' : R.abierto(t) && !t.prioridad_sla ? 'Inicia en el triaje' : '—') + '</span>';
    var resto = e.limite - e.horas;
    var cls = e.vencida ? 'sla-rojo' : e.alerta ? 'sla-ambar' : 'sla-verde';
    var txt = e.vencida ? 'Vencido hace ' + ui.horas(-resto) : 'Quedan ' + ui.horas(resto);
    return '<span class="sla-cel ' + cls + '"><span class="sla-dot" aria-hidden="true"></span>' + txt + '<span class="sla-etapa">' + esc(e.nombre) + '</span></span>';
  }

  function ordenar(a, b) {
    var pa = a.prioridad_sla || 'P9', pb = b.prioridad_sla || 'P9';
    if (a.historico !== b.historico) return a.historico ? 1 : -1;
    if (pa !== pb) return pa < pb ? -1 : 1;
    return a.id_ticket < b.id_ticket ? -1 : 1;
  }

  function html(segs, q) {
    var now = S.now();
    var todos = S.tickets();
    var lista = filtrar(todos, q).sort(ordenar);
    var activos = Object.keys(q).filter(function (k) { return q[k] && k !== 'historico'; }).length;

    var s = '<header class="page-head"><div><h1>Bandeja de tickets</h1>' +
      '<p class="lead">' + lista.length + ' de ' + todos.filter(function (t) { return q.historico || !t.historico; }).length + ' tickets. Ordenados por prioridad SLA.</p></div>' +
      '<a class="btn" href="#/nuevo">Registrar ticket</a></header>';

    s += '<form class="filtros panel" id="filtros" role="search" aria-label="Filtros de la bandeja">';
    s += '<label class="campo campo-buscar"><span>Buscar</span><input type="search" name="texto" value="' + esc(q.texto || '') + '" placeholder="TK-02, pasarela, MatriculaService…"></label>';
    FILTROS.forEach(function (f) {
      s += '<label class="campo"><span>' + f.label + '</span><select name="' + f.clave + '">' + ui.opciones(f.opciones, q[f.clave], null, 'Todos') + '</select></label>';
    });
    s += '<label class="check"><input type="checkbox" name="historico" value="1"' + (q.historico ? ' checked' : '') + '> Incluir histórico simulado</label>';
    if (activos || q.historico) s += '<a class="btn btn-quiet" href="#/bandeja">Quitar filtros</a>';
    if (q.componente) s += '<input type="hidden" name="componente" value="' + esc(q.componente) + '"><span class="chip">Componente: ' + esc((d.COMPONENTES[q.componente] || {}).nombre_clase || q.componente) + '</span>';
    s += '</form>';

    if (!lista.length) {
      s += '<section class="panel vacio"><p>Ningún ticket cumple estos filtros.</p><p><a class="btn btn-quiet" href="#/bandeja">Quitar filtros</a></p></section>';
      return s;
    }

    s += '<div class="tabla-wrap panel"><table class="tabla"><thead><tr>' +
      '<th scope="col">Ticket</th><th scope="col">Tipo ISO</th><th scope="col">Estado</th><th scope="col">Prioridad</th><th scope="col">Riesgo</th><th scope="col">SLA</th>' +
      '</tr></thead><tbody>';
    lista.forEach(function (t) {
      var c = d.COMPONENTES[t.clase_componente];
      s += '<tr class="' + (t.historico ? 'fila-historico' : '') + '">' +
        '<td class="col-ticket"><a class="tk-link" href="#/ticket/' + esc(t.id_ticket) + '"><span class="tk-id">' + esc(t.id_ticket) + '</span><span class="tk-titulo">' + esc(t.titulo) + '</span></a>' +
        (c ? '<span class="tk-comp mono">' + esc(c.nombre_clase) + '</span>' : '') + (t.historico ? '<span class="tag-hist">Histórico simulado</span>' : '') + '</td>' +
        '<td>' + ui.chipTipo(t.tipo_mantenimiento) + '</td>' +
        '<td>' + ui.chipEstado(t) + ui.miniRiel(t) + '</td>' +
        '<td>' + ui.chipPrioridad(t.prioridad_sla) + '</td>' +
        '<td>' + ui.chipNivel(t) + '</td>' +
        '<td>' + celdaSla(t, now) + '</td></tr>';
    });
    s += '</tbody></table></div>';
    return s;
  }

  function mount(root) {
    var form = root.querySelector('#filtros');
    function aplicar() {
      var fd = new FormData(form), partes = [];
      fd.forEach(function (v, k) { if (v) partes.push(encodeURIComponent(k) + '=' + encodeURIComponent(v)); });
      var h = '#/bandeja' + (partes.length ? '?' + partes.join('&') : '');
      if (location.hash !== h) location.hash = h;
    }
    form.addEventListener('change', aplicar);
    form.addEventListener('submit', function (e) { e.preventDefault(); aplicar(); });
    var buscar = form.querySelector('input[name="texto"]');
    var timer;
    buscar.addEventListener('input', function () {
      clearTimeout(timer);
      timer = setTimeout(function () {
        aplicar();
        var b = document.querySelector('#filtros input[name="texto"]');
        if (b) { b.focus(); b.setSelectionRange(b.value.length, b.value.length); }
      }, 350);
    });
  }

  window.SIA.views.bandeja = { html: html, mount: mount };
})();
