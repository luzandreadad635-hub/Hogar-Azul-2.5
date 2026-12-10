/* Hogar Azul · registro de la PWA y botón "Instalar app".
   Se carga con una sola línea en index.html. No toca el resto de la aplicación. */
(function () {
  'use strict';

  /* 1. Service worker (solo funciona con https o localhost, no al abrir el archivo directo) */
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }

  /* 2. Aviso para instalar */
  var KEY = 'ha.installDismissed';
  function dismissed() { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } }
  function remember() { try { localStorage.setItem(KEY, '1'); } catch (e) {} }
  var standalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  if (standalone) return;

  var css = document.createElement('style');
  css.textContent =
    '#ha-install{position:fixed;left:12px;right:12px;bottom:84px;z-index:80;max-width:520px;margin:0 auto;display:flex;flex-wrap:wrap;gap:.6rem;align-items:center;' +
    'padding:.8rem 1rem;border-radius:16px;background:var(--surface,#fff);color:var(--ink,#0B2A3C);border:2px solid var(--accent,#0A6C8E);box-shadow:0 10px 28px rgba(0,0,0,.28);font:700 1rem var(--f-body,system-ui,sans-serif)}' +
    '#ha-install p{margin:0;flex:1 1 200px;font-weight:700}' +
    '#ha-install button{min-height:44px;padding:.3rem 1rem;border-radius:12px;border:2px solid var(--accent,#0A6C8E);font:700 1rem var(--f-body,system-ui,sans-serif);cursor:pointer}' +
    '#ha-install .go{background:var(--accent,#0A6C8E);color:var(--on-accent,#fff)}' +
    '#ha-install .no{background:transparent;color:var(--accent,#0A6C8E)}' +
    '@media (min-width:820px){#ha-install{bottom:20px}}';
  document.head.appendChild(css);

  var box;
  function show(text, withInstall, onInstall) {
    if (box || dismissed()) return;
    box = document.createElement('div');
    box.id = 'ha-install';
    box.setAttribute('role', 'region');
    box.setAttribute('aria-label', 'Instalar Hogar Azul');
    box.innerHTML = '<p></p>' +
      (withInstall ? '<button type="button" class="go">Instalar app</button>' : '') +
      '<button type="button" class="no">Ahora no</button>';
    box.querySelector('p').textContent = text;
    document.body.appendChild(box);
    box.querySelector('.no').addEventListener('click', function () { remember(); box.remove(); box = null; });
    if (withInstall) box.querySelector('.go').addEventListener('click', function () {
      box.remove(); box = null; onInstall();
    });
  }

  /* Android y computadora (Chrome, Edge) */
  var deferred = null;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferred = e;
    show('Instala Hogar Azul en tu pantalla de inicio. Funciona también sin internet.', true, function () {
      deferred.prompt();
      deferred.userChoice.finally(function () { deferred = null; });
    });
  });
  window.addEventListener('appinstalled', function () { remember(); if (box) { box.remove(); box = null; } });

  /* iPhone y iPad (Safari no tiene botón automático) */
  var ua = navigator.userAgent || '';
  var iOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var safari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
  if (iOS && safari) {
    window.addEventListener('load', function () {
      setTimeout(function () {
        show('Para instalar: toca el botón Compartir y elige “Agregar a pantalla de inicio”.', false);
      }, 2500);
    });
  }
})();