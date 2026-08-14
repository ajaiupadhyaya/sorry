from __future__ import annotations


def tags_to_str(tags: list[str]) -> str | None:
    cleaned = [t.strip() for t in tags if t and t.strip()]
    if not cleaned:
        return None
    # keep order, but de-dupe
    seen: set[str] = set()
    out: list[str] = []
    for t in cleaned:
        key = t.lower()
        if key in seen:
            continue
        seen.add(key)
        out.append(t)
    return ",".join(out)


def str_to_tags(value: str | None) -> list[str]:
    if not value:
        return []
    return [t.strip() for t in value.split(",") if t.strip()]

