"""python -m codeai : checks the CODE AI set-up on this Raspberry Pi and says what to fix."""
import importlib
import importlib.metadata
import os
import platform
import sys
import time

OK, NO, MAYBE = "  ok  ", "  NO  ", "  --  "


def line(mark, what, more=""):
    print(f"[{mark}] {what}{(': ' + more) if more else ''}")


def main():
    from . import __version__
    print(f"CODE AI toolkit {__version__} on {platform.node()} ({platform.machine()}), Python {platform.python_version()}")
    model = ""
    try:
        model = open("/proc/device-tree/model", encoding="utf-8").read().strip("\0\n")
    except OSError:
        pass
    line(OK if "Raspberry Pi" in model else MAYBE, "Computer", model or "not a Raspberry Pi (fine for practice)")
    problems = 0

    for mod, why in [("numpy", "numbers"), ("cv2", "camera pictures and AI models"), ("gpiozero", "GPIO pins"),
                     ("serial", "talking to the Uno"), ("flask", "web pages"), ("matplotlib", "charts"),
                     ("pandas", "tables"), ("sklearn", "your own models")]:
        try:
            importlib.import_module(mod)
            dist = {"cv2": "opencv-python", "serial": "pyserial", "sklearn": "scikit-learn"}.get(mod, mod)
            try:
                version = importlib.metadata.version(dist)
            except importlib.metadata.PackageNotFoundError:
                version = getattr(sys.modules[mod], "__version__", "")
            line(OK, f"{mod} {version}".strip(), why)
        except ImportError:
            line(NO, mod, f"missing ({why}): run the CODE AI setup again")
            problems += 1

    try:
        from .vision import FaceFinder, ObjectFinder, ImageFeatures
        import numpy as np
        picture = np.zeros((480, 640, 3), np.uint8)
        for name, make in [("face model", FaceFinder), ("object model", ObjectFinder), ("image features model", ImageFeatures)]:
            t = time.perf_counter()
            finder = make()
            (finder.of if name.startswith("image") else finder.find)(picture)
            line(OK, name, f"loads and runs ({time.perf_counter() - t:.1f} s)")
    except Exception as e:  # noqa: BLE001
        line(NO, "AI models", str(e))
        problems += 1

    try:
        from .camera import Camera
        with Camera() as cam:
            frame = cam.read()
            line(OK, "camera", f"{cam.kind}, {frame.shape[1]}x{frame.shape[0]}")
    except Exception as e:  # noqa: BLE001
        line(MAYBE, "camera", str(e))

    try:
        from .uno import Uno
        with Uno() as uno:
            line(OK, "Arduino Uno", f"{uno.port}, CODE AI firmware {uno.version}")
    except Exception as e:  # noqa: BLE001
        line(MAYBE, "Arduino Uno", str(e))

    if os.path.exists("/dev/gpiomem0") or os.path.exists("/dev/gpiomem"):
        try:
            from gpiozero import Device, LED
            led = LED(17)
            led.close()
            line(OK, "GPIO pins", f"gpiozero uses {type(Device.pin_factory).__name__}")
        except Exception as e:  # noqa: BLE001
            line(NO, "GPIO pins", str(e))
            problems += 1
    else:
        line(MAYBE, "GPIO pins", "this computer has none (a Raspberry Pi does)")

    print()
    print("All set: happy making!" if not problems else f"{problems} problem(s): fix the NO lines (the setup can be run again safely).")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
