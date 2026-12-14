# 엽전 뒷면 세 장(색·요철·ORM)에 새긴 金을 지우고, 구멍 위에 火, 구멍 아래 거울 자리에 七을 새긴다 (은호당님, 2026-12-14).
# python tools/coin_back_glyphs.py <원본 폴더> <출력 폴더>
#   원본 폴더: v1.3.1 의 coin_back_{albedo,normal,orm}.webp (git show 127371f:assets/...)
# - 원본 金은 아래 획이 구멍 테에 붙어 있어 앱이 불러올 때 58px 올려 그렸다(layoutCoinBack). 그 자리 옮김을 여기서 먼저 하고 굽는다.
# - 글꼴은 Noto Serif KR Regular(SIL OFL 1.1, 명조). 공개 배포라 한컴바탕 등 사용 조건이 불분명한 글꼴은 쓰지 않는다.
#   획 굵기는 원본 金의 넓이에 맞춰 굵힌다. 글꼴 경로는 세 번째 인자로 바꿀 수 있다.
# - 요철 기울기·색·ORM 값은 원본 金에서 재서 그대로 쓴다.
import sys, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

SRC, DST = sys.argv[1:3]
FONT = sys.argv[3] if len(sys.argv) > 3 else 'C:/Windows/Fonts/NotoSerifKR-Regular.otf'   # Noto Serif KR (SIL OFL 1.1)
N = 1024
FRAME_TOP, FRAME_BOT = 367, 658          # 네모 구멍 테 바깥 위·아래 (px)
GLYPH_BOT = 313                          # 金 아래 끝. 테와 54px
GAP = FRAME_TOP - GLYPH_BOT
CX = 514                                 # 金 가운데 x

def layout(im):                          # 앱의 layoutCoinBack 과 같은 자리 옮김
    out = im.copy()
    def region(x, y, w, h, u, v): out.paste(im.crop((x, y, x + w, y + h)), (u, v))
    region(157, 285, 224, 76, 400, 284)
    for x in range(416, 608, 16): region(397, 359, 16, 18, x, 359)
    region(400, 168, 224, 184, 400, 110)
    region(416, 352, 192, 19, 416, 294)
    return out

alb, nrm, orm = (np.asarray(layout(Image.open(os.path.join(SRC, f'coin_back_{k}.webp')).convert('RGB'))).astype(np.float32)
                 for k in ('albedo', 'normal', 'orm'))

# 1. 원본 金 자리와 성질
box = (slice(90, 340), slice(360, 670))
gold = (alb[..., 0] > 200) & (alb[..., 1] > 140)
old = np.zeros((N, N), bool); old[box] = gold[box]
old_img = Image.fromarray(old.astype(np.uint8) * 255)
inner = np.asarray(old_img.filter(ImageFilter.MinFilter(5))) > 0
col_alb = np.median(alb[inner], 0); col_orm = np.median(orm[inner], 0)
H_old = np.asarray(old_img.filter(ImageFilter.GaussianBlur(2.5))).astype(np.float32) / 255
gy, gx = np.gradient(H_old)
sel = np.hypot(gx, gy) > 0.02
kx = np.sum((nrm[..., 0][sel] - 128) * gx[sel]) / np.sum(gx[sel] ** 2)
ky = np.sum((nrm[..., 1][sel] - 128) * gy[sel]) / np.sum(gy[sel] ** 2)
area_old = old.sum()

# 2. 金 지우기: 金과 앱이 옮겨 붙인 네모 자국까지, 구멍 아래 바탕을 좌우로 뒤집어 덮고 가장자리 14px 를 섞는다
#    (요철 그림은 좌우를 뒤집으면 R 을 뒤집는다)
X0, X1, Y0, Y1, FE, DY = 372, 656, 92, 350, 14, 590
w = np.zeros((N, N), np.float32)
yy, xx = np.mgrid[0:N, 0:N]
d = np.minimum.reduce([xx - X0, X1 - xx, yy - Y0, Y1 - yy]).astype(np.float32)
w = np.clip(d / FE, 0, 1)
ys, xs = np.where(w > 0)
sy, sx = ys + DY, (2 * CX - xs)
for arr, flipR in ((alb, False), (nrm, True), (orm, False)):
    v = arr[sy, sx].copy()
    if flipR: v[:, 0] = 255 - v[:, 0]
    k = w[ys, xs][:, None]
    arr[ys, xs] = arr[ys, xs] * (1 - k) + v * k

# 3. 글자 모양 (같은 크기, 金과 같은 넓이가 되게 굵힌다)
def mask(ch, size, grow=0):
    f = ImageFont.truetype(FONT, size)
    im = Image.new('L', (N, N), 0); ImageDraw.Draw(im).text((N // 2, N // 2), ch, font=f, fill=255, anchor='mm')
    if grow: im = im.filter(ImageFilter.MaxFilter(grow))
    a = np.asarray(im).astype(np.float32) / 255
    ys, xs = np.where(a > .5)
    return a, ys.min(), ys.max(), xs.min(), xs.max()
oh = GLYPH_BOT - np.where(old.any(1))[0].min()          # 金 높이
size = 100
while True:                                             # 한컴바탕 金 높이를 원본 金 높이에 맞춘다
    a, y0, y1, _, _ = mask('金', size)
    if y1 - y0 >= oh: break
    size += 2
grow = 0
for g in (0, 3, 5, 7, 9):                             # MaxFilter(1) 은 PIL 이 죽는다. 0 = 그대로
    a, *_ = mask('金', size, g)
    grow = g
    if (a > .5).sum() >= area_old: break

def place(ch, top=None, bottom=None):
    a, y0, y1, x0, x1 = mask(ch, size, grow)
    dy = (bottom - y1) if bottom is not None else (top - y0)
    dx = CX - (x0 + x1) // 2
    return np.roll(np.roll(a, dy, 0), dx, 1)
M = np.maximum(place('火', bottom=GLYPH_BOT), place('七', top=FRAME_BOT + GAP))

# 4. 새기기: 색·ORM 은 원본 金 값, 요철은 원본 金에서 잰 기울기 배율
rng = np.random.default_rng(7)
noise = np.asarray(Image.fromarray((rng.random((N, N)) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3))).astype(np.float32) / 255
m = M[..., None]
alb = alb * (1 - m) + (col_alb * (0.94 + 0.12 * noise[..., None])) * m
orm = orm * (1 - m) + col_orm * m
H = np.asarray(Image.fromarray((M * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2.5))).astype(np.float32) / 255
hy, hx = np.gradient(H)
n = (nrm - 128) / 127
n[..., :2] *= (1 - M[..., None])                        # 글자 윗면은 매끈
n[..., 0] += kx * hx / 127; n[..., 1] += ky * hy / 127
n[..., 2] = np.sqrt(np.clip(1 - n[..., 0] ** 2 - n[..., 1] ** 2, 0, 1))
nrm = n * 127 + 128

os.makedirs(DST, exist_ok=True)
for k, arr, q in (('albedo', alb, 90), ('normal', nrm, 95), ('orm', orm, 90)):
    Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)).save(os.path.join(DST, f'coin_back_{k}.webp'), quality=q, method=6)
print(f'font size {size}, grow {grow}, normal k=({kx:.0f},{ky:.0f}), gap {GAP}px, 七 top {FRAME_BOT + GAP}')
