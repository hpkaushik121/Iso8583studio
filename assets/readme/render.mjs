// Records the README scenes (assets/readme/scenes/*.html) to GIFs.
//
//   node assets/readme/render.mjs            # every scene
//   node assets/readme/render.mjs hero hsm   # only these
//
// Each scene exposes window.seek(t) (see scenes/stage.js). This script steps it one
// frame at a time in headless Chrome, so the GIF is frame-exact and loops cleanly.
// Needs puppeteer (resolved from web/node_modules) and ffmpeg on PATH.
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const require = createRequire(join(here, '../../web/package.json'));
const puppeteer = require('puppeteer');

const FPS = 15;
const SCALE = 1.5; // device pixels per CSS pixel; the README shows the GIFs at 880 CSS px or less
const SCENES = ['hero', 'host', 'hsm', 'tools'];

const wanted = process.argv.slice(2);
const browser = await puppeteer.launch({ headless: true });
try {
  // The wordmark at the top of the README, once per GitHub theme, on a transparent background.
  if (!wanted.length || wanted.includes('logo')) {
    for (const theme of ['dark', 'light']) {
      const page = await browser.newPage();
      await page.setViewport({ width: 600, height: 200, deviceScaleFactor: 2 });
      await page.goto(pathToFileURL(join(here, 'scenes', 'logo.html')).href + `?theme=${theme}`);
      await page.evaluate('document.fonts.ready');
      await (await page.$('#logo')).screenshot({ path: join(here, `logo-${theme}.png`), omitBackground: true });
      await page.close();
    }
    console.log('logo-dark.png  logo-light.png');
  }
  for (const name of (wanted.length ? wanted : SCENES).filter((n) => n !== 'logo')) {
    const page = await browser.newPage();
    await page.goto(pathToFileURL(join(here, 'scenes', `${name}.html`)).href + '?capture');
    await page.waitForFunction('window.sceneReady === true');
    const stage = await page.$('#stage');
    const { width, height } = await stage.boundingBox();
    await page.setViewport({ width: Math.ceil(width), height: Math.ceil(height), deviceScaleFactor: SCALE });

    const duration = await page.evaluate('window.scene.duration');
    const frames = Math.round(duration * FPS);
    const dir = mkdtempSync(join(tmpdir(), `readme-${name}-`));
    for (let i = 0; i < frames; i++) {
      await page.evaluate((t) => window.seek(t), i / FPS);
      await stage.screenshot({ path: join(dir, `${String(i).padStart(4, '0')}.png`) });
    }
    await page.close();

    const out = join(here, `${name}.gif`);
    execFileSync('ffmpeg', [
      '-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', join(dir, '%04d.png'),
      '-filter_complex',
      '[0:v]split[a][b];[a]palettegen=max_colors=128:stats_mode=diff[p];[b][p]paletteuse=dither=none:diff_mode=rectangle',
      '-loop', '0', out,
    ]);
    rmSync(dir, { recursive: true });
    console.log(`${name}.gif  ${frames} frames  ${(statSync(out).size / 1024).toFixed(0)} KB`);
  }
} finally {
  await browser.close();
}
