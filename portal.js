// Game-portal bridge. A game talks to window.Portal; on the arcade every call does nothing, and in a build made by
// tools/portal/build.js the same calls reach the portal's SDK (CrazyGames today). Load it right after touch-guard.js.
//
//   Portal.on            true inside a portal build. Elements marked data-arcade (links back to the arcade) are hidden.
//   Portal.start()       play began or resumed (run start, next level, unpause)
//   Portal.stop()        play stopped (menu, pause, game over, level complete)
//   Portal.happy()       a rare big moment (a new best, the game finished)
//   Portal.ad(type)      ask for an ad at a natural break: 'midgame' (default) or 'rewarded'. Returns a promise of
//                        true when the ad was shown to the end, false otherwise; it never rejects. While the request
//                        is open the page is covered so nothing can be clicked.
//   Portal.afterAd(fn)   run fn once a midgame ad is over (straight away on the arcade, or when there is no ad).
//                        Calls made while an ad request is already open are dropped, so a double press is safe.
//   Portal.quiet         true while the game must be silent (the portal's mute setting, or an ad is showing)
//   Portal.onQuiet(fn)   fn(quiet) is called whenever that changes; apply it on top of the game's own sound setting
(function () {
  var kind = window.PORTAL || '';
  var listeners = [], playing = false, muteSetting = false, adOpen = false, sdk = null, queue = [], cover = null;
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
    var q = muteSetting || adOpen;
    if (q === P.quiet) return;
    P.quiet = q;
    listeners.forEach(function (fn) { try { fn(q); } catch (e) {} });
  }
  // game calls made before the SDK is ready wait in a queue
  function call(name) {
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
      if (adOpen || cover) return Promise.resolve(false);
      var wasPlaying = playing;
      P.stop();
      block(true);
      return ready.then(function (S) {
        if (!S) return false;
        return new Promise(function (res) {
          var done = false, t = 0;
          var end = function (ok) { if (done) return; done = true; clearTimeout(t); res(ok); };
          // if the SDK never answers, give the game back after a few seconds
          t = setTimeout(function () { if (!adOpen) end(false); }, 8000);
          try {
            S.ad.requestAd(type === 'rewarded' ? 'rewarded' : 'midgame', {
              adStarted: function () { adOpen = true; requiet(); },
              adFinished: function () { end(true); },
              adError: function () { end(false); }
            });
          } catch (e) { end(false); }
        });
      }).then(function (ok) {
        adOpen = false; requiet(); block(false);
        if (wasPlaying) P.start();
        return ok;
      });
    };
  }
})();
