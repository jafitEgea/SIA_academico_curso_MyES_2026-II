/* Vista 4: detalle del ticket con riel de estados, Quality Gates, gobernanza, SLA y trazabilidad Git. */
(function () {
  'use strict';
  window.SIA.views = window.SIA.views || {};
  var d = window.SIA.data, R = window.SIA.rules, S = window.SIA.store, ui = window.SIA.ui;
  var esc = ui.esc;
  var posPrevia = {};

  function controlFix(t, c, i) {
    var f = c.fix;
    if (!f || c.ok && f.tipo !== 'check') return '';
    var id = 'fix-' + i;
    switch (f.tipo) {
      case 'text':
      case 'number':
        return '<form class="fix" data-campo="' + f.campo + '"><label class="sr" for="' + id + '">' + esc(c.texto) + '</label>' +
          '<input id="' + id + '" class="' + (f.mono ? 'mono' : '') + '" type="' + (f.tipo === 'number' ? 'number' : 'text') + '"' + (f.tipo === 'number' ? ' min="0" step="0.5"' : '') +
          ' name="valor" value="' + esc(t[f.campo] === null ? '' : t[f.campo]) + '" placeholder="' + esc(f.ph || '') + '"><button class="btn btn-sm" type="submit">Guardar</button></form>';
      case 'select':
        return '<form class="fix" data-campo="' + f.campo + '"><label class="sr" for="' + id + '">' + esc(c.texto) + '</label>' +
          '<select id="' + id + '" name="valor" data-auto="1">' + ui.opciones(f.opciones, t[f.campo], f.etiquetas) + '</select></form>';
      case 'check':
        return c.ok ? '' : '<button class="btn btn-sm" type="button" data-check="' + f.campo + '">' + esc(f.label) + '</button>';
      case 'action':
        return '<button class="btn btn-sm" type="button" data-accion="' + f.accion + '">' + esc(f.label) + '</button>';
      case 'link':
        return '<a class="btn btn-sm btn-quiet" href="' + esc(f.href) + '">' + esc(f.label) + '</a>';
    }
    return '';
  }

  function panelGate(t, now) {
    var g = R.gateDeEstado(t);
    if (!g) {
      if (t.estado === 'Cerrado') return '<section class="panel gate gate-fin"><h2>Ticket cerrado</h2><p>Cierre auditado el ' + ui.fecha(t.fecha_cierre) + '. Versión <span class="mono">' + esc(t.tag_version) + '</span>.</p><p>' + esc(t.lecciones) + '</p></section>';
      if (t.estado === 'Rechazado') return '<section class="panel gate gate-fin"><h2>Ticket rechazado</h2><p>' + esc(t.motivo) + '</p></section>';
      return '<section class="panel gate gate-exc"><h2>' + esc(t.estado) + '</h2><p>' + (t.estado === 'Bloqueado' ? 'El reloj SLA está en pausa. Al desbloquear vuelve a ' + esc(t.estado_previo) + '.' : 'Se restauró la versión anterior. Reabra el ticket para corregir en la misma rama.') + '</p></section>';
    }
    var conds = R.condiciones(t, g, S.tickets(), now);
    var pend = conds.filter(function (c) { return !c.ok; }).length;
    var siguiente = d.ESTADOS[g];
    var s = '<section class="panel gate" aria-labelledby="gate-titulo">';
    s += '<div class="gate-head"><h2 id="gate-titulo"><span class="gate-num">QG' + g + '</span> Para pasar a ' + esc(siguiente) + '</h2>' +
      '<span class="gate-resp">Responsable: ' + esc(R.RESPONSABLE[g - 1]) + '</span></div>';
    s += '<ul class="checklist">';
    conds.forEach(function (c, i) {
      s += '<li class="' + (c.ok ? 'ok' : 'falta') + '"><span class="marca" aria-hidden="true">' + (c.ok ? '✓' : '✗') + '</span>' +
        '<span class="cond"><span class="cond-txt">' + esc(c.texto) + '<span class="sr">' + (c.ok ? ' (cumplida)' : ' (pendiente)') + '</span></span>' + controlFix(t, c, i) + '</span></li>';
    });
    s += '</ul>';
    s += '<div class="gate-accion">';
    if (pend) s += '<p class="bloqueo" id="gate-msg"><span class="candado" aria-hidden="true"></span>Bloqueado por QG' + g + ': ' + (pend === 1 ? 'falta 1 condición' : 'faltan ' + pend + ' condiciones') + '.</p>';
    else s += '<p class="listo" id="gate-msg">QG' + g + ' completo. Puede avanzar.</p>';
    s += '<button type="button" class="btn btn-primario" data-accion="avanzar" aria-describedby="gate-msg"' + (pend ? ' disabled' : '') + '>Avanzar a ' + esc(siguiente) + '</button></div>';
    return s + '</section>';
  }

  function panelExcepciones(t) {
    var ex = R.excepciones(t);
    if (!ex.length) return '';
    var s = '<section class="panel"><h2>Otras transiciones</h2><div class="excepciones">';
    ex.forEach(function (x) {
      if (x.pide) {
        s += '<form class="exc" data-exc="' + x.accion + '"><label><span>' + esc(x.pide) + '</span><input name="texto" required></label>' +
          '<button class="btn btn-sm btn-alerta" type="submit">' + esc(x.label) + '</button></form>';
      } else {
        s += '<button class="btn btn-sm" type="button" data-exc-directa="' + x.accion + '">' + esc(x.label) + '</button>';
      }
    });
    return s + '</div></section>';
  }

  function panelRiesgo(t) {
    var editable = R.idx(t.estado) >= 0 && R.idx(t.estado) <= 2;
    var sug = R.sugerirRiesgo(t.clase_componente);
    var r = t.riesgo || {};
    var p = R.puntaje(r), rg = R.rango(p);
    var s = '<section class="panel" id="riesgo" tabindex="-1"><div class="panel-head"><h2>Escala de riesgo</h2>' +
      '<span class="muted">Anexo del Taller 1 · 4 dimensiones de 1 a 4</span></div>';
    s += '<div class="escala">';
    R.DIMENSIONES.forEach(function (dim) {
      s += '<fieldset class="dim"' + (editable ? '' : ' disabled') + '><legend>' + esc(dim.nombre) + '</legend><div class="dim-opciones">';
      dim.niveles.forEach(function (txt, i) {
        var v = i + 1;
        var esSug = sug[dim.clave] === v;
        s += '<label class="dim-op' + (r[dim.clave] === v ? ' sel' : '') + '"><input type="radio" name="r-' + dim.clave + '" value="' + v + '"' + (r[dim.clave] === v ? ' checked' : '') + '>' +
          '<span class="dim-pts">' + v + '</span><span class="dim-txt">' + esc(txt) + (esSug ? '<span class="sugerido">Sugerido por el componente</span>' : '') + '</span></label>';
      });
      s += '</div></fieldset>';
    });
    s += '</div><div class="escala-total">';
    s += '<p class="total"><span class="total-num">' + (p || '–') + '</span><span class="total-de">/16</span> ' + (rg ? '<span class="chip nivel-' + ui.slug(rg.nivel) + '">' + rg.nivel + '</span>' : '<span class="muted">Complete las 4 dimensiones</span>') + '</p>';
    if (rg) s += '<p class="salvaguarda"><strong>Salvaguarda mínima exigible:</strong> ' + esc(rg.salvaguarda) + '</p>';
    if (editable) {
      if (t.riesgo && t.riesgo.confirmado) s += '<p class="listo">Evaluación confirmada.</p>';
      else s += '<button class="btn" type="button" data-accion="confirmarRiesgo"' + (p ? '' : ' disabled') + '>Confirmar evaluación</button>';
    }
    return s + '</div></section>';
  }

  function panelAlertas(t, now) {
    var c = d.COMPONENTES[t.clase_componente];
    var s = '';
    if (c && c.cobertura_pct < 20) {
      s += '<div class="alerta alerta-roja" role="note"><strong>Hotspot: cobertura ' + c.cobertura_pct + ' %</strong>' +
        '<p><span class="mono">' + esc(c.nombre_clase) + '</span> está bajo el 20 %. No se interviene sin pruebas de caracterización.</p></div>';
    }
    var r2 = R.reglaC2(t.clase_componente, S.tickets(), now);
    if (r2.aplica && t.tipo_mantenimiento !== 'Preventivo') {
      var cand = R.preventivoCandidato(t, S.tickets());
      s += '<div class="alerta alerta-ambar" role="note"><strong>Regla C.2 activa (2.ª y 7.ª Ley)</strong><p>Motivo: ' + esc(r2.motivos.join('; ')) + '. Se exige un sub-ticket preventivo y 20 % del sprint para prevención.</p>';
      if (t.preventivo_vinculado) s += '<p class="listo">Preventivo vinculado: <a href="#/ticket/' + esc(t.preventivo_vinculado) + '">' + esc(t.preventivo_vinculado) + '</a></p>';
      else s += '<button class="btn btn-sm" type="button" data-accion="vincularPreventivo">' + (cand ? 'Vincular ' + esc(cand.id_ticket) + ' (preventivo abierto)' : 'Crear sub-ticket preventivo') + '</button>';
      s += '</div>';
    }
    if (c) {
      var bf = R.busFactor(t.clase_componente, S.tickets(), now);
      if (bf < 2) {
        s += '<div class="alerta alerta-roja" role="note"><strong>Bus factor ' + bf + '</strong><p>Solo ' + (bf === 1 ? 'una persona ha' : 'nadie ha') + ' cerrado tickets en este componente en 90 días. Regla C.3: QG4 exige desarrollador secundario.</p>' +
          (t.dev_secundario ? '<p class="listo">Secundario: ' + esc(t.dev_secundario) + '</p>' : '') + '</div>';
      }
    }
    var dup = R.duplicadoDe(t, S.tickets());
    if (dup && R.abierto(t)) s += '<div class="alerta alerta-ambar" role="note"><strong>Posible duplicado</strong><p>Coincide con <a href="#/ticket/' + esc(dup.id_ticket) + '">' + esc(dup.id_ticket) + '</a>: ' + esc(dup.titulo) + '</p></div>';
    if (!s) s = '<p class="muted">Sin alertas de gobernanza para este ticket.</p>';
    return '<section class="panel"><h2>Gobernanza</h2>' + s + '</section>';
  }

  function panelSla(t, now) {
    var info = R.sla(t, now);
    var s = '<section class="panel"><div class="panel-head"><h2>SLA</h2>' + ui.chipPrioridad(t.prioridad_sla) + '</div>';
    if (!info) return s + '<p class="muted">El reloj arranca cuando el triaje asigna la prioridad. Hasta entonces corre el tiempo de primera respuesta.</p></section>';
    s += '<p class="muted">' + esc(info.politica.horario) + (info.pausado ? ' · <strong>en pausa (Bloqueado)</strong>' : '') + '</p><ul class="sla">';
    info.etapas.forEach(function (e) {
      var cls = e.cumplida ? (e.vencida ? 'rojo' : 'ok') : e.vencida ? 'rojo' : e.alerta ? 'ambar' : 'verde';
      var est = e.cumplida ? (e.vencida ? 'Cumplida fuera de plazo' : 'Cumplida') : e.vencida ? 'Vencida' : e.alerta ? 'Al 80 %: aviso al Líder' : 'En plazo';
      s += '<li class="sla-' + cls + '"><div class="sla-fila"><span>' + esc(e.nombre) + '</span><span>' + ui.horas(e.horas) + ' de ' + ui.horas(e.limite) + '</span></div>' +
        '<div class="barra" role="img" aria-label="' + Math.round(e.pct * 100) + ' % del plazo"><span style="width:' + Math.min(100, e.pct * 100).toFixed(1) + '%"></span></div>' +
        '<span class="sla-est">' + est + '</span></li>';
    });
    return s + '</ul></section>';
  }

  function filaGit(label, valor, ok, mono) {
    return '<div class="git-fila"><dt>' + label + '</dt><dd>' + (valor ? '<span class="' + (mono ? 'mono' : '') + '">' + esc(valor) + '</span>' : '<span class="muted">Pendiente</span>') +
      (valor && ok === false ? ' <span class="chip chip-error">No cumple la convención</span>' : '') + '</dd></div>';
  }

  function panelGit(t) {
    var s = '<section class="panel"><div class="panel-head"><h2>Trazabilidad Git</h2><span class="muted">Taller 3</span></div><dl class="git">';
    s += filaGit('Rama', t.rama_git, t.rama_git ? R.ramaValida(t) : null, true);
    s += filaGit('Commit', t.id_commit, null, true);
    s += filaGit('Pull request', t.url_pull_request, null, true);
    s += filaGit('Versión', t.tag_version, null, true);
    s += filaGit('Plan de rollback', t.plan_rollback, null, false);
    s += '</dl><p class="muted pista">Convención: <span class="mono">tipo/' + esc(t.id_ticket) + '-descripcion</span>, commits <span class="mono">feat(modulo): … Refs: ' + esc(t.id_ticket) + '</span>, versiones SemVer.</p>';
    if (t.EvidenciaPruebas.length) {
      s += '<h3>Evidencias de pruebas</h3><ul class="evidencias">';
      t.EvidenciaPruebas.forEach(function (e) {
        s += '<li class="' + (e.resultado === 'Aprobada' ? 'ok' : 'falla') + '"><span>' + esc(e.tipo_prueba) + '</span><span>' + esc(e.resultado) + '</span><span class="muted">' + ui.fecha(e.fecha_ejecucion) + '</span></li>';
      });
      s += '</ul>';
    }
    return s + '</section>';
  }

  function dl(pares) {
    return '<dl class="ficha">' + pares.map(function (p) { return '<div><dt>' + p[0] + '</dt><dd>' + (p[1] === '' || p[1] === null || p[1] === undefined ? '<span class="muted">—</span>' : esc(p[1])) + '</dd></div>'; }).join('') + '</dl>';
  }

  function panelFicha(t) {
    var c = d.COMPONENTES[t.clase_componente] || {};
    var m = d.MODULOS[t.modulo_afectado] || {};
    var s = '<section class="panel"><div class="panel-head"><h2>Ficha del ticket</h2><span class="muted">Modelo de datos del Taller 2</span></div>';
    s += '<p class="desc">' + esc(t.descripcion) + '</p><div class="ficha-grid">';
    s += '<div><h3>1. Identificación y origen</h3>' + dl([['Solicitante', t.solicitante], ['Canal', t.canal], ['Versión', t.version_sistema], ['Creado', ui.fecha(t.fecha_creacion)], ['Evidencia', t.evidencia_adjunta]]) + '</div>';
    s += '<div><h3>2. Clasificación ISO 14764</h3>' + dl([['Tipo', t.tipo_mantenimiento], ['Subcausa raíz', t.subcausa_raiz], ['Severidad', t.severidad], ['Prioridad SLA', t.prioridad_sla]]) + '</div>';
    s += '<div><h3>3. Trazabilidad arquitectónica</h3>' + dl([['Módulo', m.nombre ? m.nombre + ' (' + t.modulo_afectado + ')' : ''], ['Componente', c.nombre_clase], ['LOC', c.loc ? c.loc.toLocaleString('es-CO') : ''], ['Complejidad ciclomática', c.complejidad_ciclomatica], ['Cobertura', c.nombre_clase ? c.cobertura_pct + ' %' : '']]) + '</div>';
    s += '<div><h3>4. Control de configuración</h3>' + dl([['Sprint', t.sprint], ['Desarrollador principal', t.dev_principal], ['Desarrollador secundario', t.dev_secundario], ['Reaperturas', String(t.num_reaperturas)], ['Preventivo vinculado', t.preventivo_vinculado]]) + '</div>';
    s += '<div><h3>5. Esfuerzo y cierre</h3>' + dl([['Esfuerzo estimado', t.esfuerzo_estimado_h ? t.esfuerzo_estimado_h + ' h' : ''], ['Esfuerzo real', t.esfuerzo_real_h ? t.esfuerzo_real_h + ' h' : ''], ['Lecciones', t.lecciones]]) + '</div>';
    s += '</div><details class="json"><summary>Ver JSON del ticket</summary><pre class="mono">' + esc(JSON.stringify(t, null, 2)) + '</pre></details></section>';
    return s;
  }

  function panelHistorial(t) {
    var s = '<section class="panel"><h2>Historial de estados</h2>';
    if (!t.HistorialEstados.length) return s + '<p class="muted">Aún sin cambios de estado. El primero lo hace la Mesa de Ayuda al cumplir QG1.</p></section>';
    s += '<ol class="historial">';
    t.HistorialEstados.slice().reverse().forEach(function (h) {
      var mismo = h.estado_anterior === h.estado_nuevo;
      s += '<li><span class="h-fecha">' + ui.fecha(h.fecha_cambio) + '</span><span class="h-cambio">' + (mismo ? esc(h.estado_nuevo) : esc(h.estado_anterior) + ' a <strong>' + esc(h.estado_nuevo) + '</strong>') + '</span>' +
        '<span class="h-resp">' + esc(h.responsable) + (h.observacion ? ' · ' + esc(h.observacion) : '') + '</span></li>';
    });
    return s + '</ol></section>';
  }

  function html(segs) {
    var t = S.ticket(segs[1]);
    var now = S.now();
    var s = '<nav class="migas" aria-label="Ruta"><a href="#/bandeja">Bandeja</a> <span aria-hidden="true">/</span> <span>' + esc(t.id_ticket) + '</span></nav>';
    s += '<header class="page-head ticket-head"><div><h1><span class="h1-id">' + esc(t.id_ticket) + '</span> ' + esc(t.titulo) + '</h1>' +
      '<p class="chips">' + ui.chipEstado(t) + ui.chipTipo(t.tipo_mantenimiento) + ui.chipPrioridad(t.prioridad_sla) + ui.chipNivel(t) +
      (t.historico ? '<span class="tag-hist">Histórico simulado</span>' : '') + '</p></div></header>';
    s += '<div class="riel-wrap panel">' + ui.riel(t) + '</div>';
    s += '<div class="detalle-grid"><div class="col-principal">' + panelGate(t, now) + panelExcepciones(t) + panelRiesgo(t) + panelFicha(t) + panelHistorial(t) + '</div>';
    s += '<aside class="col-lateral" aria-label="Contexto del ticket">' + panelAlertas(t, now) + panelSla(t, now) + panelGit(t) + '</aside></div>';
    return s;
  }

  function mount(root, segs) {
    var id = segs[1];
    var t = S.ticket(id);

    // Animación del riel: parte de la posición anterior y se desliza a la nueva.
    var rielEl = root.querySelector('.riel');
    var nueva = ui.posRiel(t);
    if (posPrevia[id] !== undefined && posPrevia[id] !== nueva && rielEl) {
      rielEl.style.setProperty('--pos', posPrevia[id]);
      requestAnimationFrame(function () { requestAnimationFrame(function () { rielEl.style.setProperty('--pos', nueva); }); });
    }
    posPrevia[id] = nueva;

    function rerender(focoSel) {
      window.SIA.render();
      if (focoSel) { var el = document.querySelector(focoSel); if (el) el.focus(); }
    }

    root.addEventListener('submit', function (e) {
      var f = e.target;
      if (f.matches('form.fix')) {
        e.preventDefault();
        var v = f.elements.valor.value.trim();
        S.setCampo(id, f.getAttribute('data-campo'), v);
        rerender('[data-accion="avanzar"]:not([disabled])');
      } else if (f.matches('form.exc')) {
        e.preventDefault();
        var estado = S.excepcion(id, f.getAttribute('data-exc'), f.elements.texto.value.trim());
        ui.toast('Ticket ahora en ' + estado + '.');
        rerender();
      }
    });

    root.addEventListener('change', function (e) {
      var el = e.target;
      if (el.matches('select[data-auto]')) {
        S.setCampo(id, el.closest('form').getAttribute('data-campo'), el.value);
        rerender();
      } else if (el.matches('input[type="radio"][name^="r-"]')) {
        var r = JSON.parse(JSON.stringify(t.riesgo || {}));
        r[el.name.slice(2)] = parseInt(el.value, 10);
        r.confirmado = false;
        S.setRiesgo(id, r);
        rerender('input[name="' + el.name + '"]:checked');
      }
    });

    root.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      var acc = b.getAttribute('data-accion');
      if (b.hasAttribute('data-check')) {
        S.setCampo(id, b.getAttribute('data-check'), true);
        rerender();
      } else if (b.hasAttribute('data-exc-directa')) {
        var est = S.excepcion(id, b.getAttribute('data-exc-directa'), '');
        ui.toast('Ticket ahora en ' + est + '.');
        rerender();
      } else if (acc === 'avanzar') {
        var res = S.avanzar(id);
        if (res.ok) ui.toast('Avanzado a ' + res.estado + '. QG' + res.gate + ' registrado en el historial.', 'ok');
        else ui.toast(res.error, 'error');
        rerender();
      } else if (acc === 'irRiesgo') {
        var p = document.getElementById('riesgo');
        p.scrollIntoView({ behavior: 'smooth', block: 'start' });
        p.focus({ preventScroll: true });
      } else if (acc === 'confirmarRiesgo') {
        var r = JSON.parse(JSON.stringify(t.riesgo));
        r.confirmado = true;
        S.setRiesgo(id, r);
        ui.toast('Riesgo confirmado: ' + R.nivel(t) + ' (' + R.puntaje(r) + '/16).', 'ok');
        rerender();
      } else if (acc === 'evCaracterizacion') { S.agregarEvidencia(id, 'Caracterización'); ui.toast('Golden master registrado como evidencia.', 'ok'); rerender(); }
      else if (acc === 'evUnitaria') { S.agregarEvidencia(id, 'Unitaria'); ui.toast('Pipeline en verde registrado.', 'ok'); rerender(); }
      else if (acc === 'evRegresion') { S.agregarEvidencia(id, 'Regresión'); ui.toast('Regresión aprobada registrada.', 'ok'); rerender(); }
      else if (acc === 'vincularPreventivo') {
        var pid = S.vincularPreventivo(id);
        ui.toast('Preventivo ' + pid + ' vinculado por la regla C.2.', 'ok');
        rerender();
      }
    });
  }

  window.SIA.views.detalle = { html: html, mount: mount };
})();
