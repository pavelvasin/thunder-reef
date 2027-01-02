// Only index.html and web/ are needed to play. No runtime dependencies or server.
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { transform } from 'esbuild';
import sharp from 'sharp';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const { maps } = createRequire(import.meta.url)('../src/game.js');
const digest = bytes => createHash('sha256').update(bytes).digest('hex').slice(0, 12);
const read = path => readFile(path, 'utf8');
async function publish(path, bytes) {
  await writeFile('web/' + path, bytes);
  return 'web/' + path + '?v=' + digest(bytes);
}

await mkdir('web/thumb', { recursive: true });
const media = {};
async function encode(name, width) {
  const image = sharp('assets/' + name + '.png');
  // At the maximum device scale the largest fire ship is under 320 px.
  const target = width || (name === 'fireship' ? 512 : null);
  if (target) image.resize({ width: target, withoutEnlargement: true });
  const file = (width ? 'thumb/' : '') + name;
  const bytes = await image.webp({
    quality: width ? 85 : 92, alphaQuality: 100, smartSubsample: true, effort: 5
  }).toBuffer();
  media[file] = await publish(file + '.webp', bytes);
}
for (const { art } of maps) {
  await encode(art);
  await encode(art, 720);
}
for (const name of ['title', 'units', 'fireship']) await encode(name);
await encode('fireship', 320);
const icon = await publish('icon.png', await sharp('assets/icon.png').resize(64).png().toBuffer());

// Preserve classic script ordering, browser globals and the public save schema.
// The same sources also support CommonJS in the Node tests.
const sources = ['text', 'audio', 'combat', 'game', 'render', 'analytics', 'interface', 'main'];
const join = async (files, separator) => (await Promise.all(files.map(read))).join(separator);
const options = { minify: true, charset: 'utf8', target: 'safari16', legalComments: 'none' };
const js = await transform(await join(sources.map(name => 'src/' + name + '.js'), '\n;\n'), {
  ...options, define: { REEF_MEDIA: JSON.stringify(media) }
});
const css = await transform(await join(['style.css', 'src/language.css'], '\n'), {
  ...options, loader: 'css'
});
const urls = {
  icon, title: media.title,
  css: await publish('reef.min.css', css.code),
  js: await publish('reef.min.js', js.code)
};
const html = (await read('src/index.template.html')).replace(/{{(\w+)}}/g, (_, key) => {
  if (!Object.hasOwn(urls, key)) throw new Error('Unknown resource ' + key);
  return urls[key];
});
await writeFile('index.html', html.trim().replace(/\n\s*/g, '') + '\n');
console.log('Built index.html and web/ with ' + Object.keys(media).length + ' images');
