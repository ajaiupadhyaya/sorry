from __future__ import annotations


def generate_email_patterns(*, first_name: str | None, last_name: str | None, full_name: str | None, domain: str) -> list[str]:
    dom = domain.strip().lower()
    if not dom:
        return []

    fn = (first_name or "").strip().lower()
    ln = (last_name or "").strip().lower()
    if (not fn or not ln) and full_name:
        parts = [p.strip().lower() for p in full_name.split() if p.strip()]
        if len(parts) >= 2:
            fn = fn or parts[0]
            ln = ln or parts[-1]
        elif len(parts) == 1:
            fn = fn or parts[0]

    if not fn and not ln:
        return []

    first_initial = fn[:1] if fn else ""
    last_initial = ln[:1] if ln else ""

    patterns: list[str] = []
    candidates = [
        (f"{fn}.{ln}",),
        (f"{fn}{ln}",),
        (f"{first_initial}{ln}",),
        (f"{fn}{last_initial}",),
        (f"{fn}",),
        (f"{ln}",),
    ]
    for (local,) in candidates:
        local = local.strip(".")
        if not local or local == ".":
            continue
        patterns.append(f"{local}@{dom}")

    # de-dupe preserving order
    seen: set[str] = set()
    out: list[str] = []
    for e in patterns:
        if e in seen:
            continue
        seen.add(e)
        out.append(e)
    return out

