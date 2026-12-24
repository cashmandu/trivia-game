"""Cuts Carter's hand with the key, and the two mirror pictures, out of Cashus's pictures. Nothing is drawn."""
import sys; from PIL import Image, ImageDraw
A = sys.argv[1]
P = [(125,340),(150,290),(200,265),(265,265),(310,290),(330,318),(425,325),(530,280),(640,245),(700,268),(830,350),(960,380),(1000,430),(1060,475),(1085,540),(1130,690),(1180,840),(1200,930),(1250,975),(1300,1010),(1370,1060),(1370,1290),(945,1290),(890,1210),(845,1160),(820,1115),(750,1070),(690,1010),(630,925),(570,930),(550,875),(490,888),(462,850),(470,735),(400,748),(355,730),(365,680),(395,600),(385,572),(310,530),(295,490),(215,510),(150,475),(122,410)]
im = Image.open(f'{A}/carter-hands-ignition.png').convert('RGBA'); m = Image.new('L', im.size, 0)
ImageDraw.Draw(m).polygon([(round(100 + x / 8), round(20 + y / 8)) for x, y in P], fill=255)
out = Image.composite(im, Image.new('RGBA', im.size), m); out.save(f'{A}/carter-hand-ignition.png'); print(out.getbbox())
for n in ('back-seat', 'curator', 'curator-talk'):
    try: q = Image.open(f'{A}/mirror-{n}.png').convert('RGBA')
    except FileNotFoundError: continue
    print(n, q.getbbox()); b = Image.open(f'{A}/mirror-back-seat.png').convert('RGBA').getbbox(); q.crop(b).save(f'{A}/rear-mirror-{n}.png')
