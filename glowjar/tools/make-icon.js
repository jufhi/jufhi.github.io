/* Renders glowjar/icon.png (512) and the feature graphic from art.js using Playwright.
   Run from the repo root with a local server on :8765: node glowjar/tools/make-icon.js <outdir> */
const { chromium } = require('playwright');
(async () => {
  const out = process.argv[2] || 'glowjar';
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.goto('http://localhost:8765/glowjar/play/art.js');
  await p.setContent('<canvas id=c></canvas>');
  await p.addScriptTag({ url: 'http://localhost:8765/glowjar/play/art.js' });
  const png = async (S, fg) => {
    const data = await p.evaluate(([S, fg]) => {
      const c = document.getElementById('c'); c.width = S; c.height = S;
      const x = c.getContext('2d');
      x.clearRect(0, 0, S, S);
      if (fg) {
        // adaptive icon foreground: art inside the central 66% safe zone, transparent edges
        const tmp = document.createElement('canvas'); tmp.width = tmp.height = S;
        GlowArt.drawIcon(tmp.getContext('2d'), S);
        x.drawImage(tmp, 0, 0);
      } else GlowArt.drawIcon(x, S);
      return c.toDataURL('image/png').split(',')[1];
    }, [S, fg]);
    return Buffer.from(data, 'base64');
  };
  require('fs').writeFileSync(out + '/icon.png', await png(512));
  await b.close();
})();
