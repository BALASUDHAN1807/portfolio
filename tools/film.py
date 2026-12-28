"""Turn a short film of me into the moving portrait on the website.

    python tools/film.py my-film.mp4 --name film4

It cuts me and my laptop out of every frame, follows my eyes so I stay steady while the camera moves,
and packs the frames for the browser. It takes about ten minutes on a laptop without a graphics card.
Finished steps are kept in the work folder, so a second run only does what is missing.

The laptop's outline (SCREEN) and the scenes (SCENES) belong to the film I use now. A new film needs new ones.
"""
import argparse
import json
import urllib.request
from pathlib import Path

import cv2
import numpy as np
import onnxruntime as ort
from PIL import Image
from scipy.ndimage import gaussian_filter1d as smooth

ASSETS = Path(__file__).parent.parent / "public" / "assets"
MODELS = {
    # follows a person through a film: https://github.com/PeterL1n/RobustVideoMatting
    "person.onnx": "https://github.com/PeterL1n/RobustVideoMatting/releases/download/v1.0.0/rvm_resnet50_fp32.onnx",
    # finds the main thing in a picture, here me with my laptop: https://github.com/danielgatis/rembg
    "object.onnx": "https://github.com/danielgatis/rembg/releases/download/v0.0.0/isnet-general-use.onnx",
}
LEFT, WIDTH = 180, 960  # the part of the picture that is kept
FACE = .193  # metres from hairline to chin in the scene
QUALITY = 97
LAPTOP = range(96, 173)  # frames with the laptop or its sparks
# corners of the laptop screen: top left, top right, bottom right, bottom left
SCREEN = {
    100: [(1005, 357), (1086, 377), (1002, 665), (940, 584)],
    110: [(978, 345), (1048, 367), (965, 625), (910, 553)],
    120: [(958, 331), (1016, 343), (939, 579), (895, 525)],
    139: [(928, 302), (974, 307), (905, 509), (873, 474)],
}
# The first frames in a file arrive first. Home begins with the pose I rest in, so a slow connection shows me at once.
REST = [172, 171, 173, 170, 174, 175]
SCENES = {
    "home": REST + [i for i in range(128, 177) if i not in REST],
    "work": list(range(102, 128)) + list(range(177, 240)),
}


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def grey(path):
    return cv2.imread(str(path), cv2.IMREAD_GRAYSCALE).astype(np.float32) / 255


def model(work, name):
    path = work / name
    if not path.exists():
        print("Downloading", name)
        urllib.request.urlretrieve(MODELS[name], path)
    return ort.InferenceSession(str(path), providers=["CPUExecutionProvider"])


def split(film, work):
    """The film as single pictures, 1.png and up."""
    (work / "frames").mkdir(exist_ok=True)
    video, n = cv2.VideoCapture(str(film)), 0
    while True:
        ok, picture = video.read()
        if not ok:
            return n
        n += 1
        if not (work / f"frames/{n}.png").exists():
            cv2.imwrite(str(work / f"frames/{n}.png"), picture)


def cut_person(work, count):
    """How much of me is in every dot of every frame. The model remembers earlier frames, so edges don't flicker."""
    out = work / "person"
    out.mkdir(exist_ok=True)
    if len(list(out.iterdir())) == count:
        return
    net, memory = model(work, "person.onnx"), [np.zeros((1, 1, 1, 1), np.float32)] * 4
    warm_up = range(24, 0, -1)
    for i in [*warm_up, *range(1, count + 1)]:
        picture = cv2.imread(str(work / f"frames/{i}.png"))[:, :, ::-1].astype(np.float32).transpose(2, 0, 1)[None] / 255
        feed = {"src": picture, "downsample_ratio": np.array([.5], np.float32)} | {f"r{k + 1}i": m for k, m in enumerate(memory)}
        _, alpha, *memory = net.run(None, feed)
        cv2.imwrite(str(out / f"{i}.png"), (alpha[0, 0] * 255).astype(np.uint8))  # the warm-up is written over


def cut_laptop(work):
    out = work / "laptop"
    out.mkdir(exist_ok=True)
    missing = [i for i in LAPTOP if i < 146 and not (out / f"{i}.png").exists()]
    if not missing:
        return
    net = model(work, "object.onnx")
    for i in missing:
        picture = (cv2.imread(str(work / f"frames/{i}.png")) / 255.) ** .6  # brighter, so the dark laptop is seen
        small = (cv2.resize(picture[:, :, ::-1], (1024, 1024)).astype(np.float32) - .5).transpose(2, 0, 1)[None]
        found = net.run(None, {net.get_inputs()[0].name: small})[0].squeeze()
        found = (found - found.min()) / (found.max() - found.min())
        cv2.imwrite(str(out / f"{i}.png"), (cv2.resize(found, (1280, 720)) * 255).astype(np.uint8))


def measure(mesh, picture):
    """The point between my eyes, and the length of my face in dots. The length stays the same when I turn."""
    faces = mesh.process(picture[:, :, ::-1]).multi_face_landmarks
    if not faces:
        raise SystemExit("No face found")
    h, w = picture.shape[:2]
    p = np.array([(m.x * w, m.y * h, m.z * w) for m in faces[0].landmark])
    return *p[[33, 133, 362, 263]].mean(0)[:2], float(np.linalg.norm(p[10] - p[152]))


def follow_face(work, count):
    """Where my eyes are, and how large my face is, in every frame."""
    path = work / "face.json"
    if path.exists():
        return np.array(json.loads(path.read_text()))
    from mediapipe.python.solutions.face_mesh import FaceMesh

    found = []
    with FaceMesh(static_image_mode=True, refine_landmarks=True, min_detection_confidence=.2) as mesh:
        for i in range(1, count + 1):
            me = grey(work / f"person/{i}.png") > .5
            top = np.where(me.any(1))[0][0]
            around = 560 if i < 60 else 420 if i < 110 else 300 if i < 165 else 220
            across = np.where(me[top:top + around // 2].any(0))[0]
            x, y = max(0, (across[0] + across[-1]) // 2 - around // 2 - 40), max(0, top - 60)
            close = cv2.imread(str(work / f"frames/{i}.png"))[y:y + around + 80, x:x + around + 80]
            zoom = 900 / close.shape[1]
            close = cv2.resize(close, None, fx=zoom, fy=zoom, interpolation=cv2.INTER_CUBIC)
            eye_x, eye_y, size = measure(mesh, close)
            found.append([eye_x / zoom + x, eye_y / zoom + y, size / zoom])
    path.write_text(json.dumps(found))
    return np.array(found)


def screen(i):
    """The laptop screen in frame i, between the frames measured by hand."""
    known = sorted(SCREEN)
    return np.array([[np.interp(i, known, [SCREEN[k][c][d] for k in known]) for d in (0, 1)] for c in range(4)])


def outline(work, i, picture):
    """Me, my laptop and its sparks: how much of each dot to keep."""
    keep, light = grey(work / f"person/{i}.png"), picture.max(2)
    if i in LAPTOP and i < 146:
        corners, part = screen(i), np.zeros((720, 1280), np.uint8)
        cv2.fillPoly(part, [np.round(corners * 16).astype(np.int32)], 255, cv2.LINE_AA, 4)
        solid = cv2.GaussianBlur(part, (3, 3), 0).astype(np.float32) / 255 * (1 - step(138, 143, i))
        near = np.zeros((720, 1280), np.float32)
        near[int(corners[0][1]) - 14:int(corners[2][1]) + 44, 690:int(corners[1][0]) + 10] = 1
        near = cv2.GaussianBlur(near, (9, 9), 0)
        found = step(.35, .8, grey(work / f"laptop/{i}.png")) * (1 - step(141, 145, i))
        keep = np.maximum(keep, np.maximum(solid, near * np.maximum(found, step(58, 100, light))))
    if i in LAPTOP and i > 136:
        near = np.zeros((720, 1280), np.float32)
        near[215:560, 790:1040] = 1
        keep = np.maximum(keep, cv2.GaussianBlur(near, (41, 41), 0) * step(62, 135, light))
    bottom = np.where((keep > .5).any(1))[0][-1]
    if bottom > 640 and i < 205:  # cut by the edge of the film: fade out softly
        keep = keep * (1 - step(bottom - 85, bottom - 6, np.arange(720, dtype=np.float32)))[:, None]
    keep[keep < .03] = 0
    return keep


def write_index(out, new):
    path = out / "index.json"
    known = json.loads(path.read_text()) if path.exists() else {}
    path.write_text(json.dumps(known | new, separators=(",", ":")))


def pack(work, face, out):
    """All frames of a scene in one file, and a list that says where each one starts."""
    out.mkdir(parents=True, exist_ok=True)
    x, y, size = smooth(face[:, 0], 7, mode="nearest"), smooth(face[:, 1], 5, mode="nearest"), smooth(face[:, 2], 6, mode="nearest")
    index, picture_file = {}, work / "one.webp"
    for name, frames in SCENES.items():
        data, index[name] = b"", []
        for i in frames:
            picture = cv2.imread(str(work / f"frames/{i}.png"))
            keep = outline(work, i, picture.astype(np.float32))
            dots = np.dstack([picture[:, :, ::-1], (keep * 255).clip(0, 255).astype(np.uint8)])[:, LEFT:LEFT + WIDTH]
            Image.fromarray(dots).save(picture_file, quality=QUALITY, method=4, alpha_quality=100)
            one = picture_file.read_bytes()
            index[name].append([i, len(one), round(float(x[i - 1]) - LEFT, 1), round(float(y[i - 1]), 1), round(FACE / float(size[i - 1]) * 1e6)])
            data += one
        (out / f"{name}.bin").write_bytes(data)
        print(f"{name}: {len(frames)} frames, {len(data) / 1e6:.1f} MB")
    write_index(out, index)


def main():
    ask = argparse.ArgumentParser(description="Make the moving portrait from a film")
    ask.add_argument("film", type=Path)
    ask.add_argument("--work", type=Path, default=Path("film-work"), help="folder for models and unfinished pictures")
    ask.add_argument("--name", required=True, help="new folder in public/assets. Browsers keep old files, so never reuse a name")
    a = ask.parse_args()
    a.work.mkdir(parents=True, exist_ok=True)
    count = split(a.film, a.work)
    print(count, "frames")
    cut_person(a.work, count)
    cut_laptop(a.work)
    pack(a.work, follow_face(a.work, count), ASSETS / a.name)


if __name__ == "__main__":
    main()
