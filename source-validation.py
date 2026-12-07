"""URL and deadline validation functions extracted from GoAbroady’s assessment backend."""

import ipaddress
from typing import Any
from urllib.parse import urlsplit


_MULTI_PART_PUBLIC_SUFFIXES = {
    "ac.ae",
    "ac.at",
    "ac.in",
    "ac.jp",
    "ac.kr",
    "ac.nz",
    "ac.th",
    "ac.uk",
    "ac.za",
    "edu.au",
    "edu.cn",
    "edu.hk",
    "edu.in",
    "edu.my",
    "edu.pk",
    "edu.qa",
    "edu.sa",
    "edu.sg",
    "edu.tr",
    "edu.tw",
    "edu.vn",
}


def _s(value: Any, default: str = "") -> str:
    if value is None:
        return default
    try:
        text = str(value).strip()
    except Exception:
        return default
    return text or default


def _as_dict(value: Any) -> dict[str, Any]:
    return value if isinstance(value, dict) else {}


def _safe_https_url(value: Any) -> str:
    raw = _s(value)
    if not raw:
        return ""
    try:
        parsed = urlsplit(raw)
    except Exception:
        return ""
    if parsed.scheme.lower() != "https" or not parsed.hostname:
        return ""
    if parsed.username or parsed.password:
        return ""
    host = parsed.hostname.strip(".").lower()
    if host in {"localhost", "localhost.localdomain"}:
        return ""
    try:
        ipaddress.ip_address(host)
        return ""
    except ValueError:
        pass
    return raw[:1200]


def _base_domain(value: Any) -> str:
    raw = _s(value).lower().strip(".")
    if not raw:
        return ""
    if "://" in raw:
        try:
            raw = (urlsplit(raw).hostname or "").lower().strip(".")
        except Exception:
            return ""
    if raw.startswith("www."):
        raw = raw[4:]
    parts = [part for part in raw.split(".") if part]
    if len(parts) < 2:
        return ""
    suffix2 = ".".join(parts[-2:])
    if suffix2 in _MULTI_PART_PUBLIC_SUFFIXES and len(parts) >= 3:
        return ".".join(parts[-3:])
    return suffix2


def _same_official_domain(url: Any, official_domain: str) -> bool:
    safe_url = _safe_https_url(url)
    if not safe_url or not official_domain:
        return False
    try:
        host = urlsplit(safe_url).hostname or ""
    except Exception:
        return False
    return _base_domain(host) == _base_domain(official_domain)


def _official_source_item(item: Any, official_domain: str) -> dict[str, str] | None:
    if isinstance(item, str):
        row = {"url": item}
    else:
        row = _as_dict(item)
    url = _safe_https_url(row.get("url") or row.get("source_url") or row.get("link"))
    if not _same_official_domain(url, official_domain):
        return None
    supports = _s(row.get("supports") or row.get("evidence_for") or row.get("type") or "program").lower()
    if supports not in {"program", "academic", "language", "documents", "deadline"}:
        supports = "program"
    labels = {
        "program": "项目介绍",
        "academic": "学术要求",
        "language": "语言要求",
        "documents": "申请材料",
        "deadline": "截止日期",
    }
    return {"label": labels[supports], "url": url, "supports": supports}


def _recommendation_deadline(item: Any, official_domain: str) -> dict[str, str] | None:
    row = _as_dict(item)
    if not row:
        return None
    source_url = _safe_https_url(row.get("source_url") or row.get("url"))
    if not _same_official_domain(source_url, official_domain):
        return None
    label = _s(row.get("label") or row.get("title") or "申请截止日期")[:120]
    date = _s(row.get("date") or row.get("due_date") or row.get("deadline"))[:80]
    intake = _s(row.get("intake") or row.get("term"))[:100]
    note = _s(row.get("note") or row.get("notes"))[:280]
    if not date and not note:
        return None
    return {
        "label": label or "申请截止日期",
        "date": date,
        "intake": intake,
        "note": note,
        "source_url": source_url,
    }
