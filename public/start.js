/* Runs before the app. While a new version replaces the old one, the page can arrive from one and its program from the other,
   and then the program isn't there. The page asks again by itself, five times at most, and after that says what to do. */
(function () {
  var KEY = 'lh-again', MOST = 5, asked = false;
  var read = function () { try { return Number(sessionStorage.getItem(KEY)) || 0; } catch (e) { return MOST; } };
  var keep = function (n) { try { sessionStorage.setItem(KEY, String(n)); return true; } catch (e) { return false; } };
  /** True when the page will ask again by itself. */
  window.LASTHIT_AGAIN = function () {
    if (asked) return true; var n = read(); if (n >= MOST || !keep(n + 1)) { keep(0); return false; }
    asked = true; setTimeout(function () { location.reload(); }, 2000 + n * 2000); return true;
  };
  window.LASTHIT_HERE = function () { keep(0); };
  window.addEventListener('error', function (e) {
    var x = e.target; if (!x || x.tagName !== 'SCRIPT' || window.LASTHIT_AGAIN()) return;
    var p = document.getElementById('wait'); if (!p) return;
    p.textContent = 'No se pudo cargar LastHit. Toca aquí para intentarlo otra vez. / We could not load LastHit. Tap here to try again.';
    p.setAttribute('role', 'button'); p.style.cursor = 'pointer'; p.onclick = function () { location.reload(); };
  }, true);
})();
