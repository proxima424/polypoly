"""SEARCH module — Full-text market search and global query endpoints."""

from fastapi import APIRouter, Query
from db.engine import db

router = APIRouter(prefix="/search", tags=["Search"])


@router.get("/markets")
def search_markets(
    q: str = Query(..., min_length=2, description="Search query"),
    platform: str = Query("all", enum=["kalshi", "polymarket", "all"]),
    status: str = Query("all", enum=["all", "open", "finalized", "closed"]),
    category: str | None = None,
    sort_by: str = Query("volume", enum=["volume", "title", "close_time"]),
    limit: int = Query(50, ge=1, le=500),
    offset: int = Query(0, ge=0),
):
    """Full-text search across all markets."""
    filters = []
    if status != "all":
        filters.append(f"status = '{status}'")
    if category:
        filters.append(f"category = '{category}'")

    where_clause = " AND ".join(filters) if filters else "1=1"

    # Search Kalshi markets
    sql = f"""
    SELECT
        ticker,
        title,
        category,
        status,
        result,
        volume,
        open_time,
        close_time,
        yes_price,
        no_price,
        'kalshi' as platform
    FROM kalshi_markets
    WHERE (title ILIKE '%' || $1 || '%' OR ticker ILIKE '%' || $1 || '%')
    AND {where_clause}
    ORDER BY {sort_by} DESC NULLS LAST
    LIMIT {limit}
    OFFSET {offset}
    """
    try:
        result = db.query(sql, [q])
        return {
            "data": result,
            "query": q,
            "count": len(result),
            "offset": offset,
            "limit": limit,
        }
    except Exception as e:
        return {"error": str(e), "data": []}


@router.get("/markets/{ticker}")
def get_market(ticker: str):
    """Get detailed market info by ticker."""
    sql = """
    SELECT *
    FROM kalshi_markets
    WHERE ticker = $1
    """
    try:
        result = db.query(sql, [ticker])
        if not result:
            return {"error": "Market not found", "data": None}
        return {"data": result[0]}
    except Exception as e:
        return {"error": str(e), "data": None}


@router.get("/markets/{ticker}/trades")
def get_market_trades(
    ticker: str,
    limit: int = Query(1000, ge=1, le=10000),
    offset: int = Query(0, ge=0),
):
    """Get trade history for a specific market."""
    sql = f"""
    SELECT *
    FROM kalshi_trades
    WHERE ticker = $1
    ORDER BY created_time DESC
    LIMIT {limit}
    OFFSET {offset}
    """
    try:
        result = db.query(sql, [ticker])
        return {"data": result, "ticker": ticker, "count": len(result)}
    except Exception as e:
        return {"error": str(e), "data": []}


@router.get("/categories")
def list_categories():
    """List all available market categories."""
    sql = """
    SELECT
        category,
        COUNT(*) as market_count,
        SUM(volume) as total_volume,
        COUNT(CASE WHEN status = 'finalized' THEN 1 END) as resolved_count,
        COUNT(CASE WHEN status != 'finalized' THEN 1 END) as open_count
    FROM kalshi_markets
    GROUP BY category
    ORDER BY total_volume DESC
    """
    try:
        result = db.query(sql)
        return {"data": result}
    except Exception as e:
        return {"error": str(e), "data": []}


@router.get("/stats")
def global_stats():
    """Global dataset statistics for the status bar."""
    sql = """
    SELECT
        (SELECT COUNT(*) FROM kalshi_trades) as kalshi_trades,
        (SELECT COUNT(*) FROM kalshi_markets) as kalshi_markets,
        (SELECT SUM(count * yes_price) / 10000 FROM kalshi_trades) as kalshi_volume_dollars,
        (SELECT MIN(created_time) FROM kalshi_trades) as earliest,
        (SELECT MAX(created_time) FROM kalshi_trades) as latest
    """
    try:
        result = db.query(sql)
        return {"data": result[0] if result else {}}
    except Exception as e:
        return {"error": str(e), "data": {}}
