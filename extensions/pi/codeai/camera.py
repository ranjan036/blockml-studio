"""The camera: the Raspberry Pi camera module (Picamera2), or else a USB webcam (OpenCV).

    from codeai import Camera
    cam = Camera()
    frame = cam.read()          # a picture: a NumPy array, height x width x 3 (blue, green, red)
    cam.photo("me.jpg")         # save a photo

Practice without a camera: set CODEAI_CAMERA_FILES to photos (or a folder of photos),
separated by the path separator; read() then gives those photos in turn.
"""
import os
import time
from pathlib import Path

import cv2

IMAGE_TYPES = {".jpg", ".jpeg", ".png", ".bmp"}


class CameraError(Exception):
    pass


def _photo_files(spec):
    files = []
    for part in spec.split(os.pathsep):
        p = Path(part)
        if p.is_dir():
            files += sorted(f for f in p.iterdir() if f.suffix.lower() in IMAGE_TYPES)
        elif p.is_file():
            files.append(p)
    if not files:
        raise CameraError(f"CODEAI_CAMERA_FILES has no photos: {spec}")
    return files


class Camera:
    """`width` x `height` pictures. `source`: "pi", "usb", a webcam number, or None (Pi camera if
    there is one, else the first webcam)."""

    def __init__(self, width=640, height=480, source=None):
        self.width, self.height = width, height
        self.kind = None
        self._pi = self._cap = self._files = None
        self.frames = 0
        self._world = None
        from . import sim
        if source == "virtual" or (source is None and sim.active()):
            self._world = sim.world()
            self._limit = int(os.environ.get("CODEAI_CAMERA_LIMIT", "0"))
            self._next = 0.0
            self.kind = f"virtual car camera ({self._world.name} world)"
            return
        files = os.environ.get("CODEAI_CAMERA_FILES")
        if files:
            self._files = _photo_files(files)
            self._limit = int(os.environ.get("CODEAI_CAMERA_LIMIT", "0"))
            self.kind = "practice photos"
            return
        if source in (None, "pi"):
            try:
                from picamera2 import Picamera2
                if Picamera2.global_camera_info():
                    self._pi = Picamera2()
                    # "RGB888" gives the bytes in blue-green-red order: what OpenCV expects.
                    self._pi.configure(self._pi.create_video_configuration(main={"size": (width, height), "format": "RGB888"}))
                    self._pi.start()
                    time.sleep(1)  # let the exposure settle
                    self.kind = "Raspberry Pi camera"
                    return
            except ImportError:
                pass
            if source == "pi":
                raise CameraError("No Raspberry Pi camera found. Switch the Pi off, check that the ribbon cable is pushed fully into both connectors the right way round (see the Camera lesson), then switch it on again.")
        index = source if isinstance(source, int) else 0
        self._cap = cv2.VideoCapture(index)
        if not self._cap.isOpened():
            raise CameraError("No camera found. Connect the Raspberry Pi camera (or a USB webcam) and run the program again.")
        self._cap.set(cv2.CAP_PROP_FRAME_WIDTH, width)
        self._cap.set(cv2.CAP_PROP_FRAME_HEIGHT, height)
        self.kind = "webcam"

    def read(self):
        """The next picture (BGR, as OpenCV uses)."""
        self.frames += 1
        if self._world is not None:
            if self._limit and self.frames > self._limit:
                raise SystemExit(0)  # tests: enough pictures
            now = time.monotonic()  # like a real camera: 30 pictures a second at most
            if now < self._next:
                time.sleep(self._next - now)
            self._next = max(now, self._next) + 1 / 30
            frame = self._world.camera(self.width, self.height)
            self._world.live()
            return frame
        if self._files is not None:
            if self._limit and self.frames > self._limit:
                raise SystemExit(0)  # tests: the practice photos have run out
            frame = cv2.imread(str(self._files[(self.frames - 1) % len(self._files)]))
            return cv2.resize(frame, (self.width, self.height))
        if self._pi is not None:
            return self._pi.capture_array()
        ok, frame = self._cap.read()
        if not ok:
            raise CameraError("The camera stopped sending pictures. Check its cable.")
        return frame

    def photo(self, filename=None, frame=None):
        """Saves a photo (a new one, or `frame`) and returns its file name."""
        if frame is None:
            frame = self.read()
        if filename is None:
            filename = time.strftime("photo-%Y%m%d-%H%M%S.jpg")
        Path(filename).parent.mkdir(parents=True, exist_ok=True)
        cv2.imwrite(str(filename), frame)
        return str(filename)

    def close(self):
        if self._pi is not None:
            self._pi.stop()
            self._pi.close()
            self._pi = None
        if self._cap is not None:
            self._cap.release()
            self._cap = None

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        self.close()

    def __repr__(self):
        return f"<Camera: {self.kind}, {self.width}x{self.height}>"
