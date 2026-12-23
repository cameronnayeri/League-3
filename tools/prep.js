// npm run prep -- <model file> --name <name> [--clips a.fbx b.fbx] [--tris 10000] [--tex 2048] [--height 190]
// Finds Blender and runs tools/blender/prep.py, which saves public/assets/<name>.glb. Set BLENDER to use another copy.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

function blender() {
  if (process.env.BLENDER) return process.env.BLENDER;
  const roots =
    process.platform === 'win32'
      ? ['C:/Program Files/Blender Foundation']
      : process.platform === 'darwin'
        ? ['/Applications']
        : [];
  for (const r of roots) {
    if (fs.existsSync(r)) {
      for (const d of fs.readdirSync(r).sort().reverse()) {
        const p =
          process.platform === 'darwin' ? path.join(r, d, 'Contents/MacOS/Blender') : path.join(r, d, 'blender.exe');
        if (/blender/i.test(d) && fs.existsSync(p)) return p;
      }
    }
  }
  return 'blender';
}

const args = process.argv.slice(2);
if (!args.length) {
  console.log(
    'Usage: npm run prep -- <model file> --name <name> [--clips run.fbx idle.fbx] [--tris 10000] [--tex 2048] [--height 190]'
  );
  process.exit(1);
}
const r = spawnSync(
  blender(),
  ['-b', '--factory-startup', '--python', path.join(__dirname, 'blender', 'prep.py'), '--', ...args],
  { encoding: 'utf8' }
);
if (r.error) {
  console.error('Could not start Blender. Install it, or set BLENDER to its path.');
  process.exit(1);
}
const out = (r.stdout || '') + (r.stderr || '');
const line = out.split('\n').find(l => l.startsWith('PREP '));
if (!line || r.status) {
  console.error(
    out
      .split('\n')
      .filter(l => /Error|Traceback|prep:|line \d/.test(l))
      .join('\n') || out.slice(-2000)
  );
  process.exit(1);
}
const i = JSON.parse(line.slice(5));
console.log(
  `Saved public/assets/${i.file}: ${i.tris} triangles` +
    (i.trisBefore > i.tris ? ` (from ${i.trisBefore})` : '') +
    `, ${i.bones} bones, clips: ${i.clips.join(', ') || 'none'}` +
    (i.tex ? `, picture ${i.tex} px` : '') +
    '. Restart the server to see it in the Workshop.'
);
