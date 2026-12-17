// Google Analytics (GA4) for the arcade and every game. Loaded by the root index.html and each games/<slug>/index.html.
// Plays are counted with a `game_start` event whose `game` parameter is the game's folder name:
//   - the arcade sends it when someone presses start on a cabinet (source: arcade);
//   - a game page opened on its own, e.g. from a /games/<slug>/ link, sends it on load (source: direct).
// A game running inside the arcade's iframe sends nothing, so a play is never counted twice.
// Tracking only runs on the live site, never on localhost or in previews, and does nothing while GA_ID is empty.
(function () {
  var GA_ID = 'G-XXXXXXXXXX'; // the arcade's GA4 measurement ID
  var noop = function () {};
  window.track = noop;

  var live = /(^|\.)reidsoftware\.com$/.test(location.hostname);
  var framed; try { framed = window.top !== window; } catch (e) { framed = true; }
  if (!live || framed || !/^G-[A-Z0-9]+$/.test(GA_ID) || GA_ID === 'G-XXXXXXXXXX') return;

  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { dataLayer.push(arguments); };
  gtag('js', new Date());
  gtag('config', GA_ID);
  window.track = function (name, params) { gtag('event', name, params || {}); };

  var s = document.createElement('script');
  s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
  document.head.appendChild(s);

  var m = location.pathname.match(/^\/games\/([^/]+)\//);
  if (m) track('game_start', { game: m[1], source: 'direct' });
})();
