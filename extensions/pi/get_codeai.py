# The CODE AI toolkit on a laptop (Windows, macOS or Linux), for practice with the virtual car:
#   1. Install Python 3 (python.org), then in a terminal:  pip install opencv-python numpy pyserial
#   2. Put this file in the folder where you keep your programs and run it:  python get_codeai.py
# It downloads the toolkit into a "codeai" folder next to it (checking every file), and tries the
# virtual car. Run it again any time to update. Your programs in that folder can then use
#   from codeai import Uno, Car, Camera
# with Uno("virtual") or Uno("virtual:track"). The real car still needs the Raspberry Pi.
import hashlib
import os
import sys
import urllib.request

SITE = os.environ.get("CODEAI_SITE", "https://studio.blockml.codeai.ltd/pi")
FILES = {
    # FILES (written by build-stage4a.mjs)
}

here = os.path.dirname(os.path.abspath(__file__))
os.makedirs(os.path.join(here, "codeai"), exist_ok=True)
for name, sha in FILES.items():
    with urllib.request.urlopen(f"{SITE}/lib/codeai/{name}", timeout=30) as reply:
        data = reply.read()
    if hashlib.sha256(data).hexdigest() != sha:
        sys.exit(f"{name} did not download correctly. Run this again; if it keeps failing, ask your teacher.")
    with open(os.path.join(here, "codeai", name), "wb") as f:
        f.write(data)
    print("got", name)

try:
    import cv2
    import numpy
except ImportError:
    sys.exit("Now install the libraries:  pip install opencv-python numpy pyserial  and run this again.")
os.environ.setdefault("CODEAI_NO_WINDOW", "1")
sys.path.insert(0, here)
from codeai import Uno, Car          # noqa: E402  (the toolkit just downloaded)
car = Car(Uno("virtual"))
print("The virtual car is ready:", car, "- distance ahead", round(car.distance_cm()), "cm")
car.close()
