// Runs in <head>, before the page is first painted (a file, not inline: the CSP allows no inline scripts).
//
// A visitor whose browser already holds this version of the site (three/loadProgress.js records the
// build id from <meta name="dypu-build"> once every 3D scene has been built) gets no loading screen: a
// refresh just refreshes, and each scene shows a still of its first frame until it has drawn. When the
// site has changed since (a new build id), the loading screen shows while the changed files arrive. A refresh of the home page also keeps the visitor's place: the
// page stays unpainted for the moment until src/main.jsx has scrolled back there, so the top of the page
// never flashes first. Keep the keys in step with src/app/returnVisit.js.
(function () {
  var html = document.documentElement;
  try {
    var build = document.querySelector('meta[name="dypu-build"]');
    if (location.pathname !== '/' || !build || localStorage.getItem('dypu:3d-prepared') !== build.content) return;
    html.classList.add('returning');
    var nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    var place = Number(sessionStorage.getItem('dypu:place:/')) || 0;
    if (nav && nav.type === 'reload' && !location.hash && place > 0) html.classList.add('restoring');
  } catch {
    // storage blocked: the loading screen and the top of the page, as on a first visit
  }
})();
