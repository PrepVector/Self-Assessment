"""
report_status_store.py
======================
Lightweight, thread-safe, in-memory status and payload store for assessment
report-generation jobs with automatic TTL expiration.

Eliminates per-assessment disk writes while supporting:
  • Real-time progress polling (GET /api/report-status/{id})
  • Idempotent retries (POST /api/retry-report/{id})
  • Concurrent submission tracking and job deduplication

Supported stages:
  • "received"    — Assessment responses logged and acknowledged.
  • "analysing"   — Calculating domain scores, skill classification & AI insights.
  • "generating"  — Rendering Playwright PDF (or executing legacy fallback).
  • "completed"   — Valid PDF exists and is ready for download/email.
  • "failed"      — All generation attempts failed.

Supported overall statuses:
  • "processing"
  • "completed"
  • "failed"
"""

from __future__ import annotations

import threading
import time
from datetime import datetime, timezone
from typing import Any, Optional

# Default TTL: 2 hours (7200 seconds) — ample time for candidate review, retry, and email
DEFAULT_TTL_SECONDS: int = 7200

# Thread-safe in-memory stores
_LOCK = threading.Lock()
_STATUS_STORE: dict[str, dict[str, Any]] = {}
_PAYLOAD_STORE: dict[str, dict[str, Any]] = {}
_EXPIRES_AT: dict[str, float] = {}
_ACTIVE_JOBS: set[str] = set()


def _evict_expired_locked(now: float) -> None:
    """Evicts expired records. Must be called while holding _LOCK."""
    expired_ids = [aid for aid, exp in _EXPIRES_AT.items() if exp <= now]
    for aid in expired_ids:
        _STATUS_STORE.pop(aid, None)
        _PAYLOAD_STORE.pop(aid, None)
        _EXPIRES_AT.pop(aid, None)
        _ACTIVE_JOBS.discard(aid)


def is_job_active(assessment_id: str) -> bool:
    """Checks whether a generation task is currently actively executing."""
    with _LOCK:
        return assessment_id in _ACTIVE_JOBS


def register_job(assessment_id: str) -> bool:
    """
    Registers an assessment ID as active.
    Returns True if successfully registered, False if already active.
    """
    with _LOCK:
        if assessment_id in _ACTIVE_JOBS:
            return False
        _ACTIVE_JOBS.add(assessment_id)
        return True


def deregister_job(assessment_id: str) -> None:
    """Deregisters an assessment ID from the active jobs set."""
    with _LOCK:
        _ACTIVE_JOBS.discard(assessment_id)


def save_payload(
    assessment_id: str,
    payload: dict[str, Any],
    ttl_seconds: int = DEFAULT_TTL_SECONDS,
) -> None:
    """
    Saves the submission payload in memory so a retry can run without re-submitting.
    """
    now = time.time()
    with _LOCK:
        _evict_expired_locked(now)
        _PAYLOAD_STORE[assessment_id] = dict(payload)
        _EXPIRES_AT[assessment_id] = now + max(ttl_seconds, 60)


def load_payload(assessment_id: str) -> Optional[dict[str, Any]]:
    """
    Retrieves the saved submission payload for retry, if still active and unexpired.
    """
    now = time.time()
    with _LOCK:
        exp = _EXPIRES_AT.get(assessment_id, 0)
        if exp and exp <= now:
            _STATUS_STORE.pop(assessment_id, None)
            _PAYLOAD_STORE.pop(assessment_id, None)
            _EXPIRES_AT.pop(assessment_id, None)
            _ACTIVE_JOBS.discard(assessment_id)
            return None
        payload = _PAYLOAD_STORE.get(assessment_id)
        return dict(payload) if payload is not None else None


def get_status(assessment_id: str) -> Optional[dict[str, Any]]:
    """
    Reads the current status document for an assessment_id from memory.
    Returns None if the job is unknown or has expired.
    """
    now = time.time()
    with _LOCK:
        exp = _EXPIRES_AT.get(assessment_id, 0)
        if exp and exp <= now:
            _STATUS_STORE.pop(assessment_id, None)
            _PAYLOAD_STORE.pop(assessment_id, None)
            _EXPIRES_AT.pop(assessment_id, None)
            _ACTIVE_JOBS.discard(assessment_id)
            return None
        doc = _STATUS_STORE.get(assessment_id)
        return dict(doc) if doc is not None else None


def update_status(
    assessment_id: str,
    stage: str,
    status: str = "processing",
    message: str = "",
    download_url: Optional[str] = None,
    filename: Optional[str] = None,
    error: Optional[str] = None,
    ttl_seconds: int = DEFAULT_TTL_SECONDS,
) -> dict[str, Any]:
    """
    Updates the in-memory job status and refreshes its TTL.
    Returns the updated status document.
    """
    now = time.time()
    now_iso = datetime.now(timezone.utc).isoformat()

    with _LOCK:
        _evict_expired_locked(now)

        current_data = _STATUS_STORE.get(assessment_id, {})
        created_at = current_data.get("created_at", now_iso)

        doc: dict[str, Any] = {
            "assessment_id": assessment_id,
            "status":        status,
            "stage":         stage,
            "message":       message or current_data.get("message", ""),
            "download_url":  download_url if download_url is not None else current_data.get("download_url"),
            "filename":      filename if filename is not None else current_data.get("filename"),
            "error":         error if error is not None else current_data.get("error"),
            "created_at":    created_at,
            "updated_at":    now_iso,
        }

        _STATUS_STORE[assessment_id] = doc
        _EXPIRES_AT[assessment_id] = now + max(ttl_seconds, 60)
        return dict(doc)


def clear_store() -> None:
    """Resets all in-memory stores. Intended for isolated testing."""
    with _LOCK:
        _STATUS_STORE.clear()
        _PAYLOAD_STORE.clear()
        _EXPIRES_AT.clear()
        _ACTIVE_JOBS.clear()
