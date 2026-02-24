"""MACRO module — Macro Trends & Event Studies endpoints."""

from fastapi import APIRouter, Query
from db.engine import db
from db.cache import cache

router = APIRouter(prefix="/macro", tags=["Macro"])


@router.get("/volume-timeline")
def volume_timeline(
    granularity: str = Query("month", enum=["day", "week", "month", "quarter"]),
    platform: str = Query("kalshi", enum=["kalshi", "polymarket", "all"]),
):
    """Total trading volume over time with trend data."""
    cache_key = f"macro_volume_{granularity}_{platform}"
    cached = cache.get(cache_key)
    if cached:
        return {"data": cached, "cached": True}

    date_trunc = granularity
    sql = f"""
    SELECT
        DATE_TRUNC('{date_trunc}', created_time) as period,
        COUNT(*) as trade_count,
        SUM(count * yes_price) / 100 as volume_dollars,
        COUNT(DISTINCT ticker) as active_markets,
        AVG(yes_price) as avg_price
    FROM kalshi_trades
    GROUP BY period
    ORDER BY period
    """
    try:
        result = db.query(sql)
        cache.set(cache_key, result)
        return {"data": result, "cached": False}
    except Exception as e:
        return {"error": str(e), "data": []}


@router.get("/category-evolution")
def category_evolution(
    granularity: str = Query("quarter", enum=["month", "quarter", "year"]),
):
    """How category volumes shift over time."""
    cache_key = f"macro_cat_evolution_{granularity}"
    cached = cache.get(cache_key)
    if cached:
        return {"data": cached, "cached": True}

    sql = f"""
    SELECT
        DATE_TRUNC('{granularity}', t.created_time) as period,
        m.category,
        COUNT(*) as trade_count,
        SUM(t.count * t.yes_price) / 100 as volume_dollars,
        COUNT(DISTINCT t.ticker) as n_markets
    FROM kalshi_trades t
    JOIN kalshi_markets m ON t.ticker = m.ticker
    GROUP BY period, m.category
    ORDER BY period, volume_dollars DESC
    """
    try:
        result = db.query(sql)
        cache.set(cache_key, result)
        return {"data": result, "cached": False}
    except Exception as e:
        return {"error": str(e), "data": []}


@router.get("/market-creation-rate")
def market_creation_rate(
    granularity: str = Query("month", enum=["week", "month", "quarter"]),
):
    """Rate of new market creation over time."""
    sql = f"""
    SELECT
        DATE_TRUNC('{granularity}', open_time) as period,
        category,
        COUNT(*) as new_markets
    FROM kalshi_markets
    WHERE open_time IS NOT NULL
    GROUP BY period, category
    ORDER BY period, new_markets DESC
    """
    try:
        result = db.query(sql)
        return {"data": result}
    except Exception as e:
        return {"error": str(e), "data": []}


@router.get("/event-study")
def event_study(
    event_date: str = Query(..., description="YYYY-MM-DD of the event"),
    window_days: int = Query(30, ge=1, le=180),
    category: str | None = None,
):
    """Event study: volume and activity around a specific date."""
    category_filter = "AND m.category = $3" if category else ""
    sql = f"""
    SELECT
        DATE(t.created_time) as date,
        COUNT(*) as trade_count,
        SUM(t.count * t.yes_price) / 100 as volume_dollars,
        COUNT(DISTINCT t.ticker) as active_markets,
        AVG(t.yes_price) as avg_price
    FROM kalshi_trades t
    JOIN kalshi_markets m ON t.ticker = m.ticker
    WHERE DATE(t.created_time) BETWEEN
        DATE '{event_date}' - INTERVAL '{window_days} days'
        AND DATE '{event_date}' + INTERVAL '{window_days} days'
    {category_filter}
    GROUP BY date
    ORDER BY date
    """
    params = [category] if category else None
    try:
        result = db.query(sql, params)
        # Add event marker
        return {
            "data": result,
            "event_date": event_date,
            "window_days": window_days,
        }
    except Exception as e:
        return {"error": str(e), "data": []}


@router.get("/summary-stats")
def summary_stats():
    """High-level summary statistics for the entire dataset."""
    cache_key = "macro_summary_stats"
    cached = cache.get(cache_key)
    if cached:
        return {"data": cached, "cached": True}

    sql = """
    SELECT
        COUNT(*) as total_trades,
        SUM(count * yes_price) / 100 as total_volume_dollars,
        COUNT(DISTINCT ticker) as total_markets,
        MIN(created_time) as earliest_trade,
        MAX(created_time) as latest_trade,
        AVG(count * yes_price) / 100 as avg_trade_size_dollars
    FROM kalshi_trades
    """
    try:
        result = db.query(sql)
        cache.set(cache_key, result)
        return {"data": result[0] if result else {}, "cached": False}
    except Exception as e:
        return {"error": str(e), "data": {}}
