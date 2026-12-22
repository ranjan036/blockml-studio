"""CODE AI toolkit for the Raspberry Pi (CODE AI Level 4). Part of BlockML Studio, GPL-3.0.

    from codeai import Uno, Camera, FaceFinder, ObjectFinder, ImageFeatures, show

Uno            an Arduino Uno with the CODE AI firmware, on USB (Studio's "Prepare board")
Camera         the Raspberry Pi camera, or a USB webcam (also on a laptop)
FaceFinder     finds faces in a photo (YuNet, on the device)
ObjectFinder   finds 80 kinds of everyday things (NanoDet, on the device)
ImageFeatures  1280 numbers that describe a photo, and ImageNet guesses (MobileNetV2)
show           shows a picture in a window and returns the key pressed

Check the set-up with:  python -m codeai
"""

__version__ = "1.0"

from .uno import Uno, UnoError  # noqa: E402  (no OpenCV needed for the Uno)

_LAZY = {
    "Camera": "camera", "FaceFinder": "vision", "ObjectFinder": "vision", "ImageFeatures": "vision",
    "Face": "vision", "Thing": "vision", "draw_box": "vision", "draw_text": "vision",
    "show": "screen", "close_windows": "screen",
}


def __getattr__(name):
    # OpenCV loads only when a program uses the camera or the vision models.
    if name in _LAZY:
        import importlib
        return getattr(importlib.import_module(f".{_LAZY[name]}", __name__), name)
    raise AttributeError(f"module 'codeai' has no attribute {name!r}")


__all__ = ["Uno", "UnoError", *_LAZY]
