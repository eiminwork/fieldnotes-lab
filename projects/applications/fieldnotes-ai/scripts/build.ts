import { build } from 'esbuild';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
const result = await build({ entryPoints: ['src/extension.ts'], outfile: 'dist/extension.cjs', bundle: true, platform: 'node', target: 'node22', format: 'cjs', external: ['vscode'], sourcemap: false, legalComments: 'eof', metafile: true });
const packages = new Set<string>();
for (const file of Object.keys(result.metafile.inputs)) {
  if (!file.startsWith('node_modules/')) continue;
  const parts = file.slice('node_modules/'.length).split('/');
  packages.add(parts[0].startsWith('@') ? parts.slice(0,2).join('/') : parts[0]);
}
let notices = 'Fieldnotes AI bundled runtime dependency notices\n\nOfficial Sign in with ChatGPT SDK: see vendor/siwc/LICENSE and vendor/siwc/THIRD_PARTY_NOTICES.md.\n';
for (const name of [...packages].sort()) {
  const directory=path.join('node_modules',name), metadata=JSON.parse(await readFile(path.join(directory,'package.json'),'utf8'));
  const files=(await readdir(directory)).filter(f=>/^(?:licen[cs]e|notice)(?:\.|$)/i.test(f));
  if (!files.length) throw Error(`Missing distribution license for bundled package ${name}`);
  notices+=`\n\n===== ${name}@${metadata.version} (${metadata.license}) =====\n`;
  for(const file of files) notices+=`\n${file}\n${await readFile(path.join(directory,file),'utf8')}\n`;
}
await writeFile('dist/THIRD_PARTY_NOTICES.txt',notices);
