"""Render-time hook guard: find code that would run at render time with the live renderer / scene /
camera, so such a module is REJECTED (never shipped), not stripped. Text / token scan only; the module is never run.

Why: Three.js calls Object3D.onBeforeRender / onAfterRender (and Material.onBeforeRender, onBeforeCompile, the shadow
hooks) with the renderer, scene and camera, so a module that uses them can depend on the view. `addEventListener` is
covered too: the 'added' event hands the module the scene it is added to.

Why reject, not strip: a hook is usually a helper function plus an assignment; removing the assignment leaves the
camera maths in the source as dead code, and cutting JS statements is riskier than a reject. A reject costs the
module, and the caller keeps its last valid candidate (never None). Every module without a hit is unchanged.

Matches: the whole module text (comments and strings included) is searched for the hook names as words, once as
written and once with JS escapes decoded (\\uXXXX, \\u{X}, \\xXX), so x.onBeforeRender = ..., x["onAfterRender"],
{ onBeforeRender() {} } and on\\u0042eforeRender are all caught. A mention in a comment or label text is a reject
too: over-flagging is the safe side. A plain text scan needs no lexer, so a lexer mis-read (regex v division) cannot
hide a hook.
Residuals: a name built at run time ("onBefore" + "Render", `on${x}Render`), and other per-frame entry points
that get the camera (a replaced THREE.LOD update, THREE prototype patching) are not seen; generated modules have no
reason for them.

CALLERS: a module with a hit must NOT be shipped: check shippable(source), or is_reject(reason) for a reason that starts
with REASON_PREFIX, wherever a module is chosen for shipping."""
from __future__ import annotations

import re

HOOK_NAMES = ("onBeforeRender", "onAfterRender", "onBeforeShadow", "onAfterShadow", "onBeforeCompile",
              "addEventListener")
REASON_PREFIX = "render_hook:"
_ANY = re.compile(r"\b(?:" + "|".join(HOOK_NAMES) + r")\b")
_ESC = re.compile(r"\\u\{([0-9a-fA-F]{1,6})\}|\\u([0-9a-fA-F]{4})|\\x([0-9a-fA-F]{2})")


def _decode_escapes(source: str) -> str:
    def one(m: re.Match) -> str:
        code = int(next(g for g in m.groups() if g is not None), 16)
        return chr(code) if code <= 0x10FFFF else m.group(0)
    return _ESC.sub(one, source)


def render_hooks(source: str) -> list[str]:
    """Sorted unique hook names found in the module text, as written or with JS escapes decoded (empty = clean)."""
    found = set(_ANY.findall(source))
    if "\\" in source:
        found.update(_ANY.findall(_decode_escapes(source)))
    return sorted(found)


def shippable(source: str) -> bool:
    """False when the module carries a render-time hook (do not ship it; keep the last valid candidate)."""
    return not render_hooks(source)


def is_reject(reason: str) -> bool:
    """True for a reason that starts with REASON_PREFIX: do not ship this module (keep the last valid candidate)."""
    return reason.startswith(REASON_PREFIX)
