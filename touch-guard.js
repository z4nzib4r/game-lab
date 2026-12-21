// Touch guard for the arcade and every game. Loaded by the root index.html and each games/<slug>/index.html.
// It keeps touch controls from going dead mid-game, whatever the game's own input code looks like:
//   - the browser's own gestures (pinch and double-tap zoom, the long-press menu and callout) are switched off on
//     play surfaces, because when the browser takes a touch for itself the game loses the finger that was holding it;
//   - a finger that has left the screen without the game being told (no pointerup, no pointercancel) is reported
//     with a pointercancel, so a control that waits for the lift is released instead of staying taken;
//   - everything held is released when the page is hidden.
// A game needs nothing else: mark its play surface with `touch-action:none` and handle pointercancel like pointerup.
// Add ?touchlog to the arcade's address to see what the guard saw (cancels, repairs, focus loss, zoom) in a corner.
(function () {
  if (window.__touchGuard) return; window.__touchGuard = true;
  var doc = document, own = true; // `own` is off while the guard itself is sending a pointercancel

  /* ---------- log (only shown with ?touchlog) ---------- */
  var top_ = window; try { if (window.top.location.href) top_ = window.top; } catch (e) {}
  var logOn = false; try { logOn = /[?&]touchlog\b/.test(top_.location.search); } catch (e) {}
  var where = top_ === window ? 'arcade' : (location.pathname.match(/games\/([^/]+)/) || [0, 'game'])[1];
  function log(msg) {
    if (!logOn) return;
    try {
      var d = top_.document, el = d.getElementById('touchlog');
      if (!el) { el = d.createElement('pre'); el.id = 'touchlog'; el.style.cssText = 'position:fixed;left:4px;top:4px;z-index:99;margin:0;padding:4px 6px;max-width:70vw;font:11px/1.3 monospace;color:#9f9;background:rgba(0,0,0,.7);pointer-events:none;white-space:pre-wrap'; (d.body || d.documentElement).appendChild(el); }
      var t = new Date(), lines = el.textContent ? el.textContent.split('\n') : [];
      lines.push(('0' + t.getMinutes()).slice(-2) + ':' + ('0' + t.getSeconds()).slice(-2) + ' ' + where + ' ' + msg);
      el.textContent = lines.slice(-8).join('\n');
    } catch (e) {}
  }
  var tag = function (el) { return el && el.nodeType === 1 ? el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') : '?'; };

  /* ---------- browser gestures ---------- */
  // Play surfaces never want the long-press callout, text selection or the grey tap flash.
  var css = doc.createElement('style');
  css.textContent = 'canvas{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}';
  (doc.head || doc.documentElement).appendChild(css);
  // Safari's pinch and rotate. The arcade floor does its own pinch from the raw pointers.
  ['gesturestart', 'gesturechange'].forEach(function (ev) { doc.addEventListener(ev, function (e) { e.preventDefault(); }, { passive: false }); });
  // Is this element, or anything around it, a play surface (touch-action:none)?
  function raw(el) {
    for (; el && el.nodeType === 1; el = el.parentElement) if (getComputedStyle(el).touchAction === 'none') return true;
    return false;
  }
  var lastTouch = 0, rawIds = {};
  addEventListener('touchstart', function (e) {
    lastTouch = Date.now();
    for (var i = 0; i < e.changedTouches.length; i++) rawIds[e.changedTouches[i].identifier] = raw(e.target);
  }, { capture: true, passive: true });
  // A finger moving on a play surface is never a scroll or a zoom, in browsers that honour touch-action or not.
  addEventListener('touchmove', function (e) {
    if (!e.cancelable) return;
    for (var i = 0; i < e.changedTouches.length; i++) if (rawIds[e.changedTouches[i].identifier]) { e.preventDefault(); return; }
  }, { capture: true, passive: false });
  // The long-press menu, when it comes from a finger and not from a right click, except on text fields and links.
  addEventListener('contextmenu', function (e) {
    if (Date.now() - lastTouch > 1500 || (e.target.closest && e.target.closest('input,textarea,select,a[href],[contenteditable]'))) return;
    e.preventDefault();
  }, true);

  /* ---------- fingers the game was never told had lifted ---------- */
  var down = new Map(); // touch pointers that are down as far as the page has been told: id -> { el, x, y, p }
  addEventListener('pointerdown', function (e) { if (e.pointerType === 'touch') down.set(e.pointerId, { el: e.target, x: e.clientX, y: e.clientY, p: e.isPrimary }); }, true);
  addEventListener('pointermove', function (e) { var d = down.get(e.pointerId); if (d) { d.x = e.clientX; d.y = e.clientY; } }, true);
  ['pointerup', 'pointercancel'].forEach(function (ev) {
    addEventListener(ev, function (e) {
      if (own && ev === 'pointercancel' && e.pointerType === 'touch') log('cancel ' + tag(e.target));
      down.delete(e.pointerId);
    }, true);
  });
  function release(ids, why) {
    var n = 0;
    ids.forEach(function (id) {
      var d = down.get(id); if (!d) return; down.delete(id); n++;
      var el = d.el && d.el.isConnected ? d.el : doc;
      own = false;
      try { el.dispatchEvent(new PointerEvent('pointercancel', { pointerId: id, pointerType: 'touch', isPrimary: d.p, clientX: d.x, clientY: d.y, bubbles: true, composed: true })); } catch (err) {}
      own = true;
    });
    if (n) log('repaired ' + n + ' stuck finger' + (n > 1 ? 's' : '') + ' (' + why + ')');
  }
  // When the last finger leaves, the touch list is empty. Pointer events come first, so anything still marked
  // down a moment later never got its lift.
  var endT = 0;
  function allUp(e) {
    for (var i = 0; i < e.changedTouches.length; i++) delete rawIds[e.changedTouches[i].identifier];
    if (e.touches.length || !down.size) return;
    var ids = Array.from(down.keys());
    clearTimeout(endT); endT = setTimeout(function () { release(ids, 'no lift'); }, 80);
  }
  addEventListener('touchend', allUp, { capture: true, passive: true });
  addEventListener('touchcancel', allUp, { capture: true, passive: true });
  // Nothing can still be held on a page nobody can see.
  doc.addEventListener('visibilitychange', function () { if (doc.hidden) { log('hidden'); release(Array.from(down.keys()), 'hidden'); } });
  addEventListener('pagehide', function () { release(Array.from(down.keys()), 'pagehide'); });

  /* ---------- things worth knowing about, for ?touchlog ---------- */
  if (logOn) {
    addEventListener('blur', function () { log('lost focus'); });
    doc.addEventListener('webglcontextlost', function (e) { log('webgl context lost ' + tag(e.target)); }, true);
    var vv = window.visualViewport, z = 1;
    if (vv && top_ === window) vv.addEventListener('resize', function () { if (Math.abs(vv.scale - z) > .01) { z = vv.scale; log('page zoom ' + z.toFixed(2)); } });
    log('guard on');
  }
})();
