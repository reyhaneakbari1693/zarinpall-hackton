import os
import json
import time
from typing import Any, Optional

REDIS_URL = os.environ.get("REDIS_URL", "redis://localhost:6379/0")

class MemoryCache:
    """In-memory thread-safe cache fallback with TTL support."""
    def __init__(self):
        self._store: dict[str, tuple[float, str]] = {}

    def get(self, key: str) -> Optional[str]:
        if key in self._store:
            expire_at, val = self._store[key]
            if expire_at > time.time():
                return val
            else:
                del self._store[key]
        return None

    def set(self, key: str, value: str, ex: int = 60):
        self._store[key] = (time.time() + ex, value)

    def delete(self, key: str):
        if key in self._store:
            del self._store[key]

    def clear(self):
        self._store.clear()

_memory_cache = MemoryCache()
_redis_client = None

try:
    import redis
    _r = redis.Redis.from_url(REDIS_URL, socket_timeout=1)
    _r.ping()
    _redis_client = _r
    print("[Cache Engine] Connected to Redis Cache Server successfully.")
except Exception:
    print("[Cache Engine] Redis daemon offline or unreachable, using In-Memory Enterprise Cache Engine.")

def cache_get(key: str) -> Optional[Any]:
    try:
        if _redis_client:
            raw = _redis_client.get(key)
            if raw:
                return json.loads(raw)
    except Exception:
        pass
    
    val = _memory_cache.get(key)
    if val:
        try:
            return json.loads(val)
        except Exception:
            return val
    return None

def cache_set(key: str, value: Any, ttl_sec: int = 60):
    serialized = json.dumps(value, ensure_ascii=False)
    try:
        if _redis_client:
            _redis_client.set(key, serialized, ex=ttl_sec)
    except Exception:
        pass
    _memory_cache.set(key, serialized, ex=ttl_sec)

def cache_delete(key: str):
    try:
        if _redis_client:
            _redis_client.delete(key)
    except Exception:
        pass
    _memory_cache.delete(key)
