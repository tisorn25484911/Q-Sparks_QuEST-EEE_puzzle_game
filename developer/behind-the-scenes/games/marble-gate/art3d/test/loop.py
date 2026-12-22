"""Turns frames filmed by film.py into a seamless loop and encodes it as H.264.
   python3 loop.py <frame dir> <out.mp4> [K=24] [crf=23] [fps=24]
   The last K frames are crossfaded into the first K, so seven seconds filmed at 24 frames a second
   become a six-second loop. The first frame of the loop is the frame that followed the last one."""
import pathlib, subprocess, sys
import cv2

src, out = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
K = int(sys.argv[3]) if len(sys.argv) > 3 else 24
crf = sys.argv[4] if len(sys.argv) > 4 else '23'
fps = sys.argv[5] if len(sys.argv) > 5 else '24'
files = sorted(src.glob('f*.jpg'))
N = len(files)
if N <= 2 * K:
    sys.exit(f'need more than {2 * K} frames in {src}, found {N}')
h, w = cv2.imread(str(files[0])).shape[:2]
enc = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{w}x{h}', '-r', fps, '-i', '-',
                        '-c:v', 'libx264', '-preset', 'veryfast', '-crf', crf, '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(out)],
                       stdin=subprocess.PIPE)
for j in range(N - K):
    frame = cv2.imread(str(files[j]))
    if j < K:
        a = j / (K - 1)  # 0 on the first frame (all late frame), 1 on frame K-1 (all early frame)
        frame = cv2.addWeighted(cv2.imread(str(files[N - K + j])), 1 - a, frame, a, 0)
    enc.stdin.write(frame.tobytes())
enc.stdin.close()
sys.exit(enc.wait())
