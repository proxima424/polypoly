"""Application configuration via environment variables."""

from pathlib import Path
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """Global settings loaded from .env or environment."""

    # Paths
    data_dir: Path = Path(__file__).parent.parent / "data"
    cache_dir: Path = Path(__file__).parent.parent / "cache"

    # Server
    host: str = "0.0.0.0"
    port: int = 8000
    reload: bool = False
    cors_origins: list[str] = ["http://localhost:3000", "http://localhost:8000"]

    # DuckDB
    duckdb_threads: int = 4
    duckdb_memory_limit: str = "8GB"

    # Cache TTL (seconds)
    cache_ttl: int = 3600  # 1 hour default

    model_config = {"env_file": ".env", "env_prefix": "PT_"}

    @property
    def kalshi_markets_path(self) -> str:
        return str(self.data_dir / "kalshi" / "markets" / "*.parquet")

    @property
    def kalshi_trades_path(self) -> str:
        return str(self.data_dir / "kalshi" / "trades" / "*.parquet")

    @property
    def polymarket_markets_path(self) -> str:
        return str(self.data_dir / "polymarket" / "markets" / "*.parquet")

    @property
    def polymarket_trades_path(self) -> str:
        return str(self.data_dir / "polymarket" / "trades" / "*.parquet")

    @property
    def polymarket_blocks_path(self) -> str:
        return str(self.data_dir / "polymarket" / "blocks" / "*.parquet")


settings = Settings()
