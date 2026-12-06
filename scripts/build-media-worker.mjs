import { readFile, readdir, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const dist = path.join(root, 'dist');
const mime = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'};
const assets = {};
async function collect(directory) {
  for (const item of await readdir(path.join(dist,directory), {withFileTypes:true})) {
    const relative = path.posix.join(directory,item.name);
    if (item.isDirectory()) {
      if (['assets','vendor'].includes(relative)) await collect(relative);
    } else if (mime[path.extname(relative)]) {
      assets['/'+relative] = [mime[path.extname(relative)],(await readFile(path.join(dist,relative))).toString('base64')];
    }
  }
}
await collect('');
const firebase = await readFile(path.join(dist,'firebase.js'),'utf8');
const publicApiKey = firebase.match(/"apiKey":\s*"([^"]+)"/)?.[1];
if (!publicApiKey) throw new Error('Missing Firebase web API key');
const worker = await readFile(path.join(root,'worker/media.mjs'),'utf8');
await mkdir(path.join(dist,'server'), {recursive:true});
await writeFile(path.join(dist,'server/index.js'), 'const siteAssets='+JSON.stringify(assets)+';\nconst firebaseApiKey='+JSON.stringify(publicApiKey)+';\n'+worker);
