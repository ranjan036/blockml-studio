"""The robot car (Stage 3A/3B): the Level 1-2 two-wheel car, driven by the Uno, with the Pi on top.

Wiring (the same as Stage 1B and Intermediate Robotics):
    L298N ENA / IN1 / IN2 (left motor)   -> Uno pin 11 / 6 / 7
    L298N ENB / IN3 / IN4 (right motor)  -> Uno pin 3 / 5 / 4
    HC-SR04 Trig / Echo                  -> Uno pin 9 / 10
    2nd HC-SR04 on the right side (maze) -> Uno pin 12 / 13
    5 IR line sensors (analog out)       -> Uno A4 (left) A3 A2 (middle) A1 A0 (right), as in Level 2
    Wheel encoders (slot sensors, D0)    -> Uno pin 2 (left wheel), pin 8 (right wheel)

The car turns on the Uno's guard: if the Pi sends nothing for `guard` seconds (the program
hangs, crashes or the USB cable comes out), the Uno switches the motors off by itself.
So while driving, wait with car.wait(seconds), not time.sleep(seconds).
"""
import atexit
import time

from .uno import Uno, UnoError, pin_number

LEFT = (11, 6, 7)
RIGHT = (3, 5, 4)
TRIG, ECHO = 9, 10
SIDE_TRIG, SIDE_ECHO = 12, 13  # a second HC-SR04, on the right side, looking right
LINE = ("A4", "A3", "A2", "A1", "A0")  # left to right
ENCODERS = (2, 8)  # left, right
SLOTS = 20  # slots in the encoder disc: 20 pulses a wheel turn
WHEEL_CM = 20.4  # a 65 mm TT wheel rolls 20.4 cm a turn
CM_PER_SLOT = WHEEL_CM / SLOTS


def _clamp(speed):
    try:
        speed = float(speed)
    except (TypeError, ValueError):
        raise UnoError(f"A speed must be a number from -100 to 100, not {speed!r}") from None
    return max(-100.0, min(100.0, speed))


class Car:
    """`Car(uno)`; `uno=None` connects to the Uno itself. `guard`: seconds (0 = off, not on a robot)."""

    def __init__(self, uno=None, guard=1.0, left=LEFT, right=RIGHT, trig=TRIG, echo=ECHO, line=LINE, encoders=ENCODERS):
        self.uno = uno or Uno()
        self.left_pins, self.right_pins = left, right
        self.trig, self.echo = trig, echo
        self.line_pins, self.encoders = tuple(line), tuple(encoders)
        self.left_speed = self.right_speed = 0.0
        if guard:
            if self.uno.version < 4:
                raise UnoError(f"This Uno has CODE AI firmware {self.uno.version}; the car needs firmware 4 for its safety guard. "
                               "Open BlockML Studio, add the Arduino blocks, connect the Uno and press 'Prepare board' once.")
            self.uno._ask("G", int(guard * 1000))
        self.guard = guard
        self.stop()
        atexit.register(self._park)

    def _motor(self, pins, speed):
        en, in1, in2 = pins
        speed = _clamp(speed)
        self.uno.digital_write(in1, speed > 0)
        self.uno.digital_write(in2, speed < 0)
        self.uno.analog_write(en, round(abs(speed) * 2.55))
        return speed

    def drive(self, left, right):
        """Each wheel's speed in percent: 100 full forward, -100 full backward, 0 stop."""
        self.left_speed = self._motor(self.left_pins, left)
        self.right_speed = self._motor(self.right_pins, right)

    def forward(self, speed=60):
        self.drive(speed, speed)

    def backward(self, speed=60):
        self.drive(-speed, -speed)

    def spin_left(self, speed=50):
        self.drive(-speed, speed)

    def spin_right(self, speed=50):
        self.drive(speed, -speed)

    def stop(self):
        self.drive(0, 0)

    def wait(self, seconds):
        """Wait while the car keeps doing what it does, telling the guard all is well.
        (time.sleep() while driving lets the guard stop the car: on purpose, it looks like a freeze.)"""
        end = time.monotonic() + seconds
        while True:
            left = end - time.monotonic()
            if left <= 0:
                return
            time.sleep(min(0.1, left))
            if self.guard:
                self.keep_alive()

    def keep_alive(self):
        """Tell the guard all is well, without changing anything (for long thinking)."""
        self.uno._ask("V")

    def distance_cm(self):
        """The HC-SR04 at the front: centimetres, or 0 when no echo came back."""
        return self.uno.distance_cm(self.trig, self.echo)

    def line(self):
        """The five IR line sensors, left to right: 0-1023 each, higher = darker (on the tape)."""
        if self.uno.version >= 6:
            values = self.uno.analog_all()  # one message for all five: a faster loop
            return [values[pin_number(p) - 14] for p in self.line_pins]
        return [self.uno.analog_read(p) for p in self.line_pins]

    def counts(self, reset=False):
        """(left, right): encoder slots counted since the first call, or since reset=True.
        One slot is CM_PER_SLOT (about 1 cm) of wheel travel. Needs firmware 6."""
        left = self.uno.count(self.encoders[0], reset)
        right = self.uno.count(self.encoders[1], reset)
        return left, right

    def right_distance_cm(self):
        """A second HC-SR04 on the right side (pins 12 / 13): cm to the wall, 0 = no echo."""
        return self.uno.distance_cm(SIDE_TRIG, SIDE_ECHO)

    def _park(self):
        try:
            self.stop()
            if self.guard:
                self.uno._ask("G", 0)
        except Exception:
            pass

    def close(self):
        self._park()
        self.uno.close()

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        self.close()

    def __repr__(self):
        return f"<Car left {self.left_speed:+.0f}% right {self.right_speed:+.0f}%>"
