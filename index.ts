import { begin } from './src/data/bundle';

/** The website first reads a small file of data. Everything else starts when it is there. */
const open = () => { const { registerRootComponent } = require('expo'), App = require('./App').default; registerRootComponent(App); };
const wait = begin();
if (!wait) open();
else {
  wait.then(open).catch((e) => {
    console.error(e); const p = document.getElementById('wait'), es = document.documentElement.lang !== 'en'; if (!p) return;
    p.textContent = es ? 'No se pudo cargar LastHit. Toca aquí para intentarlo otra vez.' : 'We could not load LastHit. Tap here to try again.'; p.setAttribute('role', 'button'); p.style.cursor = 'pointer'; p.onclick = () => location.reload();
  });
}
