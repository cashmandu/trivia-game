"""Cuts Carter's hands out of Cashus's picture of them on a steering wheel, one at a time, and
gives them the forearms from Cashus's picture of them gripping a bar. Nothing is drawn."""
import sys
from PIL import Image, ImageDraw
A = sys.argv[1]
wheel = Image.open(f'{A}/carter-hands-wheel.png').convert('RGBA'); grip = Image.open(f'{A}/carter-hands-grip.png').convert('RGBA')
LEFT = [(45,81),(57,80),(54,96),(51,108),(50,119),(57,114),(63,103),(68,92),(72,85),(76,83),(80,86),(81,95),(78,108),(75,122),(72,140),(69,153),(64,160),(60,168),(57,174),(13,174),(17,164),(20,158),(20,118),(24,112),(26,106),(33,98),(39,89)]
RIGHT = [(263,80),(277,81),(283,90),(289,99),(295,108),(296,112),(301,116),(301,160),(303,164),(304,169),(262,169),(258,160),(254,152),(252,140),(249,122),(243,106),(239,94),(240,85),(244,83),(249,85),(254,93),(258,103),(263,113),(270,119),(269,108),(266,95)]
def cut(im, polygon):
    mask = Image.new('L', im.size, 0); ImageDraw.Draw(mask).polygon(polygon, fill=255)
    return Image.composite(im, Image.new('RGBA', im.size), mask)
def made(name, polygon, pivot, at_y, arm_box, arm_x, scale):
    W, H = 132, 260
    out = Image.new('RGBA', (W, H)); ox, oy = W // 2 - pivot[0], H // 2 - pivot[1]
    arm = grip.crop(arm_box); arm = arm.resize((round(arm.width * scale), round(arm.height * scale)), 0)
    out.paste(arm, (arm_x + ox, at_y + oy), arm)
    hand = cut(wheel, polygon); out.alpha_composite(hand.crop((max(0, -ox), 0, 320, 180)), (max(0, ox), max(0, oy)) if oy >= 0 else (max(0, ox), 0))
    out.save(f'{A}/{name}.png'); print(name, out.size, out.getbbox())
made('carter-hand-wheel-left', LEFT, (50, 116), 168, (0, 106, 72, 162), -30, 1.3)
made('carter-hand-wheel-right', RIGHT, (270, 116), 163, (136, 104, 212, 162), 257, 1.25)
