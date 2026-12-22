"""Renders the icons, splash and store graphic. The planet, plants and Spout are the game's own art (src/ui/Art.tsx),
redrawn here as plain SVG. Needs playwright and Chrome. Run: python3 scripts/make_art.py"""
import base64, math, os, re
from playwright.sync_api import sync_playwright
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
FONT = base64.b64encode(open(f'{ROOT}/node_modules/@expo-google-fonts/righteous/400Regular/Righteous_400Regular.ttf', 'rb').read()).decode()
ART = open(f'{ROOT}/src/ui/Art.tsx').read()
LAND = re.search(r"const LAND = '([^']+)'", ART).group(1)
NIGHT, DUSK, HAZE, INK, SUN, DEW, PETAL, GOOD, DARK = '#150A2E', '#2B1560', '#46238A', '#FFF4DC', '#FFD25E', '#8BE6FF', '#FF9CCB', '#5FE3A1', '#1B0E3B'
R = 78
def ring(n): return [i * 360 / n for i in range(n)]
def grass(n=64, seed=3, tall=8):
    d = ''
    for i in range(n):
        a = (i + ((i * 37 + seed) % 10) / 14) / n * math.tau; h = R + tall * (.6 + ((i * 53 + seed) % 10) / 22); w = .035
        q = lambda b, r: f'{math.cos(b)*r:.1f} {math.sin(b)*r:.1f}'
        d += f'M{q(a-w,R-3)} Q{q(a-w*.2,R+2)} {q(a-w*.9,h)} Q{q(a+w*.4,R+2)} {q(a+w,R-3)} Z '
    return d
LOTUS = ''.join(f'<path d="M0 1 Q-4.6 -6 0 -12 Q4.6 -6 0 1 Z" fill="{{c}}" opacity="{o}" transform="rotate({a})"/>' for a, o in ((-62, .7), (62, .7), (-34, .88), (34, .88), (0, 1)))
DAISY = ''.join(f'<ellipse cy="-5" rx="2.5" ry="4.6" fill="#FFF3DC" transform="rotate({a})"/>' for a in ring(8)) + '<circle r="3.2" fill="#FFC94D"/>'
def plant(kind, c=PETAL):
    head = f'<g transform="translate(0 3)">{LOTUS.replace("{c}", c)}<circle cy="-2" r="2" fill="#FFE68A"/></g>' if kind == 'lotus' else DAISY
    return f'<path d="M0 1 V-16" stroke="{GOOD}" stroke-width="2.4" stroke-linecap="round"/><path d="M0 -1 Q-3 -8 -9 -7 Q-8 -1 0 -1 Z M0 -1 Q3 -8 9 -7 Q8 -1 0 -1 Z" fill="{GOOD}"/><g transform="translate(0 -17)">{head}</g>'
def planet(x, y, s, beds=9, k=1.3, face=True, turn=0, tone=('#3FBF87', '#1F8F6E', GOOD)):
    lush, dark, leaf = tone
    f = f'''<g stroke="{DARK}" stroke-width="4" stroke-linecap="round" fill="none"><path d="M-28 1 Q-20 -10 -12 1 M12 1 Q20 -10 28 1"/></g><path d="M-11 8 Q0 26 11 8 Z" fill="{DARK}"/><path d="M-5 15 Q0 12 5 15 Q0 21 -5 15 Z" fill="{PETAL}"/>
<ellipse cx="-34" cy="11" rx="8" ry="5" fill="{PETAL}" opacity=".7"/><ellipse cx="34" cy="11" rx="8" ry="5" fill="{PETAL}" opacity=".7"/>''' if face else ''
    flowers = ''.join(f'<g transform="rotate({a+turn}) translate(0 {-R+1}) scale({k})">{plant("lotus" if i % 2 else "daisy")}</g>' for i, a in enumerate(ring(beds)))
    return f'''<g transform="translate({x} {y}) scale({s})"><circle r="128" fill="url(#air)"/><path d="{grass()}" fill="{leaf}"/><circle r="{R}" fill="{lush}"/><path d="{LAND}" fill="{dark}" opacity=".75"/><circle r="{R-2}" fill="none" stroke="{leaf}" stroke-width="3"/>{flowers}{f}</g>'''
SPOUT = f'''<path d="M44 28 Q20 26 12 4 Q38 2 48 24 Z" fill="{GOOD}"/><path d="M52 26 Q50 6 68 -1 Q74 16 58 28 Z" fill="#A8F7C8"/><path d="M18 8 Q34 12 45 26 M66 4 Q58 14 54 26" stroke="#2A8F6B" stroke-width="2" fill="none"/>
<path d="M28 40 Q2 34 6 58 Q9 76 30 72" stroke="#D98A2B" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M66 70 Q80 66 84 42" stroke="#D98A2B" stroke-width="12" fill="none" stroke-linecap="round"/><path d="M72 46 L82 32 Q96 34 99 46 L88 52 Z" fill="#FF7A5C"/>
<path d="M24 40 Q24 28 48 28 Q72 28 72 40 L77 78 Q77 92 48 92 Q19 92 19 78 Z" fill="#FFC94D"/><path d="M20 76 Q48 86 76 76 L77 80 Q77 92 48 92 Q19 92 19 80 Z" fill="#D98A2B"/><ellipse cx="48" cy="34" rx="22" ry="5" fill="{DEW}" stroke="#FF7A5C" stroke-width="3.5"/><path d="M27 46 Q25 60 25 68" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".55"/>
<ellipse cx="42" cy="57" rx="5" ry="7" fill="{DARK}"/><ellipse cx="62" cy="57" rx="5" ry="7" fill="{DARK}"/><circle cx="44" cy="54" r="2" fill="#fff"/><circle cx="64" cy="54" r="2" fill="#fff"/><path d="M46 69 Q52 77 58 69" stroke="{DARK}" stroke-width="3.5" stroke-linecap="round" fill="none"/><ellipse cx="33" cy="67" rx="4.5" ry="3" fill="#FF8A66" opacity=".6"/><ellipse cx="69" cy="67" rx="4" ry="3" fill="#FF8A66" opacity=".6"/>'''
# One-colour version: silhouette with the face cut out.
MONO = '''<g fill="#fff"><path d="M44 28 Q20 26 12 4 Q38 2 48 24 Z"/><path d="M52 26 Q50 6 68 -1 Q74 16 58 28 Z"/><path d="M72 46 L82 32 Q96 34 99 46 L88 52 Z"/>
<path fill-rule="evenodd" d="M24 36 Q24 31 48 31 Q72 31 72 36 L77 78 Q77 92 48 92 Q19 92 19 78 Z M42 50 A5 7 0 1 0 42 64 A5 7 0 1 0 42 50 Z M62 50 A5 7 0 1 0 62 64 A5 7 0 1 0 62 50 Z M45 69 Q52 80 59 69 Z"/></g>
<path d="M22 42 Q2 36 6 58 Q9 74 20 73" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M76 68 Q83 60 85 48" stroke="#fff" stroke-width="10" fill="none"/>'''
def spout(x, y, s, rot=0, art=SPOUT): return f'<g transform="translate({x} {y}) rotate({rot}) scale({s}) translate(-50 -48)">{art}</g>'
def drop(x, y, s, rot=0): return f'<g transform="translate({x} {y}) rotate({rot}) scale({s})"><path d="M0 -12 Q9 -1 9 4 A9 9 0 0 1 -9 4 Q-9 -1 0 -12 Z" fill="{DEW}" stroke="#fff" stroke-width="2"/><path d="M-4.5 5 A5 5 0 0 0 0 9" stroke="#fff" stroke-width="2.2" stroke-linecap="round" fill="none"/></g>'
def rock(x, y, s, rot=0): return f'<g transform="translate({x} {y}) rotate({rot}) scale({s})"><path d="M-14 -8 L-3 -15 L10 -13 L16 -1 L11 12 L-2 15 L-13 10 L-16 1 Z" fill="#CDB9D8" stroke="#FF8A66" stroke-width="3" stroke-linejoin="round"/><path d="M-8 -1 Q-5 2 -2 -1 M3 -1 Q6 2 9 -1 M-1 6 Q1 4 3 6" stroke="{DARK}" stroke-width="2" stroke-linecap="round" fill="none"/></g>'
def frond(x, y, s, rot, c, flip=1):
    out = f'<path d="M0 0 Q30 -90 120 -150" stroke="{c}" stroke-width="5" fill="none" stroke-linecap="round"/>'
    for i, (a, b, t) in enumerate([(6, -20, -78), (16, -46, -70), (31, -72, -62), (51, -97, -54), (77, -121, -46), (106, -142, -36)]):
        for q in (t - 58, t + 62): out += f'<path d="M0 0 Q14 -16 52 -5 Q30 14 0 0 Z" fill="{c}" transform="translate({a} {b}) rotate({q}) scale({1.15-i*.09})"/>'
    return f'<g transform="translate({x} {y}) scale({s*flip} {s}) rotate({rot})">{out}</g>'
def sky(w, h, cx=.5, cy=.5, stars=40, leaves=True):
    k = min(w, h) / 420
    st = ''.join(f'<circle cx="{(i*.61803+.13)%1*w:.0f}" cy="{(i*.41421+.31)%1*h:.0f}" r="{(1.6 if i%4 else 3)*k:.1f}" fill="{PETAL if i%5==0 else INK}" opacity="{.35+(i*7%6)/10}"/>' for i in range(stars))
    fr = frond(-10*k, h+20*k, 1.5*k, 0, '#3D2080') + frond(w+12*k, h+24*k, 1.6*k, -6, '#3A1E7A', -1) if leaves else ''
    return f'''<defs><radialGradient id="s" cx="{cx}" cy="{cy}" r=".75"><stop stop-color="{HAZE}"/><stop offset=".55" stop-color="{DUSK}"/><stop offset="1" stop-color="{NIGHT}"/></radialGradient>
<radialGradient id="air" cx="0" cy="0" r="128" gradientUnits="userSpaceOnUse"><stop offset=".58" stop-color="{GOOD}" stop-opacity=".6"/><stop offset=".74" stop-color="{GOOD}" stop-opacity=".2"/><stop offset="1" stop-color="{GOOD}" stop-opacity="0"/></radialGradient></defs><rect width="{w}" height="{h}" fill="url(#s)"/>{fr}{st}'''
svg = lambda w, h, body: f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{body}</svg>'
# Icon: Spout flying over the curve of a blooming planet, close up.
icon = svg(1024, 1024, sky(1024, 1024, .5, .7, 26, False) + planet(512, 1010, 5.6, 12, 1.25, False, 15) + f'<circle cx="512" cy="1010" r="668" fill="none" stroke="{DEW}" stroke-width="10" stroke-dasharray="26 24" opacity=".55"/>'
    + ''.join(drop(x, y, 2.6, r) for x, y, r in ((742, 470, 0), (806, 506, 0))) + spout(500, 330, 5.3, 9))
def title(cx, cy, r, size, step, tilt=0):
    out = ''
    for d, night in ((size * .07, True), (0, False)):
        for i, l in enumerate('BLOOMAROUND'):
            c = NIGHT if night else (GOOD if i % 3 == 0 else '#FFB3D4' if i % 3 == 1 else SUN)
            out += f'<g transform="translate({cx} {cy+d}) rotate({(i-5)*step+tilt})"><text y="{-r}" font-size="{size}" text-anchor="middle" fill="{c}">{l}</text></g>'
    return out
font = f'<style>@font-face{{font-family:B;src:url(data:font/ttf;base64,{FONT})}}text{{font-family:B}}</style>'
feature = svg(1024, 500, font + sky(1024, 500, .5, .75, 60) + f'<circle cx="512" cy="560" r="300" fill="none" stroke="{DEW}" stroke-width="3" stroke-dasharray="12 10" opacity=".5"/>' + planet(512, 560, 2.75, 11, 1.2, False, 16)
    + title(512, 640, 505, 100, 9.6) + spout(716, 330, 1.35, 42) + drop(268, 392, 1.9, -56) + drop(352, 306, 1.9, -36) + rock(92, 400, 2.6, -14) + rock(894, 372, 2, 20)
    + f'<text x="512" y="468" font-size="27" text-anchor="middle" fill="{DARK}">Fly round. Water. Bloom.</text>')
clear = lambda body: svg(1024, 1024, body)
JOBS = [
    ('assets/icon.png', icon, 1024, 1024, False), ('design/store/play-store-icon-512.png', icon, 512, 512, False),
    ('assets/adaptive-icon-background.png', svg(1024, 1024, sky(1024, 1024, .5, .5, 30, False)), 1024, 1024, False),
    ('assets/adaptive-icon-foreground.png', clear(sky(0, 0, stars=0, leaves=False) + f'<clipPath id="c"><rect width="1024" height="1024"/></clipPath><g clip-path="url(#c)">{planet(512, 1010, 3.9, 14, 1.2, False, 13)}</g>' + spout(505, 470, 4.1, 9)), 1024, 1024, True),
    ('assets/adaptive-icon-monochrome.png', clear(spout(505, 490, 5.0, 9, MONO)), 1024, 1024, True),
    ('assets/splash-icon.png', clear(spout(505, 512, 7.2)), 1024, 1024, True),
    ('design/store/feature-graphic-1024x500.png', feature, 1024, 500, False),
]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for path, body, w, h, alpha in JOBS:
        os.makedirs(os.path.dirname(f'{ROOT}/{path}'), exist_ok=True)
        pg = b.new_page(viewport={'width': w, 'height': h})
        pg.set_content(f'<body style="margin:0;background:transparent">{body}<style>svg{{display:block;width:{w}px;height:{h}px}}</style>')
        pg.evaluate('document.fonts.ready'); pg.wait_for_timeout(150)
        pg.screenshot(path=f'{ROOT}/{path}', omit_background=alpha); pg.close()
    b.close()
