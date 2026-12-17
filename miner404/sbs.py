"""SBS: side-by-side [photo object crop | model close-up] image builder for rewrite requests.

For each close-up view of the current module in a rewrite request, builds ONE JPEG image:
  [photo's square object crop | 6 px white gap | close-up view]
at a single common height, preserving aspect ratios and staying within the per-image token
and payload size envelopes.

Object crop detection uses border-colour background difference on a downsampled copy of the
target photo (independent of tilt.photo_mask), with ~8% padding on each side of the object's
major extent, falling back to the whole photo whenever no reliable object box is found.
"""
from __future__ import annotations

import hashlib
import io
import math
import threading
from collections.abc import Sequence
from typing import Any

try:
    import numpy as np
    from PIL import Image
except ImportError:  # pragma: no cover  miner runtime always has numpy & Pillow
    np = None  # type: ignore[assignment]
    Image = None  # type: ignore[assignment]

SBS_GAP = 6  # px white separator between photo crop (left) and model close-up (right)
SBS_GAP_COLOR = (255, 255, 255)
SBS_PAD_FRAC = 0.08  # ~8% padding on each side of the object's major extent
SBS_MAX_HEIGHT = 768  # matches images.VIEW_MAX so normal close-ups are never upscaled
SBS_MAX_WIDTH = 2 * SBS_MAX_HEIGHT + SBS_GAP  # 1542 px -> <= 49*24 = 1,176 32-px patches (<= 1,411 tok < 1,500)
SBS_WORK_MAX = 256  # max working side for border-colour background difference
SBS_MIN_SIDE = 16  # minimum photo dimension to attempt object box detection
SBS_MIN_MASK_FRAC = 0.002  # ignore tiny noise (< 0.2% of pixels)
SBS_MAX_MASK_FRAC = 0.92  # ignore full-frame foreground (>= 92% of pixels)
SBS_MAX_BORDER_P75 = 55.0  # reject heterogeneous/cluttered borders (75th-percentile RGB dist)
SBS_MIN_THRESH = 24.0  # minimum Euclidean RGB foreground threshold
SBS_MAX_THRESH = 60.0  # maximum Euclidean RGB foreground threshold
SBS_JPEG_QUALITY = 90  # matches images.to_jpeg
SBS_MAX_IMAGE_BYTES = 512 * 1024  # 512 KiB soft cap per stitched JPEG to protect the 8 MiB request cap

SBS_NOTE = (
    "In each of the close-up images below, the left half is the target photo cropped to the object "
    "and the right half is the current model."
)


def _require_imaging() -> None:
    if np is None or Image is None:
        raise RuntimeError("numpy and Pillow are required for SBS image processing")


def _to_rgb(image: Any) -> Any:
    """Convert `image` to RGB, alpha-compositing transparent images onto white."""
    if image.mode in ("RGBA", "LA") or (image.mode == "P" and "transparency" in image.info):
        rgba = image.convert("RGBA")
        bg = Image.new("RGB", rgba.size, SBS_GAP_COLOR)
        bg.paste(rgba, (0, 0), rgba.getchannel("A"))
        return bg
    return image.convert("RGB")


def square_crop_rect(box: tuple[int, int, int, int], pad_frac: float = SBS_PAD_FRAC) -> tuple[int, int, int, int]:
    """Square crop rectangle (left, top, right, bottom) centered on `box` with `pad_frac` padding on each side
    of the major extent. Coordinates may extend outside [0, width] x [0, height]; the caller fills out-of-bounds
    strips with the photo's border colour so the object is never clipped."""
    x0, y0, x1, y1 = box
    bw, bh = x1 - x0, y1 - y0
    if bw <= 0 or bh <= 0:
        raise ValueError(f"degenerate box {box!r}")
    extent = max(bw, bh)
    pad = round(pad_frac * extent)
    side = max(1, extent + 2 * pad)
    left = (x0 + x1 - side) // 2
    top = (y0 + y1 - side) // 2
    return (left, top, left + side, top + side)


def pair_layout(
    left_size: tuple[int, int],
    right_size: tuple[int, int],
    gap: int = SBS_GAP,
    max_height: int = SBS_MAX_HEIGHT,
    max_width: int = SBS_MAX_WIDTH,
) -> tuple[tuple[int, int], tuple[int, int], int]:
    """Compute ((left_w, h), (right_w, h), total_w) for [left | gap | right] at one common height `h`,
    preserving aspect ratios and staying within `max_height` and `max_width`."""
    lw, lh = left_size
    rw, rh = right_size
    if lw <= 0 or lh <= 0 or rw <= 0 or rh <= 0:
        raise ValueError(f"invalid image sizes {left_size!r}, {right_size!r}")
    h = min(rh, max_height)
    out_lw = max(1, round(lw * h / lh))
    out_rw = max(1, round(rw * h / rh))
    if out_lw + gap + out_rw > max_width:
        budget_w = max(2, max_width - gap)
        aspect_sum = (lw / lh) + (rw / rh)
        h = max(1, min(h, int(budget_w / aspect_sum)))
        out_lw = max(1, round(lw * h / lh))
        out_rw = max(1, round(rw * h / rh))
        while out_lw + gap + out_rw > max_width and (out_lw > 1 or out_rw > 1):
            if out_lw >= out_rw and out_lw > 1:
                out_lw -= 1
            elif out_rw > 1:
                out_rw -= 1
    return (out_lw, h), (out_rw, h), out_lw + gap + out_rw


def patch_count_32(width: int, height: int) -> int:
    """Number of 32-px vision patches covering a (width, height) image."""
    return math.ceil(width / 32) * math.ceil(height / 32)


def border_color(photo: Any) -> tuple[int, int, int]:
    """Median RGB colour of the photo's 1-pixel outer border."""
    _require_imaging()
    rgb = _to_rgb(photo)
    pixels = np.asarray(rgb, dtype=np.float32)
    if pixels.ndim != 3 or pixels.shape[0] == 0 or pixels.shape[1] == 0:
        return SBS_GAP_COLOR
    border = np.concatenate([pixels[0], pixels[-1], pixels[:, 0], pixels[:, -1]], axis=0)
    med = np.median(border, axis=0)
    return (int(round(float(med[0]))), int(round(float(med[1]))), int(round(float(med[2]))))


def find_object_box(photo: Any) -> tuple[int, int, int, int] | None:
    """Locate the foreground object's tight bounding box (x0, y0, x1, y1) in `photo` pixel coordinates
    using border-colour background difference. Returns None when no reliable object box is found."""
    _require_imaging()
    rgb = _to_rgb(photo)
    width, height = rgb.size
    if width < SBS_MIN_SIDE or height < SBS_MIN_SIDE:
        return None
    scale = min(1.0, SBS_WORK_MAX / max(width, height))
    work_w = max(SBS_MIN_SIDE, round(width * scale))
    work_h = max(SBS_MIN_SIDE, round(height * scale))
    small = rgb.resize((work_w, work_h), Image.Resampling.BILINEAR) if (work_w, work_h) != (width, height) else rgb
    arr = np.asarray(small, dtype=np.float32)

    border = np.concatenate([arr[0], arr[-1], arr[:, 0], arr[:, -1]], axis=0)
    bg = np.median(border, axis=0)
    border_dist = np.linalg.norm(border - bg, axis=1)
    p75 = float(np.percentile(border_dist, 75))
    if p75 > SBS_MAX_BORDER_P75:
        return None

    thresh = max(SBS_MIN_THRESH, min(SBS_MAX_THRESH, p75 * 1.8 + 12.0))
    dist = np.linalg.norm(arr - bg, axis=2)
    mask = dist > thresh

    # Remove isolated 1-2 px speckles while preserving thin structures (3x3 window count >= 3).
    p = np.pad(mask.astype(np.uint8), 1, mode="constant")
    nb = (
        p[:-2, :-2] + p[:-2, 1:-1] + p[:-2, 2:]
        + p[1:-1, :-2] + p[1:-1, 1:-1] + p[1:-1, 2:]
        + p[2:, :-2] + p[2:, 1:-1] + p[2:, 2:]
    )
    clean = mask & (nb >= 3)
    frac = float(clean.mean())
    if not (SBS_MIN_MASK_FRAC <= frac <= SBS_MAX_MASK_FRAC):
        return None

    ys = np.flatnonzero(clean.any(axis=1))
    xs = np.flatnonzero(clean.any(axis=0))
    if ys.size == 0 or xs.size == 0:
        return None

    x0 = int(int(xs[0]) * width / work_w)
    y0 = int(int(ys[0]) * height / work_h)
    x1 = min(width, math.ceil((int(xs[-1]) + 1) * width / work_w))
    y1 = min(height, math.ceil((int(ys[-1]) + 1) * height / work_h))
    if x1 <= x0 or y1 <= y0:
        return None
    return (x0, y0, x1, y1)


def object_crop(photo: Any, pad_frac: float = SBS_PAD_FRAC) -> Any:
    """Return a square RGB crop of `photo` around its detected object with `pad_frac` padding on each side,
    or the whole RGB photo when no object box is found."""
    _require_imaging()
    if isinstance(photo, bytes):
        with Image.open(io.BytesIO(photo)) as opened:
            img = _to_rgb(opened)
    else:
        img = _to_rgb(photo)
    box = find_object_box(img)
    if box is None:
        return img
    left, top, right, bottom = square_crop_rect(box, pad_frac)
    if left >= 0 and top >= 0 and right <= img.width and bottom <= img.height:
        return img.crop((left, top, right, bottom))
    canvas = Image.new("RGB", (right - left, bottom - top), border_color(img))
    in_l, in_t = max(left, 0), max(top, 0)
    in_r, in_b = min(right, img.width), min(bottom, img.height)
    if in_r > in_l and in_b > in_t:
        canvas.paste(img.crop((in_l, in_t, in_r, in_b)), (in_l - left, in_t - top))
    return canvas


def encode_jpeg(image: Any, max_bytes: int = SBS_MAX_IMAGE_BYTES) -> bytes:
    """Encode `image` as RGB JPEG matching Y1's quality=90 subsampling=0, stepping down only if over `max_bytes`."""
    _require_imaging()
    rgb = _to_rgb(image)
    data = b""
    for quality, subsampling in ((SBS_JPEG_QUALITY, 0), (85, 2), (75, 2)):
        buf = io.BytesIO()
        rgb.save(buf, "JPEG", quality=quality, subsampling=subsampling)
        data = buf.getvalue()
        if len(data) <= max_bytes:
            return data
    return data


def side_by_side(
    crop: Any,
    closeup: bytes,
    gap: int = SBS_GAP,
    max_height: int = SBS_MAX_HEIGHT,
    max_width: int = SBS_MAX_WIDTH,
    max_bytes: int = SBS_MAX_IMAGE_BYTES,
) -> bytes:
    """Build ONE JPEG image: [crop | gap px white | closeup] at one common height."""
    _require_imaging()
    with Image.open(io.BytesIO(closeup)) as opened:
        right = _to_rgb(opened)
    left = _to_rgb(crop)
    (lw, h), (rw, rh), total_w = pair_layout(left.size, right.size, gap=gap, max_height=max_height, max_width=max_width)
    if left.size != (lw, h):
        left = left.resize((lw, h), Image.Resampling.LANCZOS)
    if right.size != (rw, rh):
        right = right.resize((rw, rh), Image.Resampling.LANCZOS)
    canvas = Image.new("RGB", (total_w, h), SBS_GAP_COLOR)
    canvas.paste(left, (0, 0))
    canvas.paste(right, (lw + gap, 0))
    return encode_jpeg(canvas, max_bytes=max_bytes)


class State:
    """Per-pipeline cache: computes the photo's object crop once and caches paired JPEGs by close-up digest."""

    def __init__(self, photo_bytes: bytes, max_cache: int = 64) -> None:
        self._photo_bytes = photo_bytes
        self._max_cache = max_cache
        self._lock = threading.Lock()
        self._crop: Any = None
        self._pairs: dict[str, bytes] = {}

    def crop(self) -> Any:
        with self._lock:
            if self._crop is None:
                self._crop = object_crop(self._photo_bytes)
            return self._crop

    def pair(self, closeup: bytes) -> bytes:
        key = hashlib.sha256(closeup).hexdigest()
        with self._lock:
            cached = self._pairs.get(key)
            if cached is not None:
                return cached
        photo_crop = self.crop()
        stitched = side_by_side(photo_crop, closeup)
        with self._lock:
            if len(self._pairs) >= self._max_cache:
                self._pairs.clear()
            self._pairs[key] = stitched
        return stitched

    def pair_all(self, views: Sequence[bytes]) -> list[bytes]:
        return [self.pair(view) for view in views]
