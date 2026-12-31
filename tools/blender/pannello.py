"""Dalla tavola chatgpt 09 al rilievo del pannello: figure staccate dal fondo, gonfiate, con piume e pieghe. uv run --project <patina> python pannello.py [anteprima]"""
import numpy as np, sys, os
from PIL import Image, ImageDraw
from scipy import ndimage as N
Q = os.path.dirname(os.path.abspath(__file__)); l = np.asarray(Image.open(Q + '/../../riferimenti/chatgpt/09_a.png').convert('RGB').crop((630, 606, 1490, 978))).astype(float) / 255 @ [.3, .59, .11]
g = N.gaussian_filter; m = g(l, 1.3) > .355
for x0, y0, x1, y1 in ((262, 146, 378, 268), (478, 146, 602, 268), (20, 66, 128, 128), (725, 66, 860, 118), (612, 165, 660, 262), (264, 40, 400, 76), (462, 40, 600, 76), (90, 86, 136, 126), (228, 60, 240, 256), (0, 60, 22, 145)): m[y0:y1, x0:x1] = False
im = Image.new('L', (860, 372)); d = ImageDraw.Draw(im) # zampe e parti in ombra, ripassate a mano
for w, *p in ((15, (75, 190), (92, 222), (116, 250)), (15, (150, 200), (146, 235), (160, 250)), (19, (205, 105), (190, 175)), (15, (30, 180), (28, 210), (32, 250)), (18, (700, 185), (708, 225), (706, 258)), (14, (675, 195), (690, 225), (682, 256)), (15, (800, 190), (795, 220), (776, 256)), (17, (830, 175), (840, 215), (842, 254)), (26, (690, 130), (712, 185)), (34, (431, 60), (431, 90)), (70, (425, 170), (425, 235))): d.line(p, 255, w, 'curve'); [d.ellipse((x - w / 2, y - w / 2, x + w / 2, y + w / 2), 255) for x, y in p]
m |= np.asarray(im) > 0; m = N.binary_closing(np.pad(m, 9), N.generate_binary_structure(2, 1), 4)[9:-9, 9:-9]; b, n = N.label(~m); sz = N.sum(~m, b, range(1, n + 1)); m |= np.isin(b, [i + 1 for i, s in enumerate(sz) if s < 420]); b, n = N.label(m); sz = N.sum(m, b, range(1, n + 1)); m = np.isin(b, [i + 1 for i, s in enumerate(sz) if s > 260])
e = N.distance_transform_edt(np.pad(m, 1, constant_values=True))[1:-1, 1:-1]; h = .30 * np.clip(e / 2.5, 0, 1) + .70 * np.sqrt(np.clip(g(e, 1.5) / 24, 0, 1)); fine = g(l, 1.0) - g(l, 7); h += np.clip(fine, -.12, .14) * 2.1 * np.clip(e / 3, 0, 1); h = g(h, .8)
np.save(Q + '/pannello.npy', h.astype(np.float32)); gy, gx = np.gradient(h * 14)
if len(sys.argv) > 1: Image.fromarray(np.vstack([m * 255., np.clip((.55 - gx * .35 - gy * .5) * 170, 0, 255)]).astype('uint8')).save(sys.argv[1])
