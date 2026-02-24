"""Simple file-based query cache for expensive aggregations."""

import json
import hashlib
import time
from pathlib import Path
from config import settings


class QueryCache:
    """File-based cache for DuckDB query results with TTL expiration."""

    def __init__(self, cache_dir: Path | None = None, ttl: int | None = None):
        self.cache_dir = cache_dir or settings.cache_dir
        self.ttl = ttl or settings.cache_ttl
        self.cache_dir.mkdir(parents=True, exist_ok=True)

    def _key(self, sql: str, params: list | None = None) -> str:
        raw = sql + json.dumps(params or [], default=str)
        return hashlib.sha256(raw.encode()).hexdigest()

    def _path(self, key: str) -> Path:
        return self.cache_dir / f"{key}.json"

    def get(self, sql: str, params: list | None = None) -> list[dict] | None:
        key = self._key(sql, params)
        path = self._path(key)
        if not path.exists():
            return None
        try:
            data = json.loads(path.read_text())
            if time.time() - data["ts"] > self.ttl:
                path.unlink(missing_ok=True)
                return None
            return data["result"]
        except (json.JSONDecodeError, KeyError):
            path.unlink(missing_ok=True)
            return None

    def set(self, sql: str, result: list[dict], params: list | None = None) -> None:
        key = self._key(sql, params)
        path = self._path(key)
        data = {"ts": time.time(), "result": result}
        path.write_text(json.dumps(data, default=str))

    def invalidate_all(self) -> int:
        count = 0
        for f in self.cache_dir.glob("*.json"):
            f.unlink()
            count += 1
        return count


cache = QueryCache()
