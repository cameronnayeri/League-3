"""Champion sounds. Trims, levels and packs Cameron's ElevenLabs takes into public/assets/<champ>.sfx.
Run: python3 sfx.py (Smokey), python3 sfx.py clobber, python3 sfx.py nue, python3 sfx.py ike, python3 sfx.py ui for gold, dying and coming back,
or python3 sfx.py game for match sounds (towers, monsters, shop, level up, summoner spells).
Sounds already in a pack that have no take in the folder stay as they are, so one new take can be added on its own.

The takes go in people/Cameron/art/<champ>/sfx/ and stay off GitHub: ElevenLabs lets them be used inside a
game, not handed out as loose sound files. Name them after the sound, with a number for more than one take
(ignite1.wav, ignite2.wav). The game picks one at random. Run: python3 sfx.py

The pack is: 4 bytes (length of the list), the list as JSON { rate, at: { name: [start, length] } }, then
16 bit sound, one channel."""
import glob, json, os, struct, sys, wave
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); SR = 48000
db = lambda v: 10 ** (v / 20)

def load(f):
    w = wave.open(f); assert w.getsampwidth() == 2 and w.getframerate() == SR, f + ' is not 48000 Hz, 16 bit'
    return (np.frombuffer(w.readframes(w.getnframes()), '<i2').reshape(-1, w.getnchannels()) / 32768.).mean(1)

def body(x, ms=60):  # how loud the loudest moment is
    n = int(SR * ms / 1000); return np.sqrt(np.convolve(x * x, np.ones(n) / n, 'same').max())

def press(x, want):  # push the loud part up until it is `want` under the highest spike, so every take hits as hard
    lo, hi = .01, 30.
    for _ in range(40):
        g = (lo + hi) / 2; y = np.tanh(x * g) / np.tanh(g)
        lo, hi = (g, hi) if body(y / abs(y).max()) < want else (lo, g)
    y = np.tanh(x * lo); y /= abs(y).max(); return y * min(1, want / body(y))

def shelf(x, f, d, low):  # turn everything under (low) or over f up or down by d decibels, softly
    S = np.fft.rfft(x); q = np.maximum(np.fft.rfftfreq(len(x), 1 / SR), 1) / f; k = 1 / (1 + (q ** 2 if low else q ** -2.)); return np.fft.irfft(S * (1 + (db(d) - 1) * k), len(x))

def shot(x, want, cut=None):
    if want is None: return x  # a finished mix: nothing is cut or pushed
    x = x / abs(x).max(); e = np.convolve(abs(x), np.ones(48) / 48, 'same'); on = np.argmax(e > db(-30)); off = len(e) - np.argmax(e[::-1] > db(-58))
    x = x[max(0, on - 96):off].copy()
    if cut: x = x[:int(SR * cut)]
    x = press(x, want); n = min(len(x) // 4, int(SR * .03))
    x[:48] *= np.linspace(0, 1, 48); x[-n:] *= np.linspace(1, 0, n); return x

def loop(x, s=.35):  # the end melts into the start, so it never clicks
    n = int(SR * s); k = np.linspace(0, np.pi / 2, n); y = x[:-n].copy(); y[:n] = x[:n] * np.sin(k) + x[-n:] * np.cos(k); return press(y / abs(y).max(), db(-13))

CHAMP = sys.argv[1] if len(sys.argv) > 1 else 'smokey'
LEVEL = {  # how hard each sound hits, in dB under the highest spike
    'smokey': lambda n: -13 if n.startswith('ash') else -10,
    'clobber': lambda n: None if n[0] == 'c' else -15 if n.startswith(('whiff', 'swish', 'windup')) else -9 if n.startswith(('slam', 'upper')) else -9.5 if n.startswith('hook') else -10.5 if n.startswith('flurry') else -10,
    'snorkel': lambda n: None if n[0] == 's' else -12 if n == 'pr3c' else -9 if n.startswith('pr') else -11 if n.startswith('pe') else -13 if n.startswith(('paa', 'pw', 'pmope')) else -10,
    'nue': lambda n: None if n[0] == 'g' else -7 if n.startswith('thunder') else -9 if n.startswith(('bite', 'sting', 'roar')) else -12 if n.startswith('skid') else -13 if n.startswith(('coil', 'charge')) else -14 if n.startswith('attack') else -11 if n.startswith('rise') else -10,
    'ike': lambda n: -7 if n.startswith('boom') else -9 if n.startswith(('pop', 'stab')) else -14 if n.startswith('atk') else -13 if n.startswith(('mark', 'qon')) else -12 if n.startswith(('charm', 'comb')) else -11 if n.startswith('bail') else -10,
    # Clobber's that start with a c, Snorkel's that start with an s and Goro's that start with a g are finished mixes from their sound boards
    'drunk': lambda n: None,  # all finished mixes from her sound board
    'crow': lambda n: None,  # all finished mixes from her sound board
    'boulderfill': lambda n: None,  # Boulder's stand in sounds, picked at random from Cameron's board until Clug picks
    'roamer': lambda n: -12 if n in ('rqup', 'rgone') else -10,  # finished mixes from the sound board: quieter only, never pushed
    'ui': lambda n: -18 if n == 'lock' else -15 if n in ('toss', 'coin') else -7 if n == 'dead' else -10,
    'game': lambda n: None if n.startswith('vent') else -13 if n.startswith(('no', 'tick', 'miss', 'warn')) else -8 if n.startswith(('fall', 'roar', 'win', 'die')) else -10}[CHAMP]
CUT = {'clobber': {'flurry': .16}}.get(CHAMP, {})  # longest a sound may be, in seconds: R jabs come every 65 ms
TONE = {  # dying was all bass that small speakers cannot play, and the coins were all hiss
    'dead': (140, -14, True), 'coin': (7000, -7, False), 'toss': (7000, -8, False), 'loot1': (7000, -7, False), 'loot2': (7000, -7, False)}
GONE = {'nue': 'rush attack1 attack2 attack3 coil bite1 bite2 bite3 bite4 skid roar1 roar2 roar3 sting'.split(), 'snorkel': 'paa1 paa2 pahit pq pw pmope pehit pr1 pr2 pr3c pr3 pr3hit ppump1 ppump2 ppump3'.split(), 'clobber': 'glove1 glove2 glove3 glove4 glove5 glove6 glove7 hook1 hook2 upper1 upper2 whiff1 whiff2 swish1 swish2 swish3 dodge1 dodge2 slam1 slam2 leap1 leap2 warp1 windup'.split()}.get(CHAMP, [])  # not used any more, so they leave the pack
at, out, p = {}, [], 0
PACK = os.path.join(HERE, f'../../../public/assets/{CHAMP}.sfx'); old = {}
if os.path.exists(PACK):  # what the pack already holds, so sounds without a take here are kept
    b = open(PACK, 'rb').read(); n = struct.unpack('<I', b[:4])[0]; h = json.loads(b[4:4 + n]); x = np.frombuffer(b[4 + n:], '<i2') / 32000.
    old = {k: x[i:i + l] for k, (i, l) in h['at'].items()}
takes = {os.path.basename(f)[:-4] for f in glob.glob(os.path.join(HERE, f'../art/{CHAMP}/sfx/*.wav'))}
for n, x in old.items():
    if n in GONE: continue
    if n not in takes: at[n] = [p, len(x)]; p += len(x); out.append(x); print(f'{n:11} {len(x) / SR:5.2f} s   kept')
for f in sorted(glob.glob(os.path.join(HERE, f'../art/{CHAMP}/sfx/*.wav'))):
    n = os.path.basename(f)[:-4]; x = load(f); x = shelf(x, *TONE[n]) if CHAMP == 'ui' and n in TONE else x; x = loop(x) if 'loop' in n else shot(x, None if LEVEL(n) is None else db(LEVEL(n)), next((v for k, v in CUT.items() if n.startswith(k)), None)); at[n] = [p, len(x)]; p += len(x); out.append(x)
    print(f'{n:11} {len(x) / SR:5.2f} s   body {20 * np.log10(body(x)):5.1f} dB')
head = json.dumps(dict(rate=SR, at=at)).encode(); head += b' ' * (-len(head) % 4)
with open(PACK, 'wb') as f: f.write(struct.pack('<I', len(head)) + head + (np.concatenate(out) * 32000).astype('<i2').tobytes())
print(f'{os.path.getsize(f.name) // 1024} KB')
