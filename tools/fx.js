'use strict';
/*
  npm run fx

  Effects are made once, in blue, as public/fx/<name>.efkefc. This gets them ready for the game. Run it after you save in the editor.
  - Every layer (a node right under Root) becomes a small effect of its own, so each can have its own sliders on the effects page.
  - Every layer is also made in coral, for the other team.
  - All of it goes into one file, public/fx/layers.pack. The game only reads that one. Never edit it by hand.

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

const find = (list, name) => list.find(n => n.name === name);
/* every picture a layer uses, itself and what hangs under it */
function pictures(node) {
  return node.children.flatMap(c => c.name === 'ColorTexture' && c.value ? [c.value.replace(/\\/g, '/')] : pictures(c));
}

const editor = findEditor();
if (!editor) { console.error('Effekseer is not on this computer. See people/Omie/EFFECTS.md'); process.exit(1); }
const draft = path.join(FOLDER, '_layer.efkproj'), out = path.join(FOLDER, '_layer.efkefc');
const save = (tree, what) => {
  fs.rmSync(out, { force: true });
  fs.writeFileSync(draft, '<?xml version="1.0" encoding="utf-8"?>' + xml(tree));
  try { execFileSync(editor, ['-cui', '-in', draft, '-o', out], { stdio: 'ignore' }); } finally { fs.rmSync(draft, { force: true }); }
  if (!fs.existsSync(out)) throw new Error(`${what}: the editor did not save it`);
  const bytes = fs.readFileSync(out);
  fs.rmSync(out);
  return bytes;
};

const at = {}, parts = [];
let start = 0;
const keep = bytes => { // [where it starts, how long]. Each one starts at a multiple of 4
  const padded = Buffer.alloc(Math.ceil(bytes.length / 4) * 4);
  bytes.copy(padded);
  parts.push(padded);
  start += padded.length;
  return [start - padded.length, bytes.length];
};
for (const file of fs.readdirSync(FOLDER).filter(f => /\.efkefc$/.test(f) && !f.startsWith('_'))) {
  const name = file.replace('.efkefc', ''), source = path.join(FOLDER, file);
  const count = find(find(find(read(source), 'EffekseerProject').children, 'Root').children, 'Children').children.length;
  at[name] = [];
  for (let i = 0; i < count; i++) {
    const only = () => {
      const tree = read(source), kids = find(find(find(tree, 'EffekseerProject').children, 'Root').children, 'Children');
      kids.children = [kids.children[i]];
      return tree;
    };
    const tree = only(), node = find(find(find(tree, 'EffekseerProject').children, 'Root').children, 'Children').children[0];
    const called = (find(node.children, 'Name') || {}).value || `Layer ${i + 1}`;
    at[name].push({ name: called, pics: [...new Set(pictures(node))], blue: keep(save(tree, name)), red: keep(save(recolour(only()), name)) });
  }
  console.log(name, at[name].map(l => l.name).join(', '));
}
let head = JSON.stringify(at);
head += ' '.repeat((4 - Buffer.byteLength(head) % 4) % 4);
const size = Buffer.alloc(4);
size.writeUInt32LE(Buffer.byteLength(head));
fs.writeFileSync(path.join(FOLDER, 'layers.pack'), Buffer.concat([size, Buffer.from(head), ...parts]));
console.log(`${Math.round(fs.statSync(path.join(FOLDER, 'layers.pack')).size / 1024)} KB`);
