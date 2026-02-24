"""DuckDB engine — singleton connection manager for analytical queries on Parquet."""

import duckdb
from pathlib import Path
from config import settings


class DuckDBEngine:
    """Manages a single DuckDB connection with pre-registered views over Parquet files."""

    _instance: "DuckDBEngine | None" = None
    _conn: duckdb.DuckDBPyConnection | None = None

    def __new__(cls) -> "DuckDBEngine":
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance

    def connect(self) -> duckdb.DuckDBPyConnection:
        if self._conn is None:
            self._conn = duckdb.connect(database=":memory:")
            self._configure()
            self._register_views()
        return self._conn

    def _configure(self) -> None:
        assert self._conn is not None
        self._conn.execute(f"SET threads = {settings.duckdb_threads}")
        self._conn.execute(f"SET memory_limit = '{settings.duckdb_memory_limit}'")
        # Enable progress bar for long queries
        self._conn.execute("SET enable_progress_bar = true")

    def _register_views(self) -> None:
        """Register Parquet glob paths as virtual tables for easy querying."""
        assert self._conn is not None
        views = {
            "kalshi_markets": settings.kalshi_markets_path,
            "kalshi_trades": settings.kalshi_trades_path,
            "polymarket_markets": settings.polymarket_markets_path,
            "polymarket_trades": settings.polymarket_trades_path,
        }
        for view_name, parquet_glob in views.items():
            # Only register if files exist
            pattern_dir = Path(parquet_glob).parent
            if pattern_dir.exists() and any(pattern_dir.glob("*.parquet")):
                self._conn.execute(
                    f"CREATE OR REPLACE VIEW {view_name} AS SELECT * FROM read_parquet('{parquet_glob}')"
                )

        # Unified views combining both platforms
        self._create_unified_views()

    def _create_unified_views(self) -> None:
        """Create unified views that combine Kalshi and Polymarket data."""
        assert self._conn is not None

        # Check which platform views exist
        existing = set()
        for name in ["kalshi_markets", "kalshi_trades", "polymarket_markets", "polymarket_trades"]:
            try:
                self._conn.execute(f"SELECT 1 FROM {name} LIMIT 0")
                existing.add(name)
            except Exception:
                pass

        # Unified markets view
        parts = []
        if "kalshi_markets" in existing:
            parts.append(
                "SELECT *, 'kalshi' as platform FROM kalshi_markets"
            )
        if "polymarket_markets" in existing:
            parts.append(
                "SELECT *, 'polymarket' as platform FROM polymarket_markets"
            )
        if parts:
            union_sql = " UNION ALL ".join(parts)
            self._conn.execute(
                f"CREATE OR REPLACE VIEW all_markets AS {union_sql}"
            )

    def query(self, sql: str, params: list | None = None) -> list[dict]:
        """Execute SQL and return results as list of dicts."""
        conn = self.connect()
        if params:
            result = conn.execute(sql, params)
        else:
            result = conn.execute(sql)
        columns = [desc[0] for desc in result.description]
        rows = result.fetchall()
        return [dict(zip(columns, row)) for row in rows]

    def query_df(self, sql: str, params: list | None = None):
        """Execute SQL and return a pandas DataFrame."""
        conn = self.connect()
        if params:
            return conn.execute(sql, params).df()
        return conn.execute(sql).df()

    def close(self) -> None:
        if self._conn is not None:
            self._conn.close()
            self._conn = None


# Singleton instance
db = DuckDBEngine()
