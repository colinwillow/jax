# tools/app_art.py -- `python3 tools/app_art.py`: (re)bake the iOS app ICON + SPLASH from the game's own art (PIL only).
#  icon:   images/icon_source.png (the hero) -> ios-app/ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-1024.png (1024, RGB, NO alpha:
#          App Store Connect rejects an icon with transparency)
#  splash: images/title_bg.webp (cover, darkened) + images/logo_cyanide.webp centred -> Splash.imageset/splash-2732.png. The launch screen
#          draws it aspect-FILL, so on a phone only the middle ~1260 px square is ever seen (portrait crops the sides, landscape the top /
#          bottom): the logo stays inside that.
from PIL import Image, ImageEnhance, ImageFilter
import json, os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
A = os.path.join(R, 'ios-app/ios/App/App/Assets.xcassets')
icon_dir, splash_dir = os.path.join(A, 'AppIcon.appiconset'), os.path.join(A, 'Splash.imageset')
for d in (icon_dir, splash_dir):
    for f in os.listdir(d):
        if f.endswith('.png'): os.remove(os.path.join(d, f))

src = Image.open(os.path.join(R, 'images/icon_source.png')).convert('RGB')
s = min(src.size); src = src.crop(((src.width - s) // 2, (src.height - s) // 2, (src.width + s) // 2, (src.height + s) // 2))
src.resize((1024, 1024), Image.LANCZOS).save(os.path.join(icon_dir, 'AppIcon-1024.png'), optimize=True)
json.dump({'images': [{'filename': 'AppIcon-1024.png', 'idiom': 'universal', 'platform': 'ios', 'size': '1024x1024'}],
           'info': {'author': 'xcode', 'version': 1}}, open(os.path.join(icon_dir, 'Contents.json'), 'w'), indent=2)

S = 2732
bg = Image.open(os.path.join(R, 'images/title_bg.webp')).convert('RGB')
k = S / min(bg.size); bg = bg.resize((round(bg.width * k), round(bg.height * k)), Image.LANCZOS)
bg = bg.crop(((bg.width - S) // 2, (bg.height - S) // 2, (bg.width + S) // 2, (bg.height + S) // 2)).filter(ImageFilter.GaussianBlur(6))
bg = ImageEnhance.Brightness(bg).enhance(.55)
logo = Image.open(os.path.join(R, 'images/logo_cyanide.webp')).convert('RGBA')
w = 1100; logo = logo.resize((w, round(logo.height * w / logo.width)), Image.LANCZOS)
bg.paste(logo, ((S - logo.width) // 2, (S - logo.height) // 2), logo)
bg.quantize(256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.FLOYDSTEINBERG).save(os.path.join(splash_dir, 'splash-2732.png'), optimize=True)
json.dump({'images': [{'filename': 'splash-2732.png', 'idiom': 'universal', 'scale': '1x'}, {'idiom': 'universal', 'scale': '2x'}, {'idiom': 'universal', 'scale': '3x'}],
           'info': {'author': 'xcode', 'version': 1}}, open(os.path.join(splash_dir, 'Contents.json'), 'w'), indent=2)
print('app_art: icon 1024 + splash 2732 written')
