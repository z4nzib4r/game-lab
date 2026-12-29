// Game-portal bridge. A game talks to window.Portal; on the arcade every call does nothing, and in a build made by
// tools/portal/build.js the same calls reach the portal's SDK (CrazyGames or Y8). Load it right after touch-guard.js.
//
//   Portal.on            true inside a portal build. Elements marked data-arcade (links back to the arcade) are hidden.
//   Portal.start()       play began or resumed (run start, next level, unpause)
//   Portal.stop()        play stopped (menu, pause, game over, level complete)
//   Portal.happy()       a rare big moment (a new best, the game finished)
//   Portal.ad(type)      ask for an ad at a natural break: 'midgame' (default) or 'rewarded'. Returns a promise of
//                        true when the ad was shown to the end, false otherwise; it never rejects. While the request
//                        is open the page is covered so nothing can be clicked. Y8 builds have no rewarded ads yet:
//                        there 'rewarded' always gives false.
//   Portal.afterAd(fn)   run fn once a midgame ad is over (straight away on the arcade, or when there is no ad).
//                        Calls made while an ad request is already open are dropped, so a double press is safe.
//   Portal.quiet         true while the game must be silent (the portal's mute setting, an ad is showing, or on Y8 the player has
//                        left the game: another tab, or a click outside it)
//   Portal.onQuiet(fn)   fn(quiet) is called whenever that changes; apply it on top of the game's own sound setting
(function () {
  var kind = window.PORTAL || '';
  var listeners = [], playing = false, muteSetting = false, away = false, adOpen = false, sdk = null, queue = [], cover = null;
  var P = window.Portal = {
    on: !!kind, kind: kind, quiet: false,
    start: function () { if (!playing) { playing = true; call('gameplayStart'); } },
    stop: function () { if (playing) { playing = false; call('gameplayStop'); } },
    happy: function () { call('happytime'); },
    ad: function () { return Promise.resolve(false); },
    afterAd: function (fn) { if (!P.on) { fn(); return; } if (adOpen || cover) return; P.ad().then(function () { fn(); }); },
    onQuiet: function (fn) { listeners.push(fn); if (P.quiet) fn(true); }
  };
  if (!kind) return;

  var st = document.createElement('style');
  st.textContent = '[data-arcade]{display:none!important}body{-webkit-user-select:none;user-select:none}';
  document.head.appendChild(st);

  function requiet() {
    var q = muteSetting || adOpen || away;
    if (q === P.quiet) return;
    P.quiet = q;
    listeners.forEach(function (fn) { try { fn(q); } catch (e) {} });
  }
  // game calls made before the SDK is ready wait in a queue
  function call(name) {
    if (kind !== 'crazygames') return; // Y8 has no such calls
    if (!sdk) { queue.push(name); return; }
    try { sdk.game[name](); } catch (e) {}
  }
  function block(on) {
    if (on && !cover) {
      cover = document.createElement('div');
      cover.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:rgba(0,0,0,.35);touch-action:none';
      document.body.appendChild(cover);
    } else if (!on && cover) { cover.remove(); cover = null; }
  }

  if (kind === 'crazygames') {
    // the SDK needs the page's body, so it is started once the document has been parsed
    var parsed = new Promise(function (res) {
      if (document.readyState !== 'loading') res(); else document.addEventListener('DOMContentLoaded', res);
    });
    var ready = parsed.then(function () { return CrazyGames.SDK.init(); }).then(function () {
      var S = CrazyGames.SDK;
      // 'disabled' means the build is running somewhere other than CrazyGames; every SDK module throws there
      if (S.environment !== 'crazygames' && S.environment !== 'local') return null;
      sdk = S;
      try {
        muteSetting = !!S.game.settings.muteAudio;
        S.game.addSettingsChangeListener(function (s) { muteSetting = !!s.muteAudio; requiet(); });
      } catch (e) {}
      requiet();
      queue.splice(0).forEach(call);
      return S;
    }).catch(function (e) { console.warn('Portal: SDK did not start', e); return null; });

    P.ad = function (type) {
      return adBreak(ready, 8000, function (S, started, end) {
        S.ad.requestAd(type === 'rewarded' ? 'rewarded' : 'midgame', {
          adStarted: started,
          adFinished: function () { end(true); },
          adError: function () { end(false); }
        });
      });
    };
  }

  if (kind === 'y8') {
    // The build fills in window.PORTAL_IDS from tools/portal/y8-ids.json. Without a game ID there are no ads.
    var ids = window.PORTAL_IDS || {};
    var begin = function () {
      if (sdk || !ids.appId) return;
      try {
        var y = window.y8.sdk();
        // nothing in the games needs an account, so nobody is asked to sign in
        y.init({ appId: ids.appId, autoLogin: false }, ids.gameId ? { gameId: ids.gameId } : undefined);
        sdk = y;
      } catch (e) { console.warn('Portal: SDK did not start', e); }
    };
    addEventListener('y8sdk.ready', begin, { once: true });
    // the SDK script is async and may have announced itself already
    if (window.y8 && window.y8.emitReadyEvent) window.y8.emitReadyEvent();

    // Y8 wants the game paused and silent whenever the player leaves it. The games pause themselves; this is the sound.
    var look = function (gone) { away = gone || document.hidden; requiet(); };
    addEventListener('blur', function () { look(true); });
    ['focus', 'pointerdown', 'keydown'].forEach(function (ev) { addEventListener(ev, function () { if (away) look(false); }, true); });
    document.addEventListener('visibilitychange', function () { look(document.hidden || !document.hasFocus()); });

    P.ad = function (type) {
      if (type === 'rewarded' || !sdk || !ids.gameId) return Promise.resolve(false);
      // With an ad blocker the SDK may call nothing back at all, hence the short wait.
      return adBreak(Promise.resolve(sdk), 3000, function (S, started, end) {
        var r = S.showAd({
          type: 'next', name: 'next-run',
          beforeAd: started,
          afterAd: function () { end(true); },
          adBreakDone: function (info) { end(!!info && info.breakStatus === 'viewed'); }
        });
        if (r && r.catch) r.catch(function () { end(false); });
      }).then(function (ok) {
        // the ad's frame may have taken the keyboard
        try { window.focus(); } catch (e) {}
        look(!document.hasFocus());
        return ok;
      });
    };
  }

  // One ad break: cover the page, ask, and give the game back when the ad is over or `wait` ms pass with no answer.
  // request(sdk, started, end) makes the portal's own call; end(ok) may be called more than once.
  function adBreak(ready, wait, request) {
    if (adOpen || cover) return Promise.resolve(false);
    var wasPlaying = playing;
    P.stop();
    block(true);
    return ready.then(function (S) {
      if (!S) return false;
      return new Promise(function (res) {
        var done = false, t = 0;
        var end = function (ok) {
          if (done) { if (adOpen) { adOpen = false; requiet(); } return; }
          done = true; clearTimeout(t); res(ok);
        };
        t = setTimeout(function () { if (!adOpen) end(false); }, wait);
        try {
          request(S, function () {
            adOpen = true; requiet();
            // an ad that turns up after the wait finds a run under way: a blur makes the game pause itself
            if (done) window.dispatchEvent(new Event('blur'));
          }, end);
        } catch (e) { end(false); }
      });
    }).then(function (ok) {
      adOpen = false; requiet(); block(false);
      if (wasPlaying) P.start();
      return ok;
    });
  }
})();
