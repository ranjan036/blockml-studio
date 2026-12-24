"""An Arduino Uno with the CODE AI firmware, driven from Python over USB.

The firmware is the one BlockML Studio installs with "Prepare board" (firmware/codeai-board):
one line per command, one line per answer, 115200 baud.

    from codeai import Uno
    uno = Uno()                       # finds the board on USB
    light = uno.analog_read("A0")     # 0-1023
    uno.digital_write(8, 1)           # LED on pin 8 on
    uno.servo(9, 90)                  # servo on pin 9 to 90 degrees
"""
import os
import threading
import time

ANALOG = {f"A{i}": 14 + i for i in range(6)}


class UnoError(Exception):
    """Something went wrong talking to the Uno. The message says what to try."""


def pin_number(pin):
    """2-13, or "A0"-"A5" (also 14-19)."""
    if isinstance(pin, str):
        name = pin.strip().upper()
        if name in ANALOG:
            return ANALOG[name]
        if name.isdigit():
            pin = int(name)
        else:
            raise UnoError(f"Unknown pin {pin!r}: use 2-13 or 'A0'-'A5'")
    pin = int(pin)
    if pin in (0, 1):
        raise UnoError("Pins 0 and 1 carry the USB messages: use pins 2-13 or A0-A5")
    if not 2 <= pin <= 19:
        raise UnoError(f"There is no pin {pin} on the Uno: use 2-13 or 'A0'-'A5'")
    return pin


def find_port():
    """The serial port of the first Arduino-like board on USB."""
    from serial.tools import list_ports
    ports = list(list_ports.comports())
    known = {0x2341, 0x2A03, 0x1A86, 0x0403, 0x10C4}  # Arduino, Arduino.org, CH340, FTDI, CP210x
    for p in ports:
        if p.vid in known:
            return p.device
    for p in ports:
        if "ttyACM" in p.device or "ttyUSB" in p.device:
            return p.device
    raise UnoError("No Arduino found on USB. Plug in the Uno (a data cable, not a charging-only cable) and run the program again.")


class Uno:
    """An Arduino Uno with the CODE AI firmware.

    `port`: "/dev/ttyUSB0", "COM5" ... or None to find it. The environment variable
    CODEAI_UNO can name it too (also a pyserial URL such as socket://host:port).
    "virtual" (or "virtual:room" ...) is the virtual car in sim.py, for practice at home.
    `timeout`: seconds to wait for the board to start (CODEAI_UNO_TIMEOUT, default 3).
    """

    def __new__(cls, port=None, timeout=None):
        # Uno("virtual"), Uno("virtual:room") or CODEAI_SIM: the virtual car (sim.py)
        if cls is Uno:
            from . import sim
            if sim.is_virtual(port):
                return object.__new__(sim.VirtualUno)
        return object.__new__(cls)

    def __init__(self, port=None, timeout=None):
        if timeout is None:
            timeout = float(os.environ.get("CODEAI_UNO_TIMEOUT") or 3.0)
        self._wait = max(1.0, timeout / 3)  # for each answer
        try:
            import serial
        except ImportError:
            raise UnoError("pyserial is missing: run the CODE AI setup again (it installs it)") from None
        self.port = port or os.environ.get("CODEAI_UNO") or find_port()
        try:
            self._serial = serial.serial_for_url(self.port, baudrate=115200, timeout=0.05)
        except serial.SerialException as e:
            raise UnoError(f"Could not open {self.port}: {e}. Is another program (Studio, the Arduino IDE, Thonny's plotter) using it? Close it and try again.") from None
        self._buffer = b""
        self._id = 0
        self._lock = threading.Lock()  # events (a button) and the main loop may ask at once
        self.messages = []  # lines from the board that are not answers
        self.version = self._hello(timeout)

    # ---- talking -------------------------------------------------------------------------
    def _line(self, deadline):
        while time.monotonic() < deadline:
            nl = self._buffer.find(b"\n")
            if nl >= 0:
                line, self._buffer = self._buffer[:nl], self._buffer[nl + 1:]
                return line.decode("ascii", "replace").strip()
            chunk = self._serial.read(max(1, self._serial.in_waiting))  # returns as soon as a byte comes
            if chunk:
                self._buffer += chunk
        return None

    def _hello(self, timeout):
        # Opening the port restarts the Uno: its bootloader waits about 1.5 s, then the
        # firmware says "CODEAI 5 ready". Ask anyway in case the board did not restart.
        deadline = time.monotonic() + timeout
        heard = False
        while time.monotonic() < deadline:
            line = self._line(min(deadline, time.monotonic() + 0.25))
            heard = heard or bool(line)
            if line and line.startswith("CODEAI") and "ready" in line:
                break
        try:
            answer = self._ask("V", wait=self._wait)
        except UnoError:
            answer = ""
        if not answer.startswith("CODEAI"):
            self._serial.close()
            if not heard and not answer and not self.messages:
                raise UnoError(f"The board on {self.port} did not answer. Check it is an Arduino Uno and the USB cable carries data; unplug it, plug it in again and restart the program.")
            raise UnoError("The Uno answered, but it does not have the CODE AI firmware. Open BlockML Studio, add the Arduino blocks, connect and press 'Prepare board' once.")
        return int(answer.split()[1])

    def _ask(self, cmd, *args, wait=None):
        wait = wait or self._wait
        with self._lock:
            return self._ask_now(cmd, *args, wait=wait)

    def _ask_now(self, cmd, *args, wait=1.0):
        self._id = self._id % 9999 + 1
        my = str(self._id)
        self._serial.write(f"{my} {cmd} {' '.join(str(int(a)) for a in args)}".strip().encode() + b"\n")
        deadline = time.monotonic() + wait
        while True:
            line = self._line(deadline)
            if line is None:
                raise UnoError("The Uno did not answer. Check the USB cable; if it still fails, unplug the Uno, plug it in again and restart the program.")
            head, _, value = line.partition(" ")
            if head == my:
                if value.startswith("err"):
                    raise UnoError(f"The Uno said: {value}")
                return value
            if line:
                self.messages.append(line)

    # ---- pins ----------------------------------------------------------------------------
    def digital_write(self, pin, value):
        """Pin HIGH (1, True) or LOW (0, False)."""
        self._ask("D", pin_number(pin), 1 if value else 0)

    def digital_read(self, pin, pullup=False):
        """1 or 0. `pullup=True` for a button wired between the pin and GND (pressed = 0)."""
        pin = pin_number(pin)
        self._ask("P", pin, 2 if pullup else 0)
        return int(self._ask("R", pin))

    def analog_read(self, pin):
        """0-1023 from A0-A5 (0 V to 5 V)."""
        pin = pin_number(pin)
        if pin < 14:
            raise UnoError("analog_read needs an analog pin: 'A0'-'A5'")
        return int(self._ask("A", pin))

    def analog_write(self, pin, value):
        """PWM 0-255 on pins 3, 5, 6, 9, 10, 11 (LED brightness, motor speed)."""
        self._ask("W", pin_number(pin), max(0, min(255, round(value))))

    def servo(self, pin, angle):
        """A servo to 0-180 degrees."""
        self._ask("S", pin_number(pin), max(0, min(180, round(angle))))

    def tone(self, pin, hz):
        """A buzzer plays a note (31-20000 Hz) until no_tone()."""
        self._ask("T", pin_number(pin), max(31, min(20000, round(hz))))

    def no_tone(self, pin):
        self._ask("T", pin_number(pin), 0)

    def distance_cm(self, trig, echo):
        """An HC-SR04 ultrasonic sensor: distance in cm (0 = no echo)."""
        return float(self._ask("U", pin_number(trig), pin_number(echo), wait=max(1.5, self._wait)))

    def dht(self, pin):
        """A DHT11 on `pin`: (temperature in °C, humidity in %). (0.0, 0.0) means the sensor
        did not answer: check its data pin, 5V and GND. Needs CODE AI firmware 5."""
        if self.version < 5:
            raise UnoError(f"This Uno has CODE AI firmware {self.version}; the DHT11 needs firmware 5. "
                           "Press Prepare board in BlockML Studio once.")
        p = pin_number(pin)
        return float(self._ask("H", p, 0, wait=max(1.0, self._wait))), float(self._ask("H", p, 1, wait=max(1.0, self._wait)))

    def count(self, pin, reset=False):
        """Pulses counted on `pin` (a wheel encoder's slots). The first call starts counting
        at 0; `reset=True` answers, then starts again from 0. Up to 4 pins. Needs firmware 6."""
        self._need(6, "Counting pulses (wheel encoders)")
        return int(self._ask("C", pin_number(pin), 1 if reset else 0))

    def analog_all(self):
        """A0-A5 in one message: six numbers 0-1023 (a line-sensor array). Needs firmware 6."""
        self._need(6, "Reading all six analog pins at once")
        return [int(v) for v in self._ask("L").split()]

    def _need(self, version, what):
        if self.version < version:
            raise UnoError(f"{what} needs CODE AI firmware {version}; this Uno has firmware {self.version}. "
                           "Open BlockML Studio, add the Arduino blocks, connect the Uno and press 'Prepare board' once.")

    def all_off(self):
        """Every output LOW, every buzzer quiet."""
        self._ask("Z")

    # ---- the end -------------------------------------------------------------------------
    def close(self):
        if self._serial.is_open:
            try:
                self.all_off()
            except Exception:
                pass
            self._serial.close()

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        self.close()

    def __repr__(self):
        return f"<Uno on {self.port}, CODE AI firmware {self.version}>"
