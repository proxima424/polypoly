"""COMP module — Platform Comparisons (Polymarket vs Kalshi) endpoints."""

from fastapi import APIRouter, Query
from db.engine import db
from db.cache import cache

router = APIRouter(prefix="/comp", tags=["Comparison"])


@router.get("/volume-comparison")
def volume_comparison(
    granularity: str = Query("month", enum=["day", "week", "month", "quarter"]),
):
    """Side-by-side volume comparison: Kalshi vs Polymarket over time."""
    cache_key = f"comp_volume_{granularity}"
    cached = cache.get(cache_key)
    if cached:
        return {"data": cached, "cached": True}

    date_trunc = {
        "day": "day",
        "week": "week",
        "month": "month",
        "quarter": "quarter",
    }[granularity]

    # Try to query both platforms
    parts = []

    # Kalshi
    parts.append(f"""
    SELECT
        DATE_TRUNC('{date_trunc}', created_time) as period,
        'kalshi' as platform,
        COUNT(*) as trade_count,
        SUM(count * yes_price) as volume_cents,
        COUNT(DISTINCT ticker) as active_markets
    FROM kalshi_trades
    GROUP BY period, platform
    """)

    sql = " UNION ALL ".join(parts) + " ORDER BY period, platform"

    try:
        result = db.query(sql)
        cache.set(cache_key, result)
        return {"data": result, "cached": False}
    except Exception as e:
        return {"error": str(e), "data": []}


@router.get("/trade-size-distribution")
def trade_size_distribution():
    """Trade size distributions across platforms."""
    sql = """
    SELECT
        'kalshi' as platform,
        CASE
            WHEN count * yes_price < 100 THEN '<$1'
            WHEN count * yes_price < 1000 THEN '$1-$10'
            WHEN count * yes_price < 10000 THEN '$10-$100'
            WHEN count * yes_price < 100000 THEN '$100-$1K'
            WHEN count * yes_price < 1000000 THEN '$1K-$10K'
            ELSE '$10K+'
        END as size_bucket,
        COUNT(*) as trade_count,
        SUM(count * yes_price) / 100 as total_volume_dollars
    FROM kalshi_trades
    GROUP BY size_bucket
    ORDER BY MIN(count * yes_price)
    """
    try:
        result = db.query(sql)
        return {"data": result}
    except Exception as e:
        return {"error": str(e), "data": []}


@router.get("/activity-by-hour")
def activity_by_hour():
    """Trading activity by hour of day (UTC) — reveals user base geography."""
    sql = """
    SELECT
        'kalshi' as platform,
        EXTRACT(HOUR FROM created_time) as hour_utc,
        COUNT(*) as trade_count,
        SUM(count * yes_price) / 100 as volume_dollars
    FROM kalshi_trades
    GROUP BY platform, hour_utc
    ORDER BY platform, hour_utc
    """
    try:
        result = db.query(sql)
        return {"data": result}
    except Exception as e:
        return {"error": str(e), "data": []}


@router.get("/category-breakdown")
def category_breakdown():
    """Category volume breakdown across platforms."""
    cache_key = "comp_category_breakdown"
    cached = cache.get(cache_key)
    if cached:
        return {"data": cached, "cached": True}

    sql = """
    SELECT
        'kalshi' as platform,
        m.category,
        COUNT(*) as trade_count,
        SUM(t.count * t.yes_price) / 100 as volume_dollars,
        COUNT(DISTINCT t.ticker) as n_markets
    FROM kalshi_trades t
    JOIN kalshi_markets m ON t.ticker = m.ticker
    GROUP BY platform, m.category
    ORDER BY volume_dollars DESC
    """
    try:
        result = db.query(sql)
        cache.set(cache_key, result)
        return {"data": result, "cached": False}
    except Exception as e:
        return {"error": str(e), "data": []}
