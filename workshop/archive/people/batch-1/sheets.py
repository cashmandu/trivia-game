"""Side-by-side sheets of the finished pictures: people next to their originals, then everything else."""
import glob, sys
from PIL import Image, ImageDraw, ImageFont
from names import PICTURES
BOLD = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
PLAIN = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
big, small = ImageFont.truetype(BOLD, 26), ImageFont.truetype(PLAIN, 18)
BG, INK, SOFT, GREY = (24, 26, 34), (236, 232, 224), (160, 164, 176), (222, 222, 222)
ART = '/tmp/art2/play/scenarios/gala/art/'
Z = 2
load = lambda name: Image.open(f'{ART}{name}.png').convert('RGBA')

def people(out):
    rows = []
    for num, group in ((3, 'Dealer'), (4, 'Auctioneer'), (5, 'Buyer'), (6, 'Captain'), (7, 'Valet'), (8, 'Curator'), (9, 'Guests'), (10, 'Bidders'), (11, 'Delegations')):
        plate = Image.open(glob.glob(f'/tmp/zipin/x/plates/{num:02d}-*.png')[0]).convert('RGB')
        views = [im.crop((im.getbbox()[0], 0, im.getbbox()[2], im.height)) for im in (load(name) for _, name, *_ in PICTURES[group])]
        rows.append((f'{num}. {group}', plate, views))
    high = 170 * Z
    wide = max(sum(v.width * Z + 24 for v in views) for *_, views in rows) + 30
    left = round(high * 1344 / 756)
    page = Image.new('RGB', (24 + left + 16 + wide + 24, 24 + 44 + len(rows) * (high + 52)), BG)
    d = ImageDraw.Draw(page)
    d.text((24, 22), 'Your image', font=big, fill=INK); d.text((24 + left + 16, 22), 'As pixels (twice real size)', font=big, fill=INK)
    y = 24 + 44
    for title, plate, views in rows:
        d.text((24, y + 8), title, font=small, fill=SOFT)
        page.paste(plate.resize((left, high), Image.LANCZOS), (24, y + 36))
        d.rectangle((24 + left + 16, y + 36, 24 + left + 16 + wide - 1, y + 36 + high - 1), fill=GREY)
        x = 24 + left + 16 + 15
        for v in views:
            v = v.resize((v.width * Z, v.height * Z), Image.NEAREST)
            page.paste(v, (x, y + 36 + high - 12 - v.height), v); x += v.width + 24
        y += high + 52
    page.save(out); print(out, page.size)

def things(out, title, groups, wide=2600):
    page = Image.new('RGB', (wide, 9000), BG); d = ImageDraw.Draw(page)
    y = 20
    d.text((24, y), title, font=big, fill=INK); y += 48
    for group in groups:
        d.text((24, y), group, font=big, fill=INK); y += 40
        items = []
        for made, name, *_ in PICTURES[group]:
            im = Image.open(f'/tmp/art2/out/{made}.png').convert('RGBA')
            z = 1 if im.width >= 300 or im.height >= 300 else Z
            items.append((name, im.resize((im.width * z, im.height * z), Image.NEAREST)))
        items.sort(key=lambda i: -i[1].height)
        while items:
            # Fill a shelf: the tallest left, then whatever still fits.
            shelf, x = [], 24
            for item in list(items):
                w = max(item[1].width + 16, 110)
                if x + w <= wide - 24 and (not shelf or item[1].height > shelf[0][1].height * 0.35):
                    shelf.append((*item, x, w)); x += w + 12; items.remove(item)
            tall = max(im.height for _, im, *_ in shelf) + 16
            for name, im, x, w in shelf:
                d.rectangle((x, y, x + w - 1, y + tall - 1), fill=GREY)
                page.paste(im, (x + (w - im.width) // 2, y + tall - 8 - im.height), im)
                d.text((x, y + tall + 2), name, font=small if d.textlength(name, font=small) <= w + 8 else ImageFont.truetype(PLAIN, 12), fill=SOFT)
            y += tall + 34
        y += 10
    page = page.crop((0, 0, wide, y)); page.save(out); print(out, page.size)

if __name__ == '__main__':
    people('final/people.png'); 
    things('final/hands-and-objects-1.png', 'Hands, the car, and the objects of questions 1 and 2 (twice real size)', ['Hands', 'Car', 'Question 1', 'Question 2'])
    things('final/hands-and-objects-2.png', 'The objects of questions 3 to 5, and the disasters (twice real size)', ['Question 3', 'Question 4', 'Question 5', 'On the lens', 'Flying pieces', 'Desk'])
