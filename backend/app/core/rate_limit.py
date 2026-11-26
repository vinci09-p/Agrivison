"""Simple in-memory sliding-window rate limiter for API protection."""

from collections import defaultdict, deque
from threading import Lock
import time


class SlidingWindowRateLimiter:
    """Tracks per-client request timestamps inside a rolling time window."""

    def __init__(self, max_requests: int, window_seconds: int) -> None:
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._buckets: dict[str, deque[float]] = defaultdict(deque)
        self._lock = Lock()

    def check_allowed(self, client_key: str) -> tuple[bool, int]:
        """Return (allowed, retry_after_seconds) for the given client identifier."""
        now = time.monotonic()
        cutoff = now - self.window_seconds

        with self._lock:
            timestamps = self._buckets[client_key]
            while timestamps and timestamps[0] <= cutoff:
                timestamps.popleft()

            if len(timestamps) >= self.max_requests:
                oldest = timestamps[0]
                retry_after = max(1, int(self.window_seconds - (now - oldest)) + 1)
                return False, retry_after

            timestamps.append(now)
            return True, 0

    def reset(self) -> None:
        """Clear recorded request buckets (useful for isolated tests)."""
        with self._lock:
            self._buckets.clear()
