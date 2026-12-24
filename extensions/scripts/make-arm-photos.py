"""Draws the practice photos for the Stage 3B robot-arm lessons (pi/photos/arm-mat-*.jpg):
a camera straight above a white mat, the arm's base at the bottom, two black calibration
dots 10 cm and 20 cm in front of it, a blue bin, and a red block. 20 pixels = 1 cm.
Run: python scripts/make-arm-photos.py (from extensions/)."""
import cv2
import numpy as np

PX = 20                 # pixels per cm
BASE = (320, 460)       # the arm's base in the picture (x, y pixels)


def at(forward, left):
    return int(BASE[0] - left * PX), int(BASE[1] - forward * PX)


def photo(block, name, seed):
    rng = np.random.default_rng(seed)
    img = np.full((480, 640, 3), (228, 232, 234), np.uint8)
    for k in range(-16, 17, 2):          # faint 2 cm grid lines, as printed on the mat
        x, _ = at(0, k)
        cv2.line(img, (x, 0), (x, 479), (205, 210, 212), 1)
    for k in range(0, 24, 2):
        _, y = at(k, 0)
        cv2.line(img, (0, y), (639, y), (205, 210, 212), 1)
    cv2.circle(img, BASE, 3 * PX, (120, 120, 120), -1)              # the arm's base
    for d in (10, 20):                                              # calibration dots
        cv2.circle(img, at(d, 0), 8, (20, 20, 20), -1)
    bx, by = at(6, 11)                                              # the blue bin
    cv2.rectangle(img, (bx - 60, by - 60), (bx + 60, by + 60), (170, 90, 30), -1)
    cx, cy = at(*block)                                             # the red block, 2.5 cm
    half = int(1.25 * PX)
    cv2.rectangle(img, (cx - half, cy - half), (cx + half, cy + half), (40, 40, 200), -1)
    light = np.linspace(-12, 12, 640)[None, :, None]                # uneven light, and noise
    img = img.astype(np.float32) + light + rng.normal(0, 4, img.shape)
    img = cv2.GaussianBlur(np.clip(img, 0, 255).astype(np.uint8), (3, 3), 0)
    cv2.imwrite(f"pi/photos/{name}", img, [cv2.IMWRITE_JPEG_QUALITY, 88])


photo((14, -4), "arm-mat-1.jpg", 1)   # 14 cm forward, 4 cm to the right
photo((9, 7), "arm-mat-2.jpg", 2)     # 9 cm forward, 7 cm to the left
print("pi/photos/arm-mat-1.jpg and arm-mat-2.jpg drawn")
