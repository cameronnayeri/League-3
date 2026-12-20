'use strict';
/*
  npm run fx

  Effects are made once, in blue. This makes the red copy of each one, for the other team: every blue colour in
  public/fx/<name>.efkefc turns coral and the result is saved as public/fx/<name>_red.efkefc.
  Run it after you save in the editor. Never edit a _red file by hand, the next run replaces it.

  It needs Effekseer 1.80 on this computer. It looks in Tools in your home folder, or where EFFEKSEER points (the full path of Effekseer.exe).
*/
const fs = require('fs'), os = require('os'), path = require('path'), zlib = require('zlib');
const { execFileSync } = require('child_process');

const FOLDER = path.join(__dirname, '..', 'public', 'fx');
const CORAL = 8; // the hue blue turns into, 0 to 360

function findEditor() {
  if (process.env.EFFEKSEER) return process.env.EFFEKSEER;
  const tools = path.join(os.homedir(), 'Tools');
  for (const a of fs.existsSync(tools) ? fs.readdirSync(tools).filter(n => /^Effekseer/.test(n)) : []) {
    const inner = path.join(tools, a, 'editor');
    for (const b of fs.existsSync(inner) ? fs.readdirSync(inner) : []) {
      const exe = path.join(inner, b, 'Tool', 'Effekseer.exe');
      if (fs.existsSync(exe)) return exe;
    }
  }
  return null;
}

/* The editor's part of an .efkefc file: a list of names, a list of values, then the tree that points into both */
function read(file) {
  const bytes = fs.readFileSync(file);
  let at = 8, packed = null;
  while (at + 8 <= bytes.length) {
    const size = bytes.readUInt32LE(at + 4);
    if (bytes.toString('latin1', at, at + 4) === 'EDIT') packed = bytes.subarray(at + 8, at + 8 + size);
    at += 8 + size;
  }
  if (!packed) throw new Error(`${file} has nothing for the editor in it`);

  const data = zlib.inflateSync(packed);
  let o = 0;
  const short = () => { o += 2; return data.readInt16LE(o - 2); };
  const flag = () => { o += 4; return data[o - 4] !== 0; };
  const table = () => {
    const list = new Map();
    for (let n = short(); n > 0; n--) {
      const length = short(), text = data.toString('utf8', o, o + length);
      o += length;
      list.set(short(), text);
    }
    return list;
  };
  const names = table(), values = table();
  const tree = () => {
    const list = [];
    for (let n = short(); n > 0; n--) {
      const node = { name: names.get(short()), value: null, children: [] };
      if (flag()) node.value = values.get(short());
      if (flag()) node.children = tree();
      list.push(node);
    }
    return list;
  };
  return tree();
}

const escape = text => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const xml = list => list.map(n => `<${n.name}>${n.value === null ? '' : escape(n.value)}${xml(n.children)}</${n.name}>`).join('');

/* Blue, cyan and violet become shades around coral, as bright as before. White, grey and other colours stay */
function redden([r, g, b]) {
  const max = Math.max(r, g, b), min = Math.min(r, g, b), range = max - min;
  if (!range || max !== b) return [r, g, b];
  const hue = 240 + 60 * (r - g) / range;
  const coral = (CORAL + (hue - 205) * -.3 + 360) % 360; // cyan side turns orange, violet side turns pink
  const part = n => { const k = (n + coral / 60) % 6; return max - range * Math.max(0, Math.min(k, 4 - k, 1)); };
  return [part(5), part(3), part(1)].map(Math.round);
}

/* A part the editor left out of the file is 255, which is what it means there */
function recolour(list) {
  for (const node of list) {
    const part = name => node.children.find(c => c.name === name);
    const isColour = node.children.length && node.children.every(c => /^([RGBA]|ColorSpace)$/.test(c.name));
    if (!isColour) { recolour(node.children); continue; }
    const ranged = node.children.some(c => c.children.length);
    const get = (name, key) => {
      const p = part(name);
      const v = p && (key ? p.children.find(c => c.name === key) : p);
      return v && v.value !== null ? +v.value : 255;
    };
    const keys = ranged ? ['Center', 'Max', 'Min'] : [null];
    const sets = keys.map(key => redden(['R', 'G', 'B'].map(n => get(n, key))));
    ['R', 'G', 'B'].forEach((name, i) => {
      let p = part(name);
      if (!p) node.children.push(p = { name, value: null, children: [] });
      keys.forEach((key, k) => {
        if (!key) { p.value = String(sets[k][i]); return; }
        let v = p.children.find(c => c.name === key);
        if (!v) p.children.push(v = { name: key, value: null, children: [] });
        v.value = String(sets[k][i]);
      });
    });
  }
  return list;
}

const editor = findEditor();
if (!editor) { console.error('Effekseer is not on this computer. See people/Omie/EFFECTS.md'); process.exit(1); }
for (const file of fs.readdirSync(FOLDER).filter(f => /\.efkefc$/.test(f) && !/_red\.efkefc$/.test(f))) {
  const name = file.replace('.efkefc', '');
  const draft = path.join(FOLDER, `${name}_red.efkproj`), out = path.join(FOLDER, `${name}_red.efkefc`);
  fs.writeFileSync(draft, '<?xml version="1.0" encoding="utf-8"?>' + xml(recolour(read(path.join(FOLDER, file)))));
  const before = fs.existsSync(out) ? fs.statSync(out).mtimeMs : 0;
  try { execFileSync(editor, ['-cui', '-in', draft, '-o', out], { stdio: 'ignore' }); } finally { fs.unlinkSync(draft); }
  if (!fs.existsSync(out) || fs.statSync(out).mtimeMs === before) { console.error(`${name}: the editor did not save a red copy`); process.exitCode = 1; } else console.log(`${name}_red`);
}
