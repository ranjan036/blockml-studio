"""AI that runs on the Raspberry Pi itself: no internet, nothing leaves the device.

    FaceFinder().find(frame)      -> faces:  .x .y .w .h .score
    ObjectFinder().find(frame)    -> things: .label .score .x .y .w .h
    ImageFeatures().of(frame)     -> 1280 numbers that describe the picture
    ImageFeatures().guess(frame)  -> [("banana", 0.93), ...]  (ImageNet's 1000 kinds)

The models come from the OpenCV Model Zoo and run with OpenCV's dnn module:
YuNet (MIT licence), NanoDet-Plus (Apache-2.0), MobileNetV2 (Apache-2.0).
"""
import os
from dataclasses import dataclass
from pathlib import Path

import cv2
import numpy as np

FACE_MODEL = "face_detection_yunet_2023mar.onnx"
OBJECT_MODEL = "object_detection_nanodet_2022nov.onnx"
FEATURE_MODEL = "mobilenetv2-features.onnx"
IMAGENET_LABELS = "imagenet-labels.txt"

COCO = ("person", "bicycle", "car", "motorcycle", "airplane", "bus", "train", "truck", "boat", "traffic light",
        "fire hydrant", "stop sign", "parking meter", "bench", "bird", "cat", "dog", "horse", "sheep", "cow",
        "elephant", "bear", "zebra", "giraffe", "backpack", "umbrella", "handbag", "tie", "suitcase", "frisbee",
        "skis", "snowboard", "sports ball", "kite", "baseball bat", "baseball glove", "skateboard", "surfboard",
        "tennis racket", "bottle", "wine glass", "cup", "fork", "knife", "spoon", "bowl", "banana", "apple",
        "sandwich", "orange", "broccoli", "carrot", "hot dog", "pizza", "donut", "cake", "chair", "couch",
        "potted plant", "bed", "dining table", "toilet", "tv", "laptop", "mouse", "remote", "keyboard",
        "cell phone", "microwave", "oven", "toaster", "sink", "refrigerator", "book", "clock", "vase",
        "scissors", "teddy bear", "hair drier", "toothbrush")


def model_path(name):
    """Where a model file is: $CODEAI_MODELS, ~/codeai/models, or next to this package."""
    places = [os.environ.get("CODEAI_MODELS"), Path.home() / "codeai" / "models", Path(__file__).resolve().parent.parent / "models"]
    for place in places:
        if place and (Path(place) / name).is_file():
            return str(Path(place) / name)
    raise FileNotFoundError(f"The model {name} is missing. Run the CODE AI setup again: it downloads the models into ~/codeai/models")


@dataclass
class Face:
    x: int
    y: int
    w: int
    h: int
    score: float
    points: list  # right eye, left eye, nose tip, right and left corner of the mouth: (x, y)

    @property
    def centre(self):
        return (self.x + self.w // 2, self.y + self.h // 2)


@dataclass
class Thing:
    label: str
    score: float
    x: int
    y: int
    w: int
    h: int

    @property
    def centre(self):
        return (self.x + self.w // 2, self.y + self.h // 2)


class FaceFinder:
    """Finds faces (not whose face: it cannot recognise people)."""

    def __init__(self, min_score=0.7):
        self.min_score = min_score
        self._net = cv2.FaceDetectorYN.create(model_path(FACE_MODEL), "", (320, 320), min_score, 0.3, 50)

    def find(self, frame):
        h, w = frame.shape[:2]
        self._net.setInputSize((w, h))
        self._net.setScoreThreshold(self.min_score)
        _, found = self._net.detect(frame)
        faces = []
        for f in (found if found is not None else []):
            x, y, fw, fh = (int(round(v)) for v in f[:4])
            points = [(int(round(f[4 + 2 * i])), int(round(f[5 + 2 * i]))) for i in range(5)]
            faces.append(Face(max(0, x), max(0, y), fw, fh, round(float(f[14]), 2), points))
        return sorted(faces, key=lambda f: -f.score)


class ObjectFinder:
    """Finds the 80 kinds of everyday things in the COCO data set (person, cup, dog ...)."""
    SIZE = 416
    STRIDES = (8, 16, 32, 64)

    def __init__(self, min_score=0.4, overlap=0.6):
        self.min_score = min_score
        self.overlap = overlap
        self.labels = COCO
        self._net = cv2.dnn.readNet(model_path(OBJECT_MODEL))
        self._mean = np.array([103.53, 116.28, 123.675], dtype=np.float32)
        self._std = np.array([57.375, 57.12, 58.395], dtype=np.float32)
        self._anchors = []
        for s in self.STRIDES:
            n = self.SIZE // s
            ys, xs = np.mgrid[0:n, 0:n]
            self._anchors.append(np.column_stack((xs.ravel() * s + 0.5 * (s - 1), ys.ravel() * s + 0.5 * (s - 1))))

    def find(self, frame):
        h, w = frame.shape[:2]
        scale = self.SIZE / max(h, w)  # fit the picture in a 416 x 416 square, keep its shape
        nh, nw = round(h * scale), round(w * scale)
        top, left = (self.SIZE - nh) // 2, (self.SIZE - nw) // 2
        square = np.zeros((self.SIZE, self.SIZE, 3), np.uint8)
        square[top:top + nh, left:left + nw] = cv2.resize(frame, (nw, nh))
        blob = cv2.dnn.blobFromImage((square.astype(np.float32) - self._mean) / self._std)
        self._net.setInput(blob)
        outs = [o.squeeze(0) if o.ndim == 3 else o for o in self._net.forward(self._net.getUnconnectedOutLayersNames())]
        # Six outputs: for each stride, scores (n x 80) and box distances (n x 32). Match by size.
        scores = sorted((o for o in outs if o.shape[1] == len(COCO)), key=len, reverse=True)
        dists = sorted((o for o in outs if o.shape[1] == 32), key=len, reverse=True)
        boxes, best, kinds = [], [], []
        for stride, sc, d, anchors in zip(self.STRIDES, scores, dists, self._anchors):
            e = np.exp(d.reshape(-1, 8) - d.reshape(-1, 8).max(axis=1, keepdims=True))
            dist = ((e / e.sum(axis=1, keepdims=True)) @ np.arange(8)).reshape(-1, 4) * stride
            x1y1 = anchors - dist[:, :2]
            x2y2 = anchors + dist[:, 2:]
            boxes.append(np.clip(np.hstack((x1y1, x2y2)), 0, self.SIZE))
            best.append(sc.max(axis=1))
            kinds.append(sc.argmax(axis=1))
        boxes, best, kinds = np.vstack(boxes), np.concatenate(best), np.concatenate(kinds)
        keep = best >= self.min_score
        boxes, best, kinds = boxes[keep], best[keep], kinds[keep]
        xywh = np.hstack((boxes[:, :2], boxes[:, 2:] - boxes[:, :2]))
        chosen = cv2.dnn.NMSBoxesBatched(xywh.tolist(), best.tolist(), kinds.tolist(), self.min_score, self.overlap) if len(best) else []
        things = []
        for i in np.array(chosen).reshape(-1):
            x1, y1, x2, y2 = boxes[i]
            x1, x2 = (x1 - left) / scale, (x2 - left) / scale
            y1, y2 = (y1 - top) / scale, (y2 - top) / scale
            x1, y1 = max(0, round(x1)), max(0, round(y1))
            x2, y2 = min(w, round(x2)), min(h, round(y2))
            things.append(Thing(COCO[kinds[i]], round(float(best[i]), 2), x1, y1, x2 - x1, y2 - y1))
        return sorted(things, key=lambda t: -t.score)


class ImageFeatures:
    """MobileNetV2: what a picture looks like, as numbers, and its best guesses."""

    def __init__(self):
        self._net = cv2.dnn.readNet(model_path(FEATURE_MODEL))
        self._outs = list(self._net.getUnconnectedOutLayersNames())
        self.labels = Path(model_path(IMAGENET_LABELS)).read_text(encoding="utf-8").splitlines()

    def _run(self, frame):
        rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        h, w = rgb.shape[:2]
        side = min(h, w)  # the middle square, then 224 x 224
        square = rgb[(h - side) // 2:(h - side) // 2 + side, (w - side) // 2:(w - side) // 2 + side]
        x = cv2.resize(square, (224, 224), interpolation=cv2.INTER_AREA).astype(np.float32) / 255.0
        x = (x - (0.485, 0.456, 0.406)) / (0.229, 0.224, 0.225)
        self._net.setInput(x.transpose(2, 0, 1)[np.newaxis].astype(np.float32))
        out = self._net.forward(self._outs)
        feats = next(o for o in out if o.size == 1280).reshape(1280)
        logits = next(o for o in out if o.size == 1000).reshape(1000)
        return feats, logits

    def of(self, frame):
        """1280 numbers that describe the picture (for your own classifier)."""
        return self._run(frame)[0]

    def guess(self, frame, top=3):
        """The `top` most likely of ImageNet's 1000 kinds, with probabilities."""
        logits = self._run(frame)[1]
        p = np.exp(logits - logits.max())
        p /= p.sum()
        return [(self.labels[i], round(float(p[i]), 2)) for i in np.argsort(-p)[:top]]


def draw_box(frame, x, y, w, h, text="", colour=(0, 200, 0)):
    """Draws a box (and a label above it) on the picture."""
    cv2.rectangle(frame, (int(x), int(y)), (int(x + w), int(y + h)), colour, 2)
    if text:
        draw_text(frame, text, x, max(18, y - 6), colour)
    return frame


def draw_text(frame, text, x=10, y=30, colour=(255, 255, 255)):
    """Writes text on the picture, with a dark outline so it can be read on any background."""
    for c, t in (((0, 0, 0), 4), (colour, 2)):
        cv2.putText(frame, str(text), (int(x), int(y)), cv2.FONT_HERSHEY_SIMPLEX, 0.7, c, t, cv2.LINE_AA)
    return frame
