'use strict';
/* Saves finished work to your own branch on GitHub.
     node tools/push.js            commit and push now
     node tools/push.js "goro crater smaller, new blink sound"
                                   the same, with the few words players see above the map (see patch() below)
     node tools/push.js --watch    do it by itself whenever files stop changing for 15 seconds
     node tools/push.js --start    say what everyone has been doing (Claude runs this when it starts)
     node tools/push.js --hook     the same as the first, run when Claude finishes. It sends Claude back if something is wrong */
const { execFileSync, spawnSync } = require('child_process'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const mode = (process.argv[2] || '').startsWith('--') ? process.argv[2] : '';
const said = mode ? '' : process.argv.slice(2).join(', ');
const hook = mode === '--hook';
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1e9, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } }).trim(), tryGit = (...a) => { try { return git(...a); } catch { return null; } };

// everyone's own file
const fileOf = b => `people/${b.replace(/[^\w.-]/g, '-')}/CLAUDE.md`;
const isNote = f => f.startsWith('people/');
class Stop extends Error {}
const stop = s => {
  throw new Stop(s);
};
const SECRET = [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, /\bgh[pousr]_[A-Za-z0-9]{30,}/, /\bgithub_pat_[A-Za-z0-9_]{30,}/, /\bsk-[A-Za-z0-9_-]{24,}/, /\bAKIA[0-9A-Z]{16}\b/, /\bdop_v1_[a-f0-9]{40,}/, /\b[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}:[0-9a-f]{32}\b/ /* fal.ai */, /\bxox[abprs]-[A-Za-z0-9-]{20,}/];
const NAMES = /(^|\/)(\.env(\..*)?|id_(rsa|ed25519|ecdsa)|.*\.(pem|key|p12|pfx))$/i;
const branchNow = () => tryGit('symbolic-ref', '--short', 'HEAD');
const lines = s => (s || '').split('\n').filter(Boolean);

/* the version number above the map. It is public/patch/<branch>.json: this patch and the one before it. A branch without that file has none.
   It is made here at the last moment, one higher than what GitHub has, in a commit of its own on top. When somebody else was first it is taken off, and made again with the next number, so two pushes never get the same one and it never clashes */
const patchFile = b => `public/patch/${b.replace(/[^\w.-]/g, '-')}.json`, inGame = f => !/^(notes|people|tools|test|deploy|\.claude|public\/patch)\/|\.(md|bat)$/.test(f); // the same list as in deploy/moba: what does not restart the game is no patch
const words = s => s.split(',').map(q => q.trim()).filter(Boolean).map(q => { let t = q; while (t.length > 28 && t.includes(' ')) t = t.slice(0, t.lastIndexOf(' ')); t = t.slice(0, 28); return t[0].toUpperCase() + t.slice(1); }).filter((t, i, all) => all.findIndex(o => o.toLowerCase() === t.toLowerCase()) === i).slice(0, 5); // each change once, also when it is both typed here and on a Patch: line

const trailers = base =>
  lines(tryGit('log', '--reverse', '--format=%B', `${base}..HEAD`))
    .filter(l => /^Patch: /.test(l))
    .map(l => l.slice(7))
    .join(', ');

function patch(branch) {
  const f = patchFile(branch);
  const base = `refs/remotes/origin/${branch}`;
  if (!fs.existsSync(path.join(ROOT, f)) || !tryGit('rev-parse', '--verify', '-q', base)) {
    return false;
  }
  if (!lines(git('diff', '--name-only', `${base}...HEAD`)).some(inGame)) return false;
  // HEAD: the very first time
  let old = [];
  for (const at of [base, 'HEAD']) {
    try {
      old = JSON.parse(git('show', `${at}:${f}`));
      break;
    } catch {}
  }
  const what = words(
    [said, trailers(base)].filter(Boolean).join(', ') ||
      lines(git('log', '--no-merges', '--format=%s', `${base}..HEAD`))
        .filter(s => !/^v\d+: /.test(s))
        .map(s =>
          s
            .split(/[,.:;(]/)
            .slice(0, 2)
            .join(' ')
            .trim()
        )
        .join(', ')
  );

  const v = old.length ? old[0].v + 1 : 1;
  fs.writeFileSync(path.join(ROOT, f), JSON.stringify([{ v, what }, ...old.slice(0, 1)]) + '\n');
  git('add', f);
  if (!git('diff', '--cached', '--name-only', '--', f)) return false;

  git('commit', '-q', '-m', `v${v}: ${what.join(', ')}`, '--', f);
  return true;
}

const unpatch = branch => {
  git('reset', '-q', 'HEAD~1');
  git('checkout', '-q', '--', patchFile(branch));
};

/* take back 'git add', but never in the middle of a merge: git would forget that it is one, and with it the other side's
   commits */
const unstage = () => {
  if (!tryGit('rev-parse', '-q', '--verify', 'MERGE_HEAD')) git('reset', '-q');
};

/* a key that was committed and taken out again before the push would still be on GitHub for everyone to find */
function secretsOnTheWay() {
  // --cc: of a merge, what was typed while merging. --text: look inside pictures and packs too
  const log = (...how) => lines(git('log', '--cc', '--no-color', '--format=', ...how, 'HEAD', '--not', '--remotes=origin'));
  if (log('--name-only', '--diff-filter=d').some(f => NAMES.test(f))) return true;
  const added = log('-p', '--text').filter(l => l[0] === '+');
  return SECRET.some(r => added.some(l => r.test(l)));
}

function save(nudge) {
  const branch = branchNow();
  if (!branch) return 'Not on a branch, so nothing was pushed.';
  const clash = lines(tryGit('diff', '--name-only', '--diff-filter=U'));
  if (clash.length) {
    stop(`Nothing was pushed: a merge is not finished. Settle ${clash.slice(0, 5).join(', ')}, then git add them.`);
  }
  git('add', '-A');
  const staged = lines(git('-c', 'core.quotepath=off', 'diff', '--cached', '--name-only', '--diff-filter=d'));
  const changed = lines(git('diff', '--cached', '--name-only'));
  const base = tryGit('rev-parse', '--verify', '-q', `refs/remotes/origin/${branch}`);
  const ahead = base ? lines(git('diff', '--name-only', `${base}...HEAD`)) : [];
  const unsent = !base || git('rev-list', '--count', `${base}..HEAD`) !== '0';
  if (!changed.length && !unsent) return '';
  if (/^(main|master)$/i.test(branch)) {
    unstage();
    stop(`You are on ${branch}. Nobody works on it directly. Move to your own branch first: git switch YOUR-NAME`);
  }
  /* this repo is public, so look before sending. Commits that are not pushed yet count too */
  for (const f of new Set([...staged, ...ahead])) {
    const p = path.join(ROOT, f);
    if (!fs.existsSync(p) || !fs.statSync(p).isFile()) continue;
    const why = NAMES.test(f)
      ? 'looks like a private file'
      : fs.statSync(p).size > 2e7
        ? 'is over 20 MB'
        : SECRET.some(r => r.test(fs.readFileSync(p, 'latin1')))
          ? 'seems to contain a password or key'
          : '';
    if (why) {
      unstage();
      stop(
        `Nothing was pushed: ${f} ${why}, and this repo is public. Take it out of the project or add it to .gitignore.`
      );
    }
  }

  if (secretsOnTheWay()) {
    unstage();
    stop(
      'Nothing was pushed: a commit that is not on GitHub yet contains a password, a key or a private file, and this repo is public. Taking it out in a later commit is not enough. Make that key useless first, then take the commit out.'
    );
  }

  for (const f of staged.filter(f => /\.json$/.test(f))) {
    try {
      JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
    } catch (e) {
      unstage();
      stop(`Nothing was pushed: ${f} has a mistake in it.\n${e.message}`);
    }
  }
  for (const f of staged.filter(f => /\.js$/.test(f))) {
    const r = spawnSync(process.execPath, ['--check', path.join(ROOT, f)], { encoding: 'utf8' });
    if (r.status) {
      unstage();
      stop(`Nothing was pushed: ${f} has a mistake in it.\n${r.stderr.split('\n').slice(0, 5).join('\n')}`);
    }
  }

  const note = fileOf(branch);
  const all = new Set([...changed, ...ahead]);
  if (nudge && [...all].some(f => !isNote(f)) && !all.has(note)) {
    unstage();
    stop(
      `Before finishing, add one line about this change at the top of the log in ${note}, and update "Now" there if it changed. Then it is pushed.`
    );
  }
  if (
    nudge &&
    base &&
    !said &&
    fs.existsSync(path.join(ROOT, patchFile(branch))) &&
    [...all].some(inGame) &&
    !trailers(base)
  ) {
    unstage();
    stop(
      'Before finishing, say in a few words what changed, for the list above the map. Run: node tools/push.js "goro crater smaller, new blink sound"'
    );
  }

  if (changed.length) {
    const top = changed.filter(f => !isNote(f)).map(f => path.basename(f));
    let said = '';
    try {
      said = (fs.readFileSync(path.join(ROOT, note), 'utf8').match(/^- \d{4}-\d\d-\d\d:? *(.+)$/m) || [])[1] || '';
    } catch {}
    const whole = changed.includes(note) ? said.replace(/[*`]/g, '') : '';
    const title = whole.replace(/^(.{50,71})\s.*$/, '$1'); // cut to fit, then the whole note goes underneath
    const files = (top.length ? top : ['notes']).slice(0, 3).join(', ');
    const more = top.length > 3 ? ` and ${top.length - 3} more` : '';
    git('commit', '-q', '-m', title || `Update ${files}${more}`, ...(title !== whole ? ['-m', whole] : []));
  }

  for (let i = 0; i < 4; i++) {
    const made = patch(branch);
    try {
      git('push', '-q', '-u', 'origin', `HEAD:refs/heads/${branch}`);
      return `Pushed to ${branch}: ${git('log', '-1', '--format=%h %s')}`;
    } catch (e) {
      const why = String(e.stderr || e.message).trim();
      if (made) unpatch(branch);
      if (i > 2 || !/rejected|fetch first|non-fast-forward/.test(why)) {
        stop(`Saved on this computer, but GitHub did not take it:\n${why.slice(-500)}`);
      }
      git('fetch', '-q', 'origin', branch);
      try {
        git('merge', '-q', '--no-edit', 'FETCH_HEAD'); // not a rebase: that would take merges of main apart
      } catch {
        tryGit('merge', '--abort');
        stop(
          `Saved on this computer but not pushed: ${branch} on GitHub has changes that clash with these. Run "git pull --no-rebase origin ${branch}" and settle them.`
        );
      }
    }
  }
}

function news() {
  const me = branchNow() || '';
  const out = [];
  tryGit('fetch', '-q', '--prune', 'origin', '+refs/heads/*:refs/remotes/origin/*');
  const all = lines(tryGit('for-each-ref', '--format=%(refname:lstrip=3)', 'refs/remotes/origin')).filter(
    b => b !== 'HEAD'
  );
  out.push(
    `You are on branch ${me || 'none'}.${/^(main|master)$/i.test(me) ? ' Do not work here. Switch to your own branch first.' : ''}`
  );

  const behind = tryGit('rev-list', '--count', 'HEAD..refs/remotes/origin/main');
  if (behind && behind !== '0') {
    out.push(`main has ${behind} commits this branch does not. Bring them in with: git merge origin/main`);
  }
  if (me) {
    const b = tryGit('rev-list', '--count', `HEAD..refs/remotes/origin/${me}`);
    if (b && b !== '0') {
      out.push(`GitHub has ${b} newer commits on ${me}. Get them first with: git pull --no-rebase origin ${me}`);
    }
  }

  if (me && fs.existsSync(path.join(ROOT, fileOf(me)))) {
    out.push(
      `\n===== ${fileOf(me)}, your own CLAUDE.md for this branch. Follow it on top of the shared one =====\n${fs.readFileSync(path.join(ROOT, fileOf(me)), 'utf8').trim()}\n===== end =====`
    );
  }

  for (const b of all) {
    if (b === me) continue;
    const last = tryGit('log', '-1', '--format=%h, %ar: %s', `refs/remotes/origin/${b}`);
    const n = tryGit('show', `refs/remotes/origin/${b}:${fileOf(b)}`);
    out.push(`\n${b}, last change ${last}`);
    if (n) {
      const now = (n.match(/## Now\s+([\s\S]*?)(?=\n## |$)/) || [])[1];
      if (now && now.trim()) out.push(`  Now: ${now.trim().slice(0, 400)}`);
      lines(n)
        .filter(l => /^- \d{4}-/.test(l))
        .slice(0, 4)
        .forEach(l => out.push('  ' + l.slice(0, 200)));
    }
  }

  return out.join('\n');
}

try {
  if (mode === '--start') {
    console.log(news());
  } else if (mode === '--watch') {
    console.log(`Watching. Changes go to ${branchNow()} 15 seconds after you stop. Press Ctrl C to end.`);
    let seen = '',
      since = 0,
      retry = 0,
      told = '';

    const look = () => {
      try {
        const s =
          git('status', '--porcelain') &&
          git('status', '--porcelain') +
            lines(git('-c', 'core.quotepath=off', 'ls-files', '-mo', '--exclude-standard'))
              .map(f => {
                try {
                  return fs.statSync(path.join(ROOT, f)).mtimeMs;
                } catch {
                  return 0;
                }
              })
              .join();
        if (s !== seen) {
          seen = s;
          since = Date.now();
          return;
        }
        // retry: the last push did not get through, and what it saved is still only here
        // since is Infinity when nobody has touched a file after that. While somebody is typing it waits
        const quiet = Date.now() - since > 15000;
        const again = retry && Date.now() > retry && (quiet || since === Infinity);
        if ((s && quiet) || again) {
          since = Infinity;
          retry = Date.now() + 60000;
          const m = save(false);
          if (m) console.log(new Date().toLocaleTimeString(), m);
          retry = 0;
          seen = '';
        }
      } catch (e) {
        if (e.message !== told) console.log((told = e.message));
      }
    };

    setInterval(look, 3000);
    look();
  } else {
    let again = false;
    if (hook) {
      try {
        again = !!JSON.parse(fs.readFileSync(0, 'utf8')).stop_hook_active;
      } catch {}
    }
    try {
      const m = save(hook && !again);
      if (m && !hook) console.log(m);
      if (m && hook) console.log(JSON.stringify({ systemMessage: m }));
    } catch (e) {
      if (!(e instanceof Stop)) throw e;
      console.error(e.message);
      process.exit(hook && again ? 1 : hook ? 2 : 1);
    }
  }
} catch (e) {
  console.error(String(e.stderr || e.message));
  process.exit(1);
}
