# Draws the app icon (build/icon.png, 512x512). Run: python3 scripts/make-icon.py
# Needs Pillow. Only needed again if you want to change the icon.
from PIL import Image, ImageDraw

S = 512
img = Image.new('RGBA', (S, S), (0, 0, 0, 0))
d = ImageDraw.Draw(img)
d.rounded_rectangle([16, 16, S - 16, S - 16], radius=110, fill='#e8590c')
# flame: outer white, inner orange
d.polygon([(256, 80), (360, 230), (380, 330), (330, 420), (256, 440), (182, 420),
           (132, 330), (160, 240), (205, 290), (215, 190)], fill='white')
d.polygon([(256, 250), (305, 330), (296, 390), (256, 410), (216, 390), (207, 335), (232, 300)],
          fill='#e8590c')
# pencil stroke underline
d.line([(120, 460), (392, 460)], fill='white', width=14)
img.save('build/icon.png')
