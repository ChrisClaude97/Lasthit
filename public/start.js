/* Runs before the app. While a new version replaces the old one, the page can arrive from one and its program from the other,
   and then the program isn't there. The page asks again by itself, five times at most, and after that says what to do. */
(function () {
  var KEY = 'lh-again', MOST = 5, asked = false, lost = false, en = false;
  var read = function () { try { return Number(sessionStorage.getItem(KEY)) || 0; } catch (e) { return MOST; } };
  var keep = function (n) { try { sessionStorage.setItem(KEY, String(n)); return true; } catch (e) { return false; } };
  /** True when the page will ask again by itself. */
  window.LASTHIT_AGAIN = function () {
    if (asked) return true; var n = read(); if (n >= MOST || !keep(n + 1)) { keep(0); return false; }
    asked = true; setTimeout(function () { location.reload(); }, 2000 + n * 2000); return true;
  };
  window.LASTHIT_HERE = function () { keep(0); };
  /** The app is on screen: the loading page goes. */
  window.LASTHIT_ON = function () { var w = document.getElementById('wait'); if (w && w.parentNode) w.parentNode.removeChild(w); };
  window.addEventListener('error', function (e) {
    var x = e.target; if (!x || x.tagName !== 'SCRIPT' || window.LASTHIT_AGAIN()) return;
    var p = document.getElementById('wait-say'); lost = true; if (!p) return;
    p.textContent = 'No se pudo cargar LastHit. Toca aquí para intentarlo otra vez. / We could not load LastHit. Tap here to try again.';
    p.setAttribute('role', 'button'); p.style.cursor = 'pointer'; p.onclick = function () { location.reload(); };
  }, true);
  /* The menu works while the app is still on its way: what they tap is what opens first, without starting the download again. */
  var nav = document.getElementById('wait-nav'); if (!nav || !nav.querySelectorAll) return;
  /* A link says its language, and that one wins over the one this browser had. */
  var link = /[?&]lang=(es|en)(?=[&#]|$)/.exec(location.search), tail = link ? '?lang=' + link[1] : '';
  if (link) en = link[1] === 'en'; else try { en = JSON.parse(localStorage.getItem('lh.prefs') || '{}').lang === 'en'; } catch (e) { /* In Spanish. */ }
  if (en) document.documentElement.lang = 'en';
  /* Until here the words of this page stay hidden (public/index.html): somebody who reads in English saw them in Spanish for a moment. */
  if (en) [].forEach.call(document.querySelectorAll('#wait [data-en]'), function (x) { x.textContent = x.getAttribute('data-en'); });
  document.documentElement.setAttribute('data-said', '');
  var links = [].slice.call(nav.querySelectorAll('a'));
  var light = function () { links.forEach(function (a) { if (a.getAttribute('href') === location.pathname) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }); };
  light();
  nav.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a'); if (!a || lost || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault(); try { history.replaceState(null, '', a.getAttribute('href') + tail); } catch (x) { return; }
    light(); document.getElementById('wait-say').textContent = (en ? 'Opening ' : 'Abriendo ') + a.textContent + '…';
  });
})();
