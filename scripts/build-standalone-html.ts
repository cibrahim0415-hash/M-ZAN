import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const outDir = path.join(rootDir, 'dist-html');
const outFile = path.join(outDir, 'MIZAN-Oyunu.html');

function runBuild(): void {
  execFileSync('npx', ['vite', 'build'], {
    cwd: rootDir,
    stdio: 'inherit',
  });
}

function optimizeImageToDataUri(filePath: string, maxDim: string, quality: string, tmpDir: string): string {
  const baseName = path.basename(filePath);
  const outPath = path.join(tmpDir, `opt_${baseName}`);
  try {
    execFileSync('convert', [
      filePath,
      '-strip',
      '-resize',
      maxDim,
      '-interlace',
      'Plane',
      '-quality',
      quality,
      outPath,
    ]);
    const buf = fs.readFileSync(outPath);
    return `data:image/jpeg;base64,${buf.toString('base64')}`;
  } catch {
    const raw = fs.readFileSync(filePath);
    return `data:image/jpeg;base64,${raw.toString('base64')}`;
  }
}

function main(): void {
  runBuild();

  const indexPath = path.join(distDir, 'index.html');
  const assetsDir = path.join(distDir, 'assets');
  const assetFiles = fs.readdirSync(assetsDir);
  const jsFile = assetFiles.find((f) => f.endsWith('.js') && f.startsWith('index-'));
  const cssFile = assetFiles.find((f) => f.endsWith('.css') && f.startsWith('index-'));

  if (!jsFile || !cssFile) {
    throw new Error(`Beklenen bundle dosyalari bulunamadi: ${assetFiles.join(', ')}`);
  }

  let html = fs.readFileSync(indexPath, 'utf8');
  let js = fs.readFileSync(path.join(assetsDir, jsFile), 'utf8');
  const css = fs.readFileSync(path.join(assetsDir, cssFile), 'utf8');

  // Collect and compress all actually-referenced /src/assets/images/* files
  const imgRegex = /\/src\/assets\/images\/([a-zA-Z0-9_.-]+\.(?:jpg|jpeg|png|webp))/g;
  const usedImages = new Set<string>();
  let match: RegExpExecArray | null;
  while ((match = imgRegex.exec(js)) !== null) {
    usedImages.add(match[1]);
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mizan-html-opt-'));
  let totalImgBytes = 0;
  const imgMap: Record<string, string> = {};

  try {
    for (const imgName of usedImages) {
      const fullImgPath = path.join(rootDir, 'src', 'assets', 'images', imgName);
      if (!fs.existsSync(fullImgPath)) {
        continue;
      }
      const isHero = imgName.includes('game_hero_city_tycoon');
      const maxDim = isHero ? '1280x1280>' : '560x560>';
      const quality = isHero ? '68' : '58';
      const dataUri = optimizeImageToDataUri(fullImgPath, maxDim, quality, tmpDir);
      totalImgBytes += Math.round((dataUri.length * 3) / 4);
      imgMap[`/src/assets/images/${imgName}`] = dataUri;
      const token = `/src/assets/images/${imgName}`;
      const expr = `(window.__MIZAN_IMGS__[${JSON.stringify(token)}])`;
      js = js.split(`"${token}"`).join(expr);
      js = js.split(`'${token}'`).join(expr);
      js = js.split(`\`${token}\``).join(expr);
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  // Inline icon.svg & apple-touch-icon.png
  const iconSvgPath = path.join(rootDir, 'public', 'icon.svg');
  const appleIconPath = path.join(rootDir, 'public', 'apple-touch-icon.png');
  const iconSvgDataUri = fs.existsSync(iconSvgPath)
    ? `data:image/svg+xml;base64,${fs.readFileSync(iconSvgPath).toString('base64')}`
    : '';
  const appleIconDataUri = fs.existsSync(appleIconPath)
    ? `data:image/png;base64,${fs.readFileSync(appleIconPath).toString('base64')}`
    : '';

  // Remove root-relative links that break on file://
  html = html.replace(/\s*<link rel="manifest"[^>]*>/gi, '');
  html = html.replace(/\s*<link rel="icon" href="\/favicon\.ico"[^>]*>/gi, '');
  if (iconSvgDataUri) {
    html = html.replace(
      /<link rel="icon" type="image\/svg\+xml" href="\/icon\.svg"[^>]*>/i,
      `<link rel="icon" type="image/svg+xml" href="${iconSvgDataUri}" />`
    );
  }
  if (appleIconDataUri) {
    html = html.replace(
      /<link rel="apple-touch-icon"[^>]*>/i,
      `<link rel="apple-touch-icon" sizes="180x180" href="${appleIconDataUri}" />`
    );
  }

  // Inline stylesheet
  const safeCss = css.replace(/<\/style/gi, '<\\/style');
  html = html.replace(
    new RegExp(`<link[^>]*href="/assets/${cssFile.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*>`, 'i'),
    () => `<style>\n${safeCss}\n</style>`
  );

  // Escape closing script tags inside JS bundle and inject standalone offline flag + deduplicated image table
  const safeJs = js.replace(/<\/script/gi, '<\\/script');
  const safeImgMapJson = JSON.stringify(imgMap).replace(/<\/script/gi, '<\\/script');
  const standaloneBootstrap =
    `<script>window.__MIZAN_STANDALONE_HTML__=true;window.__MIZAN_IMGS__=${safeImgMapJson};</script>\n` +
    `<script type="module">\n${safeJs}\n</script>`;

  html = html.replace(
    new RegExp(`<script[^>]*src="/assets/${jsFile.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*></script>`, 'i'),
    () => standaloneBootstrap
  );

  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(outFile, html, 'utf8');

  const finalSizeMB = (fs.statSync(outFile).size / (1024 * 1024)).toFixed(2);
  console.log(
    `Standalone HTML olusturuldu: ${outFile} (${finalSizeMB} MB, ${usedImages.size} gorsel gomulu, ~${(
      totalImgBytes /
      (1024 * 1024)
    ).toFixed(2)} MB gorsel)`
  );
}

main();
