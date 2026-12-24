"""The virtual world: practise Stage 3A/3B robot programs with no car, no Uno and no Pi.

A floor with tracks, boxes and coloured cards, and a virtual car wired like the real one
(car.py). The same program runs on both:

    uno = Uno("virtual")             # or Uno("virtual:room"), or set CODEAI_SIM=room
    car = Car(uno)
    camera = Camera()                # sees the virtual floor from the car's camera

Worlds: line, track, obstacle, cards, ball, room, course, floor, maze, line-maze. For testing: CODEAI_SIM_START="x,y,heading"
(cm, cm, degrees) starts the car elsewhere, CODEAI_SIM_FAULT=camera-dark (or camera-frozen,
sensor-zero, left-motor-weak) breaks something after CODEAI_SIM_FAULT_AT seconds (5), and
CODEAI_SIM_SPEED=5 runs the program's clock 5 times faster. Like a real car, the virtual one is not
perfect: below about 25% a motor does not turn, and the right motor is a little weaker.
The camera looks down at the floor in front of the car, so boxes look like coloured patches.
At the end it prints what happened: distance, bumps, laps.
"""
import atexit
import math
import os
import random
import sys
import time

import numpy as np

from .uno import Uno, UnoError

PX = 4  # pixels per cm on the floor picture
MAX_CM_S = 40.0  # full speed
STALL = 0.25  # below this PWM share a TT motor does not turn
RIGHT_WEAKER = 0.97
INERTIA = 0.2  # seconds to reach about 2/3 of a new speed
CAMERA_DELAY = 0.1  # seconds between taking a picture and the program getting it
WHEELBASE = 13.0
CAR_LEN, CAR_WIDTH = 20.0, 14.0
SENSOR_AHEAD = 10.0  # the HC-SR04 is 10 cm in front of the car's centre
SIDE_SENSOR = (4.0, -7.0)  # the second HC-SR04 (pins 12/13): 4 cm ahead, on the right side, looking right
LINE_AHEAD, LINE_GAP = 8.0, 1.6  # the IR line-sensor array: 8 cm ahead, sensors 1.6 cm apart
CAMERA_VIEW = ((14, 9), (58, 32))  # (cm ahead of the centre, half-width) at the bottom and top of the picture; the bumper is 10 cm ahead

FLOOR = (205, 205, 200)
WALL = (90, 90, 90)
TAPE = (25, 25, 25)
COLOURS = {"red": (40, 40, 210), "green": (60, 170, 60), "blue": (200, 90, 30), "yellow": (40, 200, 220),
           "brown": (40, 90, 150), "orange": (30, 130, 240), "black": TAPE}

_world = None


def _cv2():
    import cv2
    return cv2


class Thing:
    """A box (it blocks the car and the distance sensor) or a card (flat, on the floor)."""

    def __init__(self, name, x, y, w, h, colour, solid=True, round_=False, leaves_after_wait=None, path=None):
        self.name, self.x, self.y, self.w, self.h = name, x, y, w, h
        self.colour, self.solid, self.round = colour, solid, round_
        self.leaves_after_wait = leaves_after_wait  # seconds the car must wait in front
        self.path = path  # (cx, cy, r, cm_per_s): moves round a circle
        self.here = True
        self.waited = 0.0

    def rect(self):
        return self.x - self.w / 2, self.y - self.h / 2, self.x + self.w / 2, self.y + self.h / 2

    def contains(self, px, py):
        if self.round:
            return (px - self.x) ** 2 + (py - self.y) ** 2 <= (self.w / 2) ** 2
        x0, y0, x1, y1 = self.rect()
        return x0 <= px <= x1 and y0 <= py <= y1


class World:
    def __init__(self, name="line"):
        if name not in WORLDS:
            raise UnoError(f"There is no virtual world called {name!r}. Try one of: {', '.join(WORLDS)}")
        self.name = name
        self.things = []
        self.oval = None  # (cx, cy, rx, ry): an oval line
        self.track = None  # (cx, cy, half_w, half_h, r): a rounded-rectangle line
        self.tapes = []  # straight pieces of tape: (x0, y0, x1, y1)
        self.loop = None  # (cx, cy, rx, ry) around which laps are counted
        self.width, self.height = 240.0, 160.0
        self.start = (120.0, 130.0, 0.0)
        WORLDS[name](self)
        start = os.environ.get("CODEAI_SIM_START")  # "x,y,heading": test runners try many starts
        if start:
            x, y, h = (float(v) for v in start.split(","))
            self.start = (x, y, math.radians(h))
        self.x, self.y, self.heading = self.start
        self.faults = {f.strip() for f in os.environ.get("CODEAI_SIM_FAULT", "").split(",") if f.strip()}
        unknown = self.faults - set(FAULTS)
        if unknown:
            raise UnoError(f"Unknown fault {', '.join(sorted(unknown))}: use {', '.join(FAULTS)}")
        self.fault_at = float(os.environ.get("CODEAI_SIM_FAULT_AT", "5"))
        self._frozen = None
        self.trail = [(self.x, self.y)]
        self.vl = self.vr = 0.0  # the wheels' real speeds, cm/s
        self.driven = 0.0
        self.wheel_cm = [0.0, 0.0]  # how far each wheel has rolled (what the encoders count)
        self.bumps = 0
        self.blocked = False
        self._bumped_at = (0.0, 0.0)
        self._poses = []
        self.laps = 0
        self.lap_times = []
        self._lap_angle = 0.0
        self._last_angle = self._angle()
        self.started = time.monotonic()
        self.now = self.started
        self.board = None
        self.events = []
        self._floor = None
        self._shown = 0.0
        self._reported = False
        self._noise = np.random.default_rng(4)
        self._random = random.Random(4)

    # ---- building -----------------------------------------------------------------------
    def box(self, name, x, y, w=12, h=12, colour="brown", **kw):
        self.things.append(Thing(name, x, y, w, h, colour, **kw))

    def card(self, name, x, y, w=10, h=10, colour="red", **kw):
        self.things.append(Thing(name, x, y, w, h, colour, solid=False, **kw))

    def place_car(self, x, y, heading_degrees=0):
        self.x, self.y, self.heading = float(x), float(y), math.radians(heading_degrees)
        self.trail = [(self.x, self.y)]
        self._last_angle = self._angle()

    def thing(self, name):
        for t in self.things:
            if t.name == name:
                return t
        raise KeyError(name)

    def say(self, text):
        self.events.append(text)
        print(f"VIRTUAL: {text}", flush=True)

    def fault(self, name):
        """True once an injected fault (CODEAI_SIM_FAULT) has started."""
        return name in self.faults and self.now - self.started >= self.fault_at

    # ---- the floor picture --------------------------------------------------------------
    def floor(self):
        """The floor with its tape and cards (boxes are drawn per picture, they can move)."""
        if self._floor is None:
            cv2 = _cv2()
            w, h = int(self.width * PX), int(self.height * PX)
            img = np.full((h, w, 3), FLOOR, np.uint8)
            grain = np.random.default_rng(1).integers(-6, 7, (h, w, 1), dtype=np.int16)
            img = np.clip(img.astype(np.int16) + grain, 0, 255).astype(np.uint8)
            tape = int(2.5 * PX)
            if self.oval:
                cx, cy, rx, ry = self.oval
                cv2.ellipse(img, (int(cx * PX), int(cy * PX)), (int(rx * PX), int(ry * PX)), 0, 0, 360, TAPE, tape, cv2.LINE_AA)
            if self.track:
                cx, cy, hw, hh, r = (v * PX for v in self.track)
                for (x0, y0, x1, y1) in ((cx - hw + r, cy - hh, cx + hw - r, cy - hh), (cx - hw + r, cy + hh, cx + hw - r, cy + hh),
                                         (cx - hw, cy - hh + r, cx - hw, cy + hh - r), (cx + hw, cy - hh + r, cx + hw, cy + hh - r)):
                    cv2.line(img, (int(x0), int(y0)), (int(x1), int(y1)), TAPE, tape, cv2.LINE_AA)
                for (ex, ey, a) in ((cx + hw - r, cy - hh + r, 270), (cx + hw - r, cy + hh - r, 0), (cx - hw + r, cy + hh - r, 90), (cx - hw + r, cy - hh + r, 180)):
                    cv2.ellipse(img, (int(ex), int(ey)), (int(r), int(r)), 0, a, a + 90, TAPE, tape, cv2.LINE_AA)
            for (x0, y0, x1, y1) in self.tapes:
                cv2.line(img, (int(x0 * PX), int(y0 * PX)), (int(x1 * PX), int(y1 * PX)), TAPE, tape, cv2.LINE_8)
            self._floor = img
        return self._floor

    def picture(self):
        """The floor now: tape, cards, and the boxes that are here."""
        cv2 = _cv2()
        img = self.floor().copy()
        for t in self.things:
            if not t.here:
                continue
            colour = COLOURS.get(t.colour, t.colour)
            if t.round:
                cv2.circle(img, (int(t.x * PX), int(t.y * PX)), int(t.w / 2 * PX), colour, -1, cv2.LINE_AA)
            else:
                x0, y0, x1, y1 = t.rect()
                cv2.rectangle(img, (int(x0 * PX), int(y0 * PX)), (int(x1 * PX), int(y1 * PX)), colour, -1)
        return img

    def camera(self, width=640, height=480):
        """What the car's camera sees: the floor in front of it, looking down."""
        cv2 = _cv2()
        self.update()
        (near, near_half), (far, far_half) = CAMERA_VIEW
        # A real camera's picture is a little old by the time the program gets it
        x, y, heading = self.x, self.y, self.heading
        for t, px_, py_, ph in reversed(self._poses):
            if t <= self.now - CAMERA_DELAY:
                x, y, heading = px_, py_, ph
                break
        c, s = math.cos(heading), math.sin(heading)

        def floor_px(ahead, left):  # left of the car is -90 degrees from the heading
            return ((x + ahead * c + left * s) * PX, (y + ahead * s - left * c) * PX)

        src = np.float32([floor_px(far, far_half), floor_px(far, -far_half), floor_px(near, -near_half), floor_px(near, near_half)])
        dst = np.float32([[0, 0], [width - 1, 0], [width - 1, height - 1], [0, height - 1]])
        view = cv2.warpPerspective(self.picture(), cv2.getPerspectiveTransform(src, dst), (width, height),
                                   flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=WALL)
        noise = self._noise.normal(0, 4, view.shape)
        view = np.clip(view + noise, 0, 255).astype(np.uint8)
        if self.fault("camera-dark"):  # the lens is covered: almost black, but a camera still has noise
            view = np.clip(view // 12 + self._noise.normal(0, 2, view.shape), 0, 255).astype(np.uint8)
        if self.fault("camera-frozen"):  # the camera keeps sending the same picture
            if self._frozen is None or self._frozen.shape != view.shape:
                self._frozen = view
            view = self._frozen.copy()
        return view

    def view(self, width=720):
        """The whole world from above, with the car and its path."""
        cv2 = _cv2()
        self.update()
        img = self.picture()
        pts = np.int32([[p[0] * PX, p[1] * PX] for p in self.trail[-2000:]])
        if len(pts) > 1:
            cv2.polylines(img, [pts], False, (230, 140, 60), 3, cv2.LINE_AA)
        c, s = math.cos(self.heading), math.sin(self.heading)
        corners = [(CAR_LEN / 2, CAR_WIDTH / 2), (CAR_LEN / 2, -CAR_WIDTH / 2), (-CAR_LEN / 2, -CAR_WIDTH / 2), (-CAR_LEN / 2, CAR_WIDTH / 2)]
        body = np.int32([[(self.x + a * c + b * s) * PX, (self.y + a * s - b * c) * PX] for a, b in corners])
        cv2.fillPoly(img, [body], (200, 60, 120) if not self.blocked else (0, 0, 230))
        nose = (int((self.x + CAR_LEN / 2 * c) * PX), int((self.y + CAR_LEN / 2 * s) * PX))
        cv2.circle(img, nose, 3 * PX, (255, 255, 255), -1)
        scale = width / img.shape[1]
        return cv2.resize(img, (width, int(img.shape[0] * scale)), interpolation=cv2.INTER_AREA)

    def live(self):
        """Keeps a "Virtual world" window up to date (10 times a second), if there is a screen."""
        from .screen import _has_screen
        if not _has_screen() or time.monotonic() - self._shown < 0.1:
            return
        cv2 = _cv2()
        self._shown = time.monotonic()
        cv2.imshow("Virtual world", self.view(560))
        cv2.waitKey(1)

    # ---- moving -------------------------------------------------------------------------
    def _wheels(self):
        b = self.board
        if b is None:
            return 0.0, 0.0

        def wheel(pins, factor):
            en, in1, in2 = pins
            duty = b.pwm.get(en, 255 if b.levels.get(en) else 0) / 255
            fwd, back = b.levels.get(in1, False), b.levels.get(in2, False)
            if fwd == back or duty < STALL:
                return 0.0
            v = MAX_CM_S * (duty - STALL) / (1 - STALL) * factor
            return v if fwd else -v

        from .car import LEFT, RIGHT
        return wheel(LEFT, 0.6 if self.fault("left-motor-weak") else 1.0), wheel(RIGHT, RIGHT_WEAKER)

    def _angle(self):
        if not self.loop:
            return 0.0
        cx, cy, rx, ry = self.loop
        return math.atan2((self.y - cy) / ry, (self.x - cx) / rx)

    def _hits(self, x, y, heading):
        c, s = math.cos(heading), math.sin(heading)
        for a in (-CAR_LEN / 2, 0, CAR_LEN / 2):
            for b in (-CAR_WIDTH / 2, 0, CAR_WIDTH / 2):
                px, py = x + a * c + b * s, y + a * s - b * c
                if not (0 <= px <= self.width and 0 <= py <= self.height):
                    return "the wall"
                for t in self.things:
                    if t.here and t.solid and t.contains(px, py):
                        return t.name
        return None

    def update(self, now=None):
        now = time.monotonic() if now is None else now
        while self.now < now:
            dt = min(0.01, now - self.now)
            self.now += dt
            if self.board:
                self.board.check_guard(self.now)
            left, right = self._wheels()
            # A real car speeds up and slows down over about a fifth of a second (inertia)
            k = min(1.0, dt / INERTIA)
            self.vl += (left - self.vl) * k
            self.vr += (right - self.vr) * k
            if abs(self.vl) < 0.05 and not left:
                self.vl = 0.0
            if abs(self.vr) < 0.05 and not right:
                self.vr = 0.0
            left, right = self.vl, self.vr
            v, w = (left + right) / 2, (right - left) / WHEELBASE
            # y grows downwards, so a left turn (right wheel faster) lowers the heading
            heading = self.heading - w * dt
            x, y = self.x + v * math.cos(heading) * dt, self.y + v * math.sin(heading) * dt
            hit = self._hits(x, y, heading) if (v or w) else None
            if hit:
                self.vl = self.vr = 0.0
                # one bump per collision: pushing on against the same thing is not a new bump
                if not self.blocked:
                    self.bumps += 1
                    self.say(f"bump! The car hit {hit} after {self.now - self.started:.1f} s")
                self.blocked = True
                self._bumped_at = (self.x, self.y)
            else:
                if self.blocked and math.hypot(self.x - self._bumped_at[0], self.y - self._bumped_at[1]) > 3:
                    self.blocked = False
                self.driven += math.hypot(x - self.x, y - self.y)
                self.wheel_cm[0] += abs(left) * dt
                self.wheel_cm[1] += abs(right) * dt
                self.x, self.y, self.heading = x, y, heading
                if not self.trail or math.hypot(x - self.trail[-1][0], y - self.trail[-1][1]) > 1:
                    self.trail.append((x, y))
            self._move_things(dt)
            self._count_laps()
            self._poses.append((self.now, self.x, self.y, self.heading))
            if len(self._poses) > 40:
                del self._poses[:-40]

    def _move_things(self, dt):
        for t in self.things:
            if t.path:
                cx, cy, r, speed = t.path
                a = math.atan2(t.y - cy, t.x - cx) + speed / r * dt
                t.x, t.y = cx + r * math.cos(a), cy + r * math.sin(a)
            if t.here and t.leaves_after_wait:
                t.check_in = getattr(t, "check_in", 0.0) - dt
                if t.check_in > 0:  # look ten times a second
                    continue
                t.check_in = 0.1
                thing, d = self._ray()
                t.waited = t.waited + 0.1 if (0 < d < 25 and thing is t and not self._moving()) else 0.0
                if t.waited >= t.leaves_after_wait:
                    t.here = False
                    self.say(f"{t.name} moved out of the way after {self.now - self.started:.1f} s")

    def _moving(self):
        return bool(self.vl or self.vr)

    def _count_laps(self):
        if not self.loop:
            return
        a = self._angle()
        d = (a - self._last_angle + math.pi) % (2 * math.pi) - math.pi
        self._last_angle = a
        self._lap_angle += d
        if abs(self._lap_angle) >= 2 * math.pi * (self.laps + 1):
            self.laps += 1
            t = self.now - self.started
            self.lap_times.append(t)
            self.say(f"lap {self.laps} after {t:.1f} s")

    # ---- the distance sensor ------------------------------------------------------------
    def _thing_ahead(self, limit=400.0):
        hit, _ = self._ray(limit)
        return hit

    def _ray(self, limit=400.0, side=False):
        """The nearest thing in an HC-SR04's cone (about 15 degrees each side): (thing, cm).
        `side`: the second sensor, on the right side, looking right."""
        best = (None, 0.0)
        for spread in (-15.0, -7.5, 0.0, 7.5, 15.0):
            hit, d = self._beam(limit, math.radians(spread), side)
            if hit is not None and (best[0] is None or d < best[1]):
                best = (hit, d)
        return best

    def _beam(self, limit, spread, side=False):
        c0, s0 = math.cos(self.heading), math.sin(self.heading)
        if side:
            a, b = SIDE_SENSOR
            x0, y0 = self.x + a * c0 + b * s0, self.y + a * s0 - b * c0
            look = self.heading + math.pi / 2  # y grows downwards: +90 degrees is the car's right
        else:
            x0, y0 = self.x + SENSOR_AHEAD * c0, self.y + SENSOR_AHEAD * s0
            look = self.heading
        c, s = math.cos(look + spread), math.sin(look + spread)
        # where the beam meets each solid thing, and the edge of the world (exact, so it is fast)
        best, hit = limit, None
        for t in self.things:
            if not (t.here and t.solid):
                continue
            d = _ray_circle(x0, y0, c, s, t.x, t.y, t.w / 2) if t.round else _ray_box(x0, y0, c, s, *t.rect())
            if d is not None and d < best:
                best, hit = d, t
        if hit is None:
            d = _ray_box(x0, y0, c, s, 0, 0, self.width, self.height, inside=True)
            if d is not None and d < limit:
                return "wall", d
            return None, 0.0
        return hit, best

    def distance_ahead(self):
        _, d = self._ray()
        return d

    def sensor(self, side=False):
        """What an HC-SR04 says: cm with a little jitter, 0 when nothing is in range."""
        self.update()
        if self.fault("sensor-zero"):  # a loose Echo wire: no echo ever comes back
            return 0.0
        _, d = self._ray(side=side)
        if d <= 2:
            return 0.0 if d == 0 else 2.0
        return round(d + self._random.uniform(-0.3, 0.3), 1)

    def line_sensors(self):
        """The five IR sensors, A0 (right) … A4 (left): 0-1023, about 60 on the floor and 900 on tape."""
        self.update()
        img = self.floor()
        c, s = math.cos(self.heading), math.sin(self.heading)
        out = []
        for k in range(5):
            b = (k - 2) * LINE_GAP  # A0 on the right (b = -3.2) … A4 on the left (b = +3.2)
            px, py = self.x + LINE_AHEAD * c + b * s, self.y + LINE_AHEAD * s - b * c
            grey = 205.0
            card = next((t for t in self.things if t.here and not t.solid and t.contains(px, py)), None)
            if card is not None:
                grey = float(np.mean(COLOURS.get(card.colour, FLOOR)))
            else:
                ix, iy = int(px * PX), int(py * PX)
                if 1 <= ix < img.shape[1] - 1 and 1 <= iy < img.shape[0] - 1:
                    grey = float(img[iy - 1:iy + 2, ix - 1:ix + 2].mean())
            v = 60 + (205 - grey) / 180 * 840 + self._noise.normal(0, 8)
            out.append(int(max(0, min(1023, v))))
        return out

    # ---- the end ------------------------------------------------------------------------
    def report(self):
        if self._reported:
            return
        self._reported = True
        self.update()
        laps = f", {self.laps} lap{'s' if self.laps != 1 else ''}" if self.loop else ""
        self.say(f"the car drove {self.driven / 100:.2f} m in {self.now - self.started:.1f} s, "
                 f"{self.bumps} bump{'s' if self.bumps != 1 else ''}{laps}")
        if self.name == "floor":  # a straight-line test: how far ahead, and how far to the side
            sx, sy, sh = self.start
            dx, dy = self.x - sx, self.y - sy
            ahead = dx * math.cos(sh) + dy * math.sin(sh)
            side = -dx * math.sin(sh) + dy * math.cos(sh)  # + = to the right of the start line
            self.say(f"it ended {round(ahead) + 0} cm ahead and {abs(side):.1f} cm to the {'right' if side >= 0 else 'left'} of its start line")
        try:
            home = os.environ.get("CODEAI_HOME") or os.path.join(os.path.expanduser("~"), "codeai")
            if os.path.isdir(home):
                path = os.path.join(home, "virtual-world.jpg")
                _cv2().imwrite(path, self.view())
                print(f"VIRTUAL: the map of the drive is in {path}", flush=True)
        except Exception:
            pass


def _ray_box(x0, y0, c, s, ax, ay, bx, by, inside=False):
    """Distance along the ray (x0, y0) + d (c, s) to the box [ax, bx] x [ay, by]: where it
    enters it, or with inside=True where it leaves it (the walls round the world). None: missed."""
    near, far = 0.0, math.inf
    for o, v, lo, hi in ((x0, c, ax, bx), (y0, s, ay, by)):
        if abs(v) < 1e-9:
            if not lo <= o <= hi:
                return None
            continue
        t1, t2 = (lo - o) / v, (hi - o) / v
        near, far = max(near, min(t1, t2)), min(far, max(t1, t2))
    if near > far:
        return None
    return far if inside else near


def _ray_circle(x0, y0, c, s, cx, cy, r):
    dx, dy = cx - x0, cy - y0
    along = dx * c + dy * s
    gap = dx * dx + dy * dy - along * along
    if along < 0 or gap > r * r:
        return None
    return max(0.0, along - math.sqrt(r * r - gap))


# ---- the worlds ---------------------------------------------------------------------------
def _line(w):
    w.oval = w.loop = (120.0, 80.0, 85.0, 50.0)
    w.start = (120.0, 130.0, 0.0)  # on the line at the bottom, facing right (anticlockwise lap)


def _track(w):
    # a rounded rectangle with tight corners, and a green start / finish strip across the line
    w.track = (120.0, 80.0, 100.0, 60.0, 22.0)
    w.loop = (120.0, 80.0, 100.0, 60.0)
    w.card("the finish strip", 150, 140, 4, 16, "green")
    w.start = (120.0, 140.0, 0.0)


def _obstacle(w):
    _line(w)
    w.box("the box", 120, 30, 14, 14, "brown", leaves_after_wait=3.0)


def _cards(w):
    _line(w)
    # signs beside the line, on the car's right as it drives round (anticlockwise on screen)
    w.card("red card", 219, 80, 10, 10, "red")      # stop for 3 seconds
    w.card("blue card", 21, 80, 10, 10, "blue")     # slow zone
    w.card("green card", 120, 16, 10, 10, "green")  # checkpoint


def _ball(w):
    # a red ball rolling slowly round a circle, starting just ahead of the car
    w.box("the ball", 85, 80, 10, 10, "red", round_=True, solid=False, path=(120, 80, 35, 6.0))
    w.start = (50.0, 80.0, 0.0)


def _room(w):
    w.width, w.height = 200.0, 200.0
    w.box("box 1", 70, 40, 30, 20, "brown")
    w.box("box 2", 150, 100, 20, 40, "brown")    # straight ahead of the start: 1 m from the sensor
    w.box("box 3", 60, 160, 25, 25, "orange")
    w.start = (30.0, 100.0, 0.0)


def _course(w):
    # the capstone course: the line, a stop sign, a box that moves when the car waits, a finish strip
    _line(w)
    w.card("the finish strip", 150, 130, 4, 16, "green")
    w.card("red card", 219, 80, 10, 10, "red")
    w.box("the box", 120, 30, 14, 14, "brown", leaves_after_wait=3.0)


def _floor(w):
    # an empty test floor, 3 m × 1.6 m, with a tape mark every 50 cm across the car's path
    w.width, w.height = 300.0, 160.0
    for k in range(1, 6):
        w.card(f"the {k * 50} cm mark", 30 + k * 50, 80, 1.5, 40, "black")
    w.start = (30.0, 80.0, 0.0)


CELL = 50.0  # cm: one square of a maze


def _build_maze(w, plan):
    """Walls from a picture: '+--+' and '|' (one cell = 3 characters across, 2 lines down)."""
    rows = len(plan) // 2
    cols = (len(plan[0]) - 1) // 3
    w.width, w.height = cols * CELL + 20, rows * CELL + 20
    wall = (90, 90, 90)
    for r, line in enumerate(plan):
        y = 10 + r / 2 * CELL  # the line of a horizontal wall, or the middle of a row of cells
        for k, ch in enumerate(line):
            if r % 2 == 0 and ch == "-" and k % 3 == 1:  # a wall along the top of cell k // 3
                w.box("a wall", 10 + (k // 3 + 0.5) * CELL, y, CELL + 2, 2, wall)
            elif r % 2 == 1 and ch == "|" and k % 3 == 0:  # a wall on the left of cell k // 3
                w.box("a wall", 10 + k / 3 * CELL, y, 2, CELL + 2, wall)
    return cols, rows


def _cell(c, r):
    return 10 + (c + 0.5) * CELL, 10 + (r + 0.5) * CELL


def _maze(w):
    # a wall maze, 5 × 4 squares of 50 cm: start bottom left facing up, a green mat at the exit
    _build_maze(w, [
        "+--+--+--+--+--+",
        "|        |     |",
        "+  +--+  +  +  +",
        "|  |     |  |  |",
        "+  +  +  +  +  +",
        "|  |  |     |  |",
        "+  +  +  +--+  +",
        "|     |        |",
        "+--+--+--+--+--+",
    ])
    x, y = _cell(4, 0)
    w.card("the exit mat", x, y, 30, 30, "green")
    x, y = _cell(0, 3)
    w.start = (x, y, -math.pi / 2)


def _line_maze(w):
    # a tape maze on a 50 cm grid: junctions, dead ends, and a green finish mat
    w.width, w.height = 270.0, 220.0
    g = lambda c, r: (35 + c * CELL, 185 - r * CELL)  # grid point (c, r), r = 0 at the bottom
    for (a, b) in [((0, 0), (0, 3)), ((0, 1), (2, 1)), ((1, 1), (1, 2)), ((0, 3), (3, 3)), ((2, 3), (2, 2)),
                   ((3, 3), (3, 0)), ((3, 1), (4, 1)), ((3, 0), (2, 0)), ((4, 1), (4, 3))]:
        (x0, y0), (x1, y1) = g(*a), g(*b)
        w.tapes.append((x0, y0, x1, y1))
    x, y = g(4, 3)
    w.card("the finish mat", x, y, 16, 16, "green")
    x, y = g(0, 0)
    w.start = (x, y, -math.pi / 2)


FAULTS = ("camera-dark", "camera-frozen", "sensor-zero", "left-motor-weak")

WORLDS = {"line": _line, "track": _track, "obstacle": _obstacle, "cards": _cards, "ball": _ball, "room": _room, "course": _course, "floor": _floor,
          "maze": _maze, "line-maze": _line_maze}


class _Clock:
    # A callable object, not a function: pyserial keeps time.monotonic as a class attribute.
    def __init__(self, clock, speed, start=None):
        self.clock, self.speed, self.start = clock, speed, start

    def __call__(self, *args):
        if self.start is None:  # sleep
            return self.clock(max(0, args[0]) / self.speed)
        return self.start + (self.clock() - self.start) * self.speed


def fast_forward(speed):
    """Runs the program's clock `speed` times faster (CODEAI_SIM_SPEED): many test runs, quickly."""
    if speed == 1 or isinstance(time.monotonic, _Clock):
        return
    time.sleep = _Clock(time.sleep, speed)
    for name in ("time", "monotonic", "perf_counter"):
        clock = getattr(time, name)
        setattr(time, name, _Clock(clock, speed, clock()))


def world(name=None):
    """The virtual world (made the first time: `name`, CODEAI_SIM, or "line")."""
    global _world
    if _world is None:
        fast_forward(float(os.environ.get("CODEAI_SIM_SPEED", "1")))
        _world = World(name or os.environ.get("CODEAI_SIM") or "line")
        atexit.register(_world.report)
    return _world


def active():
    return _world is not None or bool(os.environ.get("CODEAI_SIM"))


# ---- the virtual Uno ----------------------------------------------------------------------
class VirtualUno(Uno):
    """Answers like an Uno with CODE AI firmware 6, wired to the virtual car."""

    def __init__(self, port=None, timeout=None):
        name = None
        if port and ":" in str(port):
            name = str(port).split(":", 1)[1]
        self.world = world(name)
        self.world.board = self
        self.port = "virtual"
        self.version = 6
        self.messages = []
        self._count_from = {}
        self.levels, self.pwm, self.servos = {}, {}, {}
        self.analog = {}
        self._wait = 1.0
        self._guard = 0.0
        self._last = time.monotonic()
        self._tripped = False
        import threading
        self._lock = threading.Lock()

    def check_guard(self, now):
        if self._guard and not self._tripped and now - self._last >= self._guard:
            moving = any(self.pwm.get(en) for en in (11, 3))
            self._off()
            self._tripped = True
            text = f"CODEAI guard: no message for {round(self._guard * 1000)} ms, all outputs off"
            self.messages.append(text)
            if moving:
                self.world.say(f"the Uno's guard stopped the motors (no message for {round(self._guard * 1000)} ms)")

    def _off(self):
        for p in list(self.levels):
            self.levels[p] = False
        self.pwm.clear()

    def _ask_now(self, cmd, *args, wait=1.0):
        self.world.update()
        self.world.live()
        self._last = self.world.now
        self._tripped = False
        a = [int(x) for x in args]
        if cmd == "V":
            return "CODEAI 6"
        if cmd == "L":  # A0-A4: the line sensors; A5: whatever the program set
            return " ".join(str(v) for v in self.world.line_sensors() + [int(self.analog.get(19, 512))])
        if cmd == "Z":
            self._off()
            return "ok"
        if cmd == "G":
            self._guard = max(0, a[0]) / 1000
            return "ok"
        pin = a[0]
        if not 2 <= pin <= 19:
            raise UnoError("The Uno said: err pin")
        if cmd == "P":
            return "ok"
        if cmd == "D":
            self.levels[pin] = bool(a[1])
            self.pwm.pop(pin, None)
            return "ok"
        if cmd == "W":
            self.pwm[pin] = max(0, min(255, a[1]))
            self.levels[pin] = a[1] > 0
            return "ok"
        if cmd == "S":
            self.servos[pin] = a[1]
            return "ok"
        if cmd == "R":
            return "1" if self.levels.get(pin) else "0"
        if cmd == "A":
            if 14 <= pin <= 18:
                return str(self.world.line_sensors()[pin - 14])
            return str(int(self.analog.get(pin, 512)))
        if cmd == "C":  # the wheel encoders: pin 2 left, pin 8 right
            from .car import CM_PER_SLOT, ENCODERS
            rolled = int(self.world.wheel_cm[ENCODERS.index(pin)] / CM_PER_SLOT) if pin in ENCODERS else 0
            start = self._count_from.setdefault(pin, rolled)
            if a[1] == 1:
                self._count_from[pin] = rolled
            return str(rolled - start)
        if cmd == "T":
            return "ok"
        if cmd == "H":  # a DHT11: a mild room
            return "27.0" if a[1] == 0 else "60.0"
        if cmd == "U":
            if (pin, a[1]) not in ((9, 10), (12, 13)):
                return "0.0"  # the virtual car has a front sensor (9/10) and a right one (12/13)
            time.sleep(0.02)  # a real HC-SR04 reading takes up to about 25 ms
            return f"{self.world.sensor(side=(pin == 12)):.1f}"
        raise UnoError("The Uno said: err command")

    def close(self):
        self._off()

    def __repr__(self):
        return f"<virtual Uno in the {self.world.name!r} world>"


def is_virtual(port):
    port = port or os.environ.get("CODEAI_UNO") or ""
    return str(port).startswith("virtual") or (not port and bool(os.environ.get("CODEAI_SIM")))
