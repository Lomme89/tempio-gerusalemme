# Ritagli della veduta di caricamento: python3 scripts/attesa.py attesa.png. Il taglio è sempre centrato e ad altezza piena, come fa la camera quando lo schermo si stringe
import sys, os; from PIL import Image
im = Image.open(sys.argv[1]).convert('RGB'); w, h = im.size; os.makedirs('public/attesa', exist_ok=True)
im.save('public/attesa/larga.webp', quality=74, method=6); l = h * 3 // 4; im.crop(((w - l) // 2, 0, (w + l) // 2, h)).save('public/attesa/alta.webp', quality=74, method=6)
