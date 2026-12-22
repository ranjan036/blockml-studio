"""A window for pictures.

    key = show(frame)       # shows the picture; returns the key pressed ("" if none)
    if key == "q": break

With no screen (an SSH session, or a test), show() saves the picture to
~/codeai/last-picture.jpg instead, and returns "".
"""
import os
from pathlib import Path

import cv2

_windows = set()


def _has_screen():
    if os.environ.get("CODEAI_NO_WINDOW"):
        return False
    if os.name == "nt" or os.environ.get("DISPLAY") or os.environ.get("WAYLAND_DISPLAY"):
        return True
    return False


def show(frame, title="CODE AI", wait_ms=1):
    """Shows `frame` and waits `wait_ms` milliseconds for a key (0 = wait for any key)."""
    if not _has_screen():
        out = Path(os.environ.get("CODEAI_HOME", Path.home() / "codeai")) / "last-picture.jpg"
        out.parent.mkdir(parents=True, exist_ok=True)
        cv2.imwrite(str(out), frame)
        return ""
    cv2.imshow(title, frame)
    _windows.add(title)
    key = cv2.waitKey(wait_ms) & 0xFF
    if title in _windows and cv2.getWindowProperty(title, cv2.WND_PROP_VISIBLE) < 1:
        _windows.discard(title)
        return "q"  # the window was closed: treat it like pressing q
    return chr(key) if key != 255 else ""


def close_windows():
    if _windows:
        cv2.destroyAllWindows()
        _windows.clear()
