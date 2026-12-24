"""Cuts the best parts of the played routes into one clip, and a short loop for the chat."""
import subprocess, numpy as np
CUTS = [('A', 0, 104), ('A', 160, 338), ('B', 20, 128), ('D', 22, 162), ('CA', 24, 152), ('CA', 262, 322), ('CC', 20, 118), ('CD', 28, 92), ('CB', 40, 112)]
def frames(route):
    return np.memmap(f'r-{route}.raw', np.uint8, 'r').reshape(-1, 270, 480, 4)
def encode(args, size):
    return subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', size, '-r', '12', '-i', '-', *args], stdin=subprocess.PIPE)
def check(p):
    p.stdin.close(); assert p.wait() == 0
out = encode(['-vf', 'scale=1440:810:flags=neighbor', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', 'final/tour.mp4'], '480x270')
total = 0
for route, first, last in CUTS:
    out.stdin.write(frames(route)[first:last].tobytes()); total += last - first
check(out); print(total, 'frames', total / 12, 's')
part = np.ascontiguousarray(frames('A')[236:334, 24:204, 80:400])
gif = encode(['-vf', "scale=640:360:flags=neighbor,split[a][b];[a]palettegen=max_colors=255:stats_mode=full[p];[b][p]paletteuse=dither=none", 'final/marble-head.gif'], '320x180')
gif.stdin.write(part.tobytes()); check(gif)
