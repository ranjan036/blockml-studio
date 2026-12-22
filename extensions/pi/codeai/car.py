"""The robot car (Stage 4B): the Level 1-2 two-wheel car, driven by the Uno, with the Pi on top.

Wiring (the same as Stage 1B and Intermediate Robotics):
    L298N ENA / IN1 / IN2 (left motor)   -> Uno pin 11 / 6 / 7
    L298N ENB / IN3 / IN4 (right motor)  -> Uno pin 3 / 5 / 4
    HC-SR04 Trig / Echo                  -> Uno pin 9 / 10

The car turns on the Uno's guard: if the Pi sends nothing for `guard` seconds (the program
hangs, crashes or the USB cable comes out), the Uno switches the motors off by itself.
So while driving, wait with car.wait(seconds), not time.sleep(seconds).
"""
import atexit
import time

from .uno import Uno, UnoError

LEFT = (11, 6, 7)
RIGHT = (3, 5, 4)
TRIG, ECHO = 9, 10


def _clamp(speed):
    try:
        speed = float(speed)
    except (TypeError, ValueError):
        raise UnoError(f"A speed must be a number from -100 to 100, not {speed!r}") from None
    return max(-100.0, min(100.0, speed))


class Car:
    """`Car(uno)`; `uno=None` connects to the Uno itself. `guard`: seconds (0 = off, not on a robot)."""

    def __init__(self, uno=None, guard=1.0, left=LEFT, right=RIGHT, trig=TRIG, echo=ECHO):
        self.uno = uno or Uno()
        self.left_pins, self.right_pins = left, right
        self.trig, self.echo = trig, echo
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
