// Assemble the editable page into a self-contained browser game.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Script } from 'node:vm';
import { createHash } from 'node:crypto';

const root = dirname(fileURLToPath(import.meta.url));
const source = (name) => resolve(root, 'src', name);
const read = (name) => readFileSync(source(name), 'utf8').replace(/\r\n?/g, '\n');
const compact = (text) => text.replace(/^[ \t]+/gm, '');
const image = (name) => 'data:image/webp;base64,' + readFileSync(source(name)).toString('base64');
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');

export function bundle() {
  const index = compact(read('index.html'));
  const links = [...index.matchAll(/<script src="(js\/[\w.-]+\.js)"><\/script>/g)];
  if (!links.length) throw new Error('No game scripts in src/index.html');
  // Preserve load order and line endings so the same inputs always produce the same bytes.
  const joined = links.map(([, file]) => {
    const js = compact(read(file));
    return js.endsWith('\n') ? js : js + '\n';
  }).join('');
  const code = joined.replace(/"(art\/[\w.-]+\.webp)"/g, (_, name) => JSON.stringify(image(name)));
  const body = '(()=>{\n' + code + '})();';
  new Script(body, { filename: 'Lassolotl.html' });
  const scriptTags = links.map(([line]) => line).join('\n');
  if (!index.includes(scriptTags)) throw new Error('Keep script tags on consecutive lines.');
  const result = index
    .replace(/href="(art\/[\w.-]+\.webp)"/g, (_, name) => 'href="' + image(name) + '"')
    .replace(/<link rel="stylesheet" href="(styles\/[\w.-]+\.css)">/g, (_, file) =>
      '<style>' + compact(read(file)).replace(/\n$/, '') + '</style>')
    .replace(scriptTags, () => '<script>\n' + body + '\n</script>');
  if (/<script[^>]+src=|<link rel="stylesheet"|(?:src|href)="https?:/i.test(result)) {
    throw new Error('The offline build still has an external dependency.');
  }
  return Buffer.from(result, 'utf8');
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const bytes = bundle();
  const dest = resolve(root, 'dist', 'Lassolotl.html');
  if (process.argv.includes('--check')) {
    const expected = readFileSync(resolve(root, 'release.sha256'), 'utf8').split(/\s+/)[0];
    if (hash(bytes) !== expected || !readFileSync(dest).equals(bytes)) {
      throw new Error('The source, packaged game, and original release do not all match.');
    }
    console.log('Verified the original game byte for byte.');
  } else {
    mkdirSync(dirname(dest), {recursive: true});
    writeFileSync(dest, bytes);
    console.log('Built dist/Lassolotl.html (' + bytes.length + ' bytes)');
  }
  console.log('SHA-256 ' + hash(bytes));
}

