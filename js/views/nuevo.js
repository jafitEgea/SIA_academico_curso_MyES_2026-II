/* Vista 3: registro de ticket. Dimensiones 1 a 3 de la ficha del Taller 2, escala de riesgo y vista previa de QG1. */
(function () {
  'use strict';
  window.SIA.views = window.SIA.views || {};
  var d = window.SIA.data, R = window.SIA.rules, S = window.SIA.store, ui = window.SIA.ui;
  var esc = ui.esc;

  var EJEMPLO = {
    titulo: 'Pagos de matrícula con la pasarela fallan tras aviso de OAuth 2.0',
    descripcion: 'Tesorería reporta que la pasarela rechaza pagos de prueba con TLS 1.1. El proveedor confirma que exigirá OAuth 2.0 con firma SHA-256 desde el 15 de enero.',
    solicitante: 'Tesorería', canal: 'Correo', version_sistema: 'v3.4', evidencia_adjunta: 'log-pasarela-rechazos.txt',
    descripcion_reproducible: true, clase_componente: 'COMP-017', tipo_mantenimiento: 'Adaptativo',
    subcausa_raiz: 'Cambio externo (API)', severidad: 'Alta', prioridad_sla: 'P1', impacto: 4
  };

  function campo(label, control, ayuda) {
    return '<label class="campo"><span>' + label + '</span>' + control + (ayuda ? '<small>' + ayuda + '</small>' : '') + '</label>';
  }

  function html() {
    var comps = Object.keys(d.COMPONENTES);
    var s = '<header class="page-head"><div><h1>Registrar ticket</h1><p class="lead">El ticket entra en Recepción. Para pasar a Triaje debe cumplir QG1.</p></div>' +
      '<button type="button" class="btn btn-quiet" id="cargar-ejemplo">Cargar ejemplo</button></header>';
    s += '<form id="form-nuevo" class="nuevo-grid" novalidate><div class="col-principal">';

    s += '<fieldset class="panel bloque"><legend><span class="paso">1</span> Identificación y origen</legend>';
    s += campo('Resumen', '<input name="titulo" required maxlength="120" placeholder="Qué falla o qué se pide, en una línea">');
    s += campo('Descripción', '<textarea name="descripcion" rows="4" required placeholder="Pasos para reproducir, datos de prueba y resultado esperado"></textarea>', 'Mínimo 30 caracteres para que sea reproducible.');
    s += '<div class="fila">' + campo('Solicitante', '<input name="solicitante" required placeholder="Dependencia o persona">') +
      campo('Canal', '<select name="canal">' + ui.opciones(d.CANALES, '') + '</select>') +
      campo('Versión afectada', '<input name="version_sistema" value="v3.4" required>') + '</div>';
    s += '<div class="fila">' + campo('Evidencia', '<input name="evidencia_adjunta" placeholder="captura.png, log, informe">') +
      '<label class="check"><input type="checkbox" name="descripcion_reproducible"> Se reproduce con la descripción</label></div>';
    s += '</fieldset>';

    s += '<fieldset class="panel bloque"><legend><span class="paso">2</span> Componente afectado</legend>';
    s += campo('Clase o componente', '<select name="clase_componente" required>' + ui.opciones(comps, '', comps.map(function (k) { return d.COMPONENTES[k].nombre_clase + ' · ' + d.MODULOS[d.COMPONENTES[k].id_modulo].nombre; })) + '</select>');
    s += '<div id="comp-info" class="comp-info" aria-live="polite"></div></fieldset>';

    s += '<fieldset class="panel bloque"><legend><span class="paso">3</span> Clasificación ISO/IEC/IEEE 14764</legend><div class="fila">';
    s += campo('Tipo de mantenimiento', '<select name="tipo_mantenimiento">' + ui.opciones(d.TIPOS, '') + '</select>');
    s += campo('Subcausa raíz', '<input name="subcausa_raiz" placeholder="Ej.: cambio externo (API)">');
    s += '</div><div class="fila">' + campo('Severidad', '<select name="severidad">' + ui.opciones(['Baja', 'Media', 'Alta', 'Crítica'], '') + '</select>');
    s += campo('Prioridad SLA', '<select name="prioridad_sla">' + ui.opciones(d.PRIORIDADES, '') + '</select>', '');
    s += '</div><p id="sla-info" class="muted"></p></fieldset>';

    s += '<fieldset class="panel bloque"><legend><span class="paso">4</span> Nivel de riesgo</legend><p class="muted">Escala del anexo del Taller 1. Tres dimensiones se sugieren desde el componente; el impacto lo decide usted.</p><div class="escala">';
    R.DIMENSIONES.forEach(function (dim) {
      s += '<fieldset class="dim"><legend>' + esc(dim.nombre) + '</legend><div class="dim-opciones">';
      dim.niveles.forEach(function (txt, i) {
        s += '<label class="dim-op"><input type="radio" name="r-' + dim.clave + '" value="' + (i + 1) + '"><span class="dim-pts">' + (i + 1) + '</span><span class="dim-txt">' + esc(txt) + '<span class="sugerido" hidden>Sugerido por el componente</span></span></label>';
      });
      s += '</div></fieldset>';
    });
    s += '</div></fieldset></div>';

    s += '<aside class="col-lateral nuevo-resumen" aria-label="Resumen del registro"><section class="panel pegado">';
    s += '<h2>Riesgo</h2><div id="riesgo-total" aria-live="polite"></div>';
    s += '<h2>QG1 · Recepción a Triaje</h2><ul id="qg1" class="checklist compacta" aria-live="polite"></ul>';
    s += '<button type="submit" class="btn btn-primario btn-bloque">Registrar ticket</button>';
    s += '<p class="muted pista">Se puede registrar con QG1 incompleto: el ticket queda en Recepción hasta completarlo.</p></section></aside>';
    s += '</form>';
    return s;
  }

  function leer(form) {
    var f = form.elements;
    function rad(n) { var el = form.querySelector('input[name="r-' + n + '"]:checked'); return el ? parseInt(el.value, 10) : null; }
    return {
      titulo: f.titulo.value.trim(), descripcion: f.descripcion.value.trim(), solicitante: f.solicitante.value.trim(), canal: f.canal.value,
      version_sistema: f.version_sistema.value.trim(), evidencia_adjunta: f.evidencia_adjunta.value.trim(), descripcion_reproducible: f.descripcion_reproducible.checked,
      clase_componente: f.clase_componente.value, tipo_mantenimiento: f.tipo_mantenimiento.value, subcausa_raiz: f.subcausa_raiz.value.trim(),
      severidad: f.severidad.value, prioridad_sla: f.prioridad_sla.value,
      riesgo: { acoplamiento: rad('acoplamiento'), pruebas: rad('pruebas'), impacto: rad('impacto'), conocimiento: rad('conocimiento'), confirmado: false }
    };
  }

  function marcarRadio(form, dim, v) {
    form.querySelectorAll('input[name="r-' + dim + '"]').forEach(function (r) { r.checked = parseInt(r.value, 10) === v; });
  }

  function mount(root) {
    var form = root.querySelector('#form-nuevo');

    function aplicarSugerencia() {
      var sug = R.sugerirRiesgo(form.elements.clase_componente.value);
      ['acoplamiento', 'pruebas', 'conocimiento'].forEach(function (k) {
        if (sug[k]) marcarRadio(form, k, sug[k]);
        form.querySelectorAll('input[name="r-' + k + '"]').forEach(function (r) {
          r.closest('.dim-op').querySelector('.sugerido').hidden = parseInt(r.value, 10) !== sug[k];
        });
      });
    }

    function actualizar() {
      var v = leer(form);
      var now = S.now();
      var c = d.COMPONENTES[v.clase_componente];
      var info = root.querySelector('#comp-info');
      if (c) {
        var bf = R.busFactor(v.clase_componente, S.tickets(), now);
        var r2 = R.reglaC2(v.clase_componente, S.tickets(), now);
        info.innerHTML = '<dl class="comp-datos"><div><dt>LOC</dt><dd>' + c.loc.toLocaleString('es-CO') + '</dd></div><div><dt>Complejidad</dt><dd>' + c.complejidad_ciclomatica + '</dd></div>' +
          '<div><dt>Cobertura</dt><dd class="' + (c.cobertura_pct < 20 ? 'txt-rojo' : '') + '">' + c.cobertura_pct + ' %</dd></div><div><dt>Conocen el código</dt><dd>' + c.conocedores + '</dd></div>' +
          '<div><dt>Bus factor (90 días)</dt><dd class="' + (bf < 2 ? 'txt-rojo' : '') + '">' + bf + '</dd></div></dl>' +
          (r2.aplica ? '<p class="alerta alerta-ambar">Regla C.2 activa: ' + esc(r2.motivos.join('; ')) + '. El ticket exigirá un sub-ticket preventivo.</p>' : '');
      } else info.innerHTML = '<p class="muted">Elija el componente para ver su deuda técnica.</p>';

      var pol = d.SLA[v.prioridad_sla];
      root.querySelector('#sla-info').textContent = pol ? 'SLA ' + v.prioridad_sla + ': respuesta ' + ui.horas(pol.respuesta) + ', diagnóstico ' + ui.horas(pol.diagnostico) + ', resolución ' + ui.horas(pol.resolucion) + '. ' + pol.descripcion : '';

      form.querySelectorAll('.dim-op').forEach(function (l) { l.classList.toggle('sel', l.querySelector('input').checked); });
      var p = R.puntaje(v.riesgo), rg = R.rango(p);
      root.querySelector('#riesgo-total').innerHTML = '<p class="total"><span class="total-num">' + (p || '–') + '</span><span class="total-de">/16</span> ' +
        (rg ? '<span class="chip nivel-' + ui.slug(rg.nivel) + '">' + rg.nivel + '</span></p><p class="salvaguarda"><strong>Salvaguarda exigida:</strong> ' + esc(rg.salvaguarda) + '</p>' : '<span class="muted">Faltan dimensiones</span></p>');

      var tmp = d.baseTicket(v);
      tmp.id_ticket = '(nuevo)';
      var conds = R.condiciones(tmp, 1, S.tickets(), now);
      root.querySelector('#qg1').innerHTML = conds.map(function (cn) {
        return '<li class="' + (cn.ok ? 'ok' : 'falta') + '"><span class="marca" aria-hidden="true">' + (cn.ok ? '✓' : '✗') + '</span><span class="cond"><span class="cond-txt">' + esc(cn.texto) + '</span>' +
          (cn.fix && cn.fix.tipo === 'link' ? '<a class="btn btn-sm btn-quiet" href="' + esc(cn.fix.href) + '">' + esc(cn.fix.label) + '</a>' : '') + '</span></li>';
      }).join('');
    }

    form.addEventListener('input', actualizar);
    form.addEventListener('change', function (e) {
      if (e.target.name === 'clase_componente') aplicarSugerencia();
      actualizar();
    });

    root.querySelector('#cargar-ejemplo').addEventListener('click', function () {
      var f = form.elements;
      ['titulo', 'descripcion', 'solicitante', 'canal', 'version_sistema', 'evidencia_adjunta', 'clase_componente', 'tipo_mantenimiento', 'subcausa_raiz', 'severidad', 'prioridad_sla'].forEach(function (k) { f[k].value = EJEMPLO[k]; });
      f.descripcion_reproducible.checked = true;
      aplicarSugerencia();
      marcarRadio(form, 'impacto', EJEMPLO.impacto);
      actualizar();
      ui.toast('Ejemplo cargado. Revise QG1 a la derecha.');
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = leer(form);
      var faltan = [];
      if (!v.titulo) faltan.push('resumen');
      if (!v.clase_componente) faltan.push('componente');
      if (faltan.length) {
        ui.toast('Para registrar falta: ' + faltan.join(' y ') + '.', 'error');
        var primero = !v.titulo ? form.elements.titulo : form.elements.clase_componente;
        primero.focus();
        return;
      }
      var t = S.crear(v);
      ui.toast(t.id_ticket + ' registrado en Recepción.', 'ok');
      location.hash = '#/ticket/' + t.id_ticket;
    });

    actualizar();
  }

  window.SIA.views.nuevo = { html: html, mount: mount };
})();
