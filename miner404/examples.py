"""Worked examples for the draft round. example_library/ holds complete modules written earlier for other objects, one file per
label (L01-L21), the contact sheet(s) of their photos with each label printed above its photo, and a 24 x 24 grey thumb of each photo.
Before the drafts ONE low-effort call sees the target photo and the sheet(s) and picks the label whose object is the most useful worked
example; that module then goes into each draft request as one reference item (HEAD + the module), never into a later round. When the
target photo is (nearly) the same image as a library photo (nearest() <= GUARD_T), no example is used at all."""
from __future__ import annotations

import io
import json
from pathlib import Path
from typing import Any

from PIL import Image

LIBRARY = Path(__file__).resolve().parent / "example_library"
LABELS = tuple(f"L{i:02d}" for i in range(1, 21 + 1))
FITS = ("close", "related", "far")
SHEETS = ('sheet_a.b64',)
GUARD_T = 3.0  # the same-object guard: mean |difference| of two 24 x 24 grey thumbs, on 0-255
HEAD = ("For reference only: below is a complete module that was judged well for a different object of a similar kind. Reuse its techniques where they fit (how it splits the object into parts, shapes and joins them, and sets up materials and colours), but reconstruct the object in the target image: its own shape, proportions, parts, details and colours. Do not copy the example's object, names or numbers.")
SYSTEM = "You match a target object to reference objects for a 3D modelling job. Reply only in the requested JSON format."
USER = ("The first image is the target photo. " + "The next image is a reference sheet (labels L01-L21); it shows product photos, each with a label above it." + " Someone must build a 3D model of the target object and may study ONE "
        "finished 3D model of one reference object as a worked example. Pick the single reference label whose object is the most useful "
        "worked example: the most similar kind of object, with the most similar overall structure, parts and construction. Shape and "
        "structure matter more than colour. You must pick exactly one label, even when none is close. Also rate your pick: \"close\" "
        "(same kind or a very close relative), \"related\" (shares some structure) or \"far\" (nothing similar was available).")


def schema() -> dict[str, Any]:
    return {"format": {"type": "json_schema", "name": "example_pick", "strict": True, "schema": {
        "type": "object", "additionalProperties": False, "required": ["label", "fit"],
        "properties": {"label": {"type": "string", "enum": list(LABELS)}, "fit": {"type": "string", "enum": list(FITS)}}}}}


def thumb(image: bytes) -> list[int]:
    """24 x 24 grey (bilinear), row by row."""
    with Image.open(io.BytesIO(image)) as im:
        small = im.convert("L").resize((24, 24), Image.Resampling.BILINEAR)
    return list(small.tobytes())  # mode L: one byte per pixel, row by row


def nearest(image: bytes) -> float:
    """The smallest mean |difference| between the photo's thumb and any library photo's (OSError / ValueError on a bad image)."""
    mine = thumb(image)
    thumbs = json.loads((LIBRARY / "guard_thumbs.json").read_text())
    return min(sum(abs(a - b) for a, b in zip(mine, [v for row in rows for v in row], strict=True)) / 576.0
               for rows in thumbs.values())


def sheets() -> list[dict[str, Any]]:
    """The sheet(s) as JPEG input images (OSError when a file is missing)."""
    return [{"type": "input_image", "image_url": "data:image/jpeg;base64," + "".join((LIBRARY / name).read_text().split()),
             "detail": "high"} for name in SHEETS]


def item(label: object) -> list[dict[str, Any]]:
    """[the reference item for `label`] (HEAD, then the module in a js fence), or [] when `label` is not a library label."""
    if not isinstance(label, str) or label not in LABELS:
        return []
    raw = (LIBRARY / f"{label}.js").read_bytes().decode("utf-8")
    return [{"type": "input_text", "text": HEAD + "\n```js\n" + raw + "\n```"}]
