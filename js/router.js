/* Rutas por hash: #/tablero, #/bandeja?filtros, #/nuevo, #/ticket/TK-02. */
(function () {
  'use strict';
  var V = window.SIA.views, S = window.SIA.store, ui = window.SIA.ui;
  var app = document.getElementById('app');
  var rutaAnterior = '';

  function parse() {
    var h = location.hash.replace(/^#/, '') || '/tablero';
    var partes = h.split('?');
    var segs = partes[0].split('/').filter(Boolean);
    var q = {};
    (partes[1] || '').split('&').forEach(function (kv) {
      if (!kv) return;
      var p = kv.split('=');
      q[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || '');
    });
    return { segs: segs, q: q, ruta: partes[0] };
  }

  function render() {
    var r = parse();
    var nombre = r.segs[0] || 'tablero';
    var vista;
    if (nombre === 'tablero') vista = V.tablero;
    else if (nombre === 'bandeja') vista = V.bandeja;
    else if (nombre === 'nuevo') vista = V.nuevo;
    else if (nombre === 'scm') vista = V.scm;
    else if (nombre === 'ticket' && r.segs[1] && S.ticket(r.segs[1])) vista = V.detalle;
    else vista = V.noEncontrado;

    var scrollY = window.scrollY;
    // Contenedor nuevo en cada render: los listeners de la vista anterior se van con él.
    try {
      app.innerHTML = '<div class="vista">' + vista.html(r.segs, r.q) + '</div>';
      if (vista.mount) vista.mount(app.firstChild, r.segs, r.q);
    } catch (e) {
      // Si los datos guardados en el navegador están dañados, se ofrece reiniciar en vez de dejar la pantalla en blanco.
      console.error(e);
      app.innerHTML = '<div class="vista"><header class="page-head"><h1>No se pudo mostrar esta vista</h1></header>' +
        '<section class="panel vacio"><p>Los datos guardados en este navegador no son válidos.</p>' +
        '<p><button type="button" class="btn btn-primario" id="reparar-demo">Reiniciar demo</button></p></section></div>';
      document.getElementById('reparar-demo').addEventListener('click', function () { S.reiniciar(); render(); });
    }

    document.querySelectorAll('[data-nav]').forEach(function (a) {
      var activo = a.getAttribute('data-nav') === nombre || (nombre === 'ticket' && a.getAttribute('data-nav') === 'bandeja');
      if (activo) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    var titulo = app.querySelector('h1');
    document.title = (titulo ? titulo.textContent + ' · ' : '') + 'SIA-Académico · Mesa de mantenimiento';

    // Un cambio de ruta lleva arriba y enfoca el contenido; un re-render en la misma ruta conserva la posición.
    if (r.ruta !== rutaAnterior) { window.scrollTo(0, 0); app.focus({ preventScroll: true }); }
    else window.scrollTo(0, scrollY);
    rutaAnterior = r.ruta;
  }

  V.noEncontrado = {
    html: function () {
      return '<header class="page-head"><h1>No encontramos esa página</h1></header>' +
        '<section class="panel vacio"><p>El enlace no corresponde a ninguna vista ni a un ticket existente.</p>' +
        '<p><a class="btn" href="#/bandeja">Ir a la bandeja</a> <a class="btn btn-quiet" href="#/tablero">Ir al tablero</a></p></section>';
    }
  };

  window.SIA.render = render;
  window.addEventListener('hashchange', render);
  S.suscribir(function () { /* las vistas re-renderizan explícitamente */ });

  document.getElementById('reset-demo').addEventListener('click', function () {
    S.reiniciar();
    ui.toast('Demo reiniciada: datos semilla restaurados.');
    if (location.hash === '#/tablero') render(); else location.hash = '#/tablero';
  });

  if (!location.hash) history.replaceState(null, '', '#/tablero');
  render();
})();
