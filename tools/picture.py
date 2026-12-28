"""Cut a still portrait out of its background for the website.

    python tools/picture.py front.png --name film4 --as front
    python tools/picture.py laptop.png --name film4 --as laptop --also 1126,418 1213,408 1112,662 1010,724

--also adds a shape the model can't see, as corner points. Use it once for every shape.
"""
import argparse
from pathlib import Path

import cv2
import numpy as np
from film import ASSETS, FACE, measure, model, step, write_index
from PIL import Image


def cut(picture, work, shapes):
    h, w = picture.shape[:2]
    net, bright = model(work, "object.onnx"), (picture / 255.) ** .6
    small = (cv2.resize(bright[:, :, ::-1], (1024, 1024)).astype(np.float32) - .5).transpose(2, 0, 1)[None]
    keep = net.run(None, {net.get_inputs()[0].name: small})[0].squeeze()
    keep = cv2.resize((keep - keep.min()) / (keep.max() - keep.min()), (w, h), interpolation=cv2.INTER_CUBIC)
    keep = np.clip((keep - .06) / .86, 0, 1)
    for corners in shapes:
        part = np.zeros((h, w), np.uint8)
        cv2.fillPoly(part, [np.array(corners, np.int32) * 16], 255, cv2.LINE_AA, 4)
        keep = np.maximum(keep, cv2.GaussianBlur(part, (3, 3), 0) / 255.)
    return keep * (1 - step(h - 90, h - 4, np.arange(h)))[:, None]  # the lower edge fades out


def main():
    ask = argparse.ArgumentParser(description="Cut a still portrait out of its background")
    ask.add_argument("picture", type=Path)
    ask.add_argument("--work", type=Path, default=Path("film-work"))
    ask.add_argument("--name", required=True, help="folder in public/assets")
    ask.add_argument("--as", dest="title", required=True, help="what stage.js calls this picture")
    ask.add_argument("--also", nargs="+", action="append", default=[], metavar="X,Y")
    a = ask.parse_args()
    from mediapipe.python.solutions.face_mesh import FaceMesh

    picture = cv2.imread(str(a.picture))[:, :, :3]
    with FaceMesh(static_image_mode=True, refine_landmarks=True, min_detection_confidence=.2) as mesh:
        x, y, size = measure(mesh, picture)
    keep = cut(picture, a.work, [[tuple(map(int, p.split(","))) for p in shape] for shape in a.also])
    across = np.where((keep > .02).any(0))[0]
    left, right = max(0, across[0] - 4), across[-1] + 5
    dots = np.dstack([picture[:, :, ::-1], (keep * 255).astype(np.uint8)])[:, left:right]
    out = ASSETS / a.name
    out.mkdir(parents=True, exist_ok=True)
    Image.fromarray(dots).save(out / f"{a.title}.webp", quality=97, method=6, alpha_quality=100)
    write_index(out, {a.title: [dots.shape[1], dots.shape[0], round(x - left, 1), round(y, 1), round(FACE / size * 1e6)]})
    print(a.title, dots.shape, (out / f"{a.title}.webp").stat().st_size)


if __name__ == "__main__":
    main()
