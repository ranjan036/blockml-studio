"""Runs a Raspberry Pi lesson program on a computer, with pretend hardware, for the tests.

    python run_program.py program.py spec.json

spec.json: {"setup": python code run before the program (make special mock pins, fake parts),
            "driver": python code run in a thread while the program runs (press buttons,
                      move sensors, read pins, call web pages), "speed": time runs this many
                      times faster for sleep() and the clocks}

The GPIO pins are gpiozero's mock pins (GPIOZERO_PIN_FACTORY=mock, PWM-capable), the Uno is
the simulated board (CODEAI_UNO, CODEAI_UNO_CONTROL), the camera reads practice photos
(CODEAI_CAMERA_FILES). Helpers for setup and driver code:
    pin(n)            a mock pin: .state, .drive_high(), .drive_low()
    press(n), release(n)   a button wired from pin n to GND (gpiozero's default)
    wait(s)           wait s seconds of program time
    uno(**msg)        the simulated Uno: uno(analog=[14, 600]), uno(input=[2, 0]), uno(cm=25)
                      returns {"levels": [...], "pulses": {...}}
    get(path), post(path, data)   a web request to the program's Flask app: (status, text)
    say(*args)        prints "DRIVER: ..." (the test looks for it)
    ultrasonic(trigger, echo, cm)   an HC-SR04 on two GPIO pins (call in setup); set_cm(cm) later
    cpu_temp(c)       what gpiozero's CPUTemperature reads (call in setup, again to change it)
    watch(*pins)      at the end, print every state each pin had: "PIN 17: 0 1 0 1 ..." 
    end()             stops the program (as Ctrl+C would) and ends the run
The run ends when the program ends, when end() is called, or when the camera runs out of
practice photos (CODEAI_CAMERA_LIMIT).
"""
import _thread
import json
import os
import runpy
import signal
import socket
import sys
import threading
import time
import traceback

program, spec_file = sys.argv[1], sys.argv[2]
spec = json.load(open(spec_file, encoding="utf-8"))
SPEED = float(spec.get("speed", 1))

# ---- program time runs SPEED times faster -------------------------------------------------
_sleep, _time, _mono, _perf = time.sleep, time.time, time.monotonic, time.perf_counter
_t0, _m0, _p0 = _time(), _mono(), _perf()
class _Clock:
    """A callable object, not a function: libraries keep time.monotonic as a class attribute
    (pyserial), where a function (or, in Python 3.14, a partial) would become a method."""
    def __init__(self, clock, start=None):
        self.clock, self.start = clock, start

    def __call__(self, *args):
        if self.start is None:  # sleep
            return _sleep(max(0, args[0]) / SPEED)
        return self.start + (self.clock() - self.start) * SPEED

if SPEED != 1:
    time.sleep = _Clock(_sleep)
    time.time = _Clock(_time, _t0)
    time.monotonic = _Clock(_mono, _m0)
    time.perf_counter = _Clock(_perf, _p0)

# signal.pause() does not exist on Windows; gpiozero programs end with it.
def _pause():
    while True:
        _sleep(0.02)
signal.pause = _pause

# Flask: serve on the test's port, in the background-friendly way.
WEB_PORT = int(os.environ.get("CODEAI_WEB_PORT", "0") or 0)
try:
    import flask
    _run = flask.Flask.run
    def _test_run(self, host=None, port=None, debug=None, **kw):
        kw.pop("use_reloader", None)
        return _run(self, host="127.0.0.1", port=WEB_PORT or port, debug=False, use_reloader=False, threaded=True)
    flask.Flask.run = _test_run
except ImportError:
    pass

# ---- helpers ---------------------------------------------------------------------------------
from gpiozero import Device  # noqa: E402
from gpiozero.pins.mock import MockFactory, MockPWMPin, MockTriggerPin  # noqa: E402
Device.pin_factory = MockFactory(pin_class=MockPWMPin)  # every pin can do PWM (LEDs, servos)


class _PWMTriggerPin(MockTriggerPin, MockPWMPin):
    """A trigger pin the factory accepts when every pin is a PWM pin."""

def pin(n):
    return Device.pin_factory.pin(n)

def _event(drive):
    # With mock pins the program's event function runs here, in the driver's thread. On a Pi
    # it runs in gpiozero's thread, where an error is printed and the program carries on.
    try:
        drive()
    except Exception:
        print("Exception in an event (as gpiozero's thread would print it):", file=sys.stderr)
        traceback.print_exc()

def press(n):
    _event(pin(n).drive_low)

def release(n):
    _event(pin(n).drive_high)

def wait(s):
    _sleep(s / SPEED)

_control = None
def uno(**msg):
    global _control
    if _control is None:
        host, port = "127.0.0.1", int(os.environ["CODEAI_UNO_CONTROL"])
        _control = socket.create_connection((host, port)).makefile("rw", encoding="utf-8", newline="\n")
    _control.write(json.dumps(msg) + "\n")
    _control.flush()
    return json.loads(_control.readline())

def _request(method, path, data=None):
    import urllib.request
    import urllib.parse
    body = urllib.parse.urlencode(data).encode() if data is not None else None
    for _ in range(100):
        try:
            with urllib.request.urlopen(urllib.request.Request(f"http://127.0.0.1:{WEB_PORT}{path}", data=body, method=method), timeout=5) as r:
                return r.status, r.read().decode("utf-8", "replace")
        except urllib.error.HTTPError as e:
            return e.code, e.read().decode("utf-8", "replace")
        except OSError:
            _sleep(0.1)  # not serving yet
    raise RuntimeError(f"the web page {path} never answered")

def get(path):
    return _request("GET", path)

def post(path, data):
    return _request("POST", path, data)

_sonar = {}
def ultrasonic(trigger, echo, cm):
    _sonar["pin"] = Device.pin_factory.pin(trigger, pin_class=_PWMTriggerPin, echo_pin=Device.pin_factory.pin(echo), echo_time=cm * 2 / 34300)

def set_cm(cm):
    _sonar["pin"].echo_time = cm * 2 / 34300

_temp_file = os.path.join(os.getcwd(), "cpu-temp.txt")
def cpu_temp(c):
    with open(_temp_file, "w") as f:
        f.write(str(int(c * 1000)))
    import gpiozero
    if not getattr(gpiozero.CPUTemperature, "_faked", False):
        original = gpiozero.CPUTemperature.__init__
        def init(self, sensor_file=None, **kw):
            original(self, sensor_file=_temp_file, **kw)
        gpiozero.CPUTemperature.__init__ = init
        gpiozero.CPUTemperature._faked = True

_watched = []
def watch(*pins):
    _watched.extend(pins)

def _report():
    sim = sys.modules.get("codeai.sim")  # the virtual world's summary (its atexit does not run: os._exit)
    if sim is not None and sim._world is not None:
        try:
            sim._world.report()
        except Exception:
            traceback.print_exc()
    for n in _watched:
        states = [s.state for s in pin(n).states]
        text = " ".join(("1" if v else "0") if isinstance(v, bool) else f"{v:g}" for v in states)
        print(f"PIN {n}: {text}", flush=True)

def say(*args):
    print("DRIVER:", *args, flush=True)

_ended = threading.Event()
def end():
    _ended.set()
    _thread.interrupt_main()
    # On Windows, Ctrl+C cannot interrupt a thread wait (button.wait_for_press(), a sensor's
    # first reading); on the Pi it can. Give the main thread 2 s, then end the run here.
    _sleep(2)
    print("[stopped]", flush=True)
    _report()
    sys.stdout.flush()
    os._exit(0)

def world():
    """The virtual world (codeai.sim), to move things in it from the driver."""
    from codeai import sim
    return sim.world()

helpers = dict(world=world, pin=pin, press=press, release=release, wait=wait, uno=uno, get=get, post=post, say=say, end=end, time=time,
               ultrasonic=ultrasonic, set_cm=set_cm, cpu_temp=cpu_temp, watch=watch)

# input(): answers from spec["inputs"], echoed after the question as Thonny shows them.
_answers = list(spec.get("inputs") or [])
def _input(prompt=""):
    if not _answers:
        raise EOFError("the program asked for more input than the test gives")
    answer = _answers.pop(0)
    print(str(prompt) + answer, flush=True)
    return answer
import builtins  # noqa: E402
builtins.input = _input

# ---- run ------------------------------------------------------------------------------------
if spec.get("setup"):
    exec(spec["setup"], dict(helpers))

def _drive():
    try:
        exec(spec["driver"], dict(helpers))
    except Exception:
        print("DRIVER FAILED:", file=sys.stderr)
        traceback.print_exc()
        os._exit(3)

if spec.get("driver"):
    threading.Thread(target=_drive, daemon=True).start()

sys.argv = [program]
code = 0
try:
    sys.path.insert(0, os.path.dirname(os.path.abspath(program)))  # as "python program.py" does: import files next to it
    runpy.run_path(program, run_name="__main__")
except KeyboardInterrupt:
    if not _ended.is_set():
        raise
    print("[stopped]", flush=True)
except SystemExit as e:
    code = e.code if isinstance(e.code, int) else (0 if e.code is None else 1)
    if e.code not in (None, 0):
        print(e.code, file=sys.stderr)
except BaseException:
    traceback.print_exc()
    code = 1
_report()
sys.stdout.flush()
os._exit(code)  # do not wait for gpiozero's or Flask's threads
