/* Vista 5: Gestión de la Configuración (SCM). Responde el bloque 4 de la guía del Taller 4. */
(function () {
  'use strict';
  window.SIA.views = window.SIA.views || {};

  function bloque(titulo, lineas) {
    return '<div class="scm-bloque"><h3>' + titulo + '</h3><ul>' +
      lineas.map(function (l) { return '<li>' + l + '</li>'; }).join('') + '</ul></div>';
  }

  function pregunta(n, titulo, respuesta, enPrototipo) {
    return '<details class="panel scm-preg"><summary><span class="scm-num">' + n + '</span>' + titulo + '</summary>' +
      '<ul class="scm-lista">' + respuesta.map(function (l) { return '<li>' + l + '</li>'; }).join('') + '</ul>' +
      '<p class="scm-proto"><strong>En el prototipo:</strong> ' + enPrototipo + '</p></details>';
  }

  function html() {
    var s = '<header class="page-head"><div><h1>Gestión de la configuración</h1>' +
      '<p class="lead">Cómo se maneja en la industria y cómo lo llevamos al prototipo.</p></div></header>';

    // Pregunta 1: la que se socializa, abierta y con más detalle.
    s += '<section class="panel scm-principal" aria-labelledby="scm-p1">' +
      '<div class="panel-head"><h2 id="scm-p1"><span class="scm-num">1</span>Estrategia de ramas y versionado</h2></div>' +
      '<p class="scm-resp">Modelo elegido: <strong>GitHub Flow adaptado, con feature flags</strong>. Todo parte de <span class="mono">main</span>, cada ticket va en una rama corta que entra con Pull Request, y cada liberación lleva un <strong>tag SemVer</strong>.</p>' +
      '<div class="scm-grid">' +
      bloque('Ramas (GitHub Flow)', [
        '<span class="mono">main</span> siempre estable y lista para publicar.',
        'Una rama corta por ticket (1 a 3 días): <span class="mono">feat/TK-02-pasarela-oauth2</span>.',
        'Entra a <span class="mono">main</span> solo con Pull Request revisado.',
        '<strong>Adaptación:</strong> <span class="mono">release/3.4</span> solo para urgencias en producción.'
      ]) +
      bloque('Feature flags', [
        'El cambio grande entra a <span class="mono">main</span> con el flag <strong>apagado</strong>.',
        'Se enciende poco a poco: TK-02 primero para posgrado.',
        'Si falla, se apaga en segundos, sin volver a desplegar.'
      ]) +
      bloque('SemVer y tags', [
        '<strong>PATCH</strong> corrige: TK-01 → <span class="mono">v3.4.1</span>',
        '<strong>MINOR</strong> agrega sin romper: TK-02 → <span class="mono">v3.5.0</span>',
        '<strong>MAJOR</strong> rompe compatibilidad: Java 17 → <span class="mono">v4.0.0</span>',
        'Al publicar se crea el tag en <span class="mono">main</span> y el .war sale de ese tag.'
      ]) +
      '</div>' +
      '<p class="scm-proto"><strong>¿Por qué no GitFlow?</strong> Sus ramas largas (develop, release) juntan muchos cambios a la vez, y eso es riesgoso en un sistema con menos del 8 % de pruebas. GitHub Flow es más simple y los flags reemplazan las ramas largas.</p>' +
      '<p class="scm-proto"><strong>En el prototipo:</strong> el detalle del ticket valida el nombre de la rama, exige el Pull Request (QG5), pide el plan de rollback (QG3; en TK-03 es apagar su feature flag) y no deja cerrar (QG7) sin la versión SemVer. ' +
      '<a href="#/ticket/TK-02">Verlo en TK-02 →</a></p></section>';

    s += '<p class="nota-datos">Las demás preguntas se abren con un clic.</p>';

    s += pregunta(2, 'Compuertas de calidad (Quality Gates)', [
      'Revisión de pares: al menos 1 aprobación del Pull Request.',
      'Pruebas unitarias y linter en verde en el pipeline.',
      'SAST y escaneo de librerías sin fallas críticas.',
      'La cobertura de pruebas no puede bajar.'
    ], 'QG5 exige PR y pipeline en verde; QG6 exige prueba de regresión y revisión técnica.');

    s += pregunta(3, 'Trazabilidad ticket–código', [
      'El número del ticket va en la rama: <span class="mono">feat/TK-02-…</span>',
      'Y en cada commit: <span class="mono">feat(pagos): … Refs: TK-02</span>',
      'Y en el título del PR. Jira o GitLab los enlazan solos.'
    ], 'el ticket guarda su rama, commit, PR y versión en "Trazabilidad Git".');

    s += pregunta(4, 'Despliegues y rollback', [
      '<strong>Feature flag:</strong> se apaga la función en segundos, sin desplegar.',
      '<strong>Revert del commit</strong> y nuevo despliegue.',
      '<strong>Blue-green:</strong> se regresa el tráfico al servidor anterior.',
      '<strong>Hotfix</strong> desde <span class="mono">release/3.4</span> para urgencias.'
    ], 'el plan de rollback es obligatorio en QG3 y el estado "Rollback" reabre el ticket.');

    s += '<section class="panel scm-cierre"><h2>Pregunta de cierre</h2>' +
      '<p class="muted">¿Qué práctica incorporamos en el Detalle / Quality Gates?</p>' +
      '<p class="scm-resp"><strong>GitHub Flow adaptado con feature flags y SemVer</strong>: un ticket no se cierra sin rama válida, Pull Request y versión publicada.</p></section>';
    return s;
  }

  window.SIA.views.scm = { html: html };
})();
