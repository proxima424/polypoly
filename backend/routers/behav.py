"""BEHAV module — Behavioral & Economic Insights endpoints."""

from fastapi import APIRouter, Query
from db.engine import db
from db.cache import cache

router = APIRouter(prefix="/behav", tags=["Behavioral"])


@router.get("/convergence")
def price_convergence(
    hours_before: int = Query(168, ge=1, le=720),
    bucket_hours: int = Query(6, ge=1, le=24),
):
    """How prices converge to truth near resolution time."""
    cache_key = f"behav_convergence_{hours_before}_{bucket_hours}"
    cached = cache.get(cache_key)
    if cached:
        return {"data": cached, "cached": True}

    sql = f"""
    WITH resolved AS (
        SELECT ticker, result, close_time
        FROM kalshi_markets
        WHERE status = 'finalized' AND result IN ('yes', 'no')
        AND volume > 100
        AND close_time IS NOT NULL
    ),
    timed AS (
        SELECT
            EXTRACT(EPOCH FROM (m.close_time - t.created_time)) / 3600.0 as hours_before_close,
            ABS(
                t.yes_price / 100.0
                - CASE WHEN m.result = 'yes' THEN 1.0 ELSE 0.0 END
            ) as price_error,
            t.yes_price / 100.0 as implied_prob
        FROM kalshi_trades t
        JOIN resolved m ON t.ticker = m.ticker
        WHERE EXTRACT(EPOCH FROM (m.close_time - t.created_time)) / 3600.0 BETWEEN 0 AND {hours_before}
    )
    SELECT
        FLOOR(hours_before_close / {bucket_hours}) * {bucket_hours} as hours_bucket,
        AVG(price_error) as avg_absolute_error,
        AVG(implied_prob) as avg_implied_prob,
        STDDEV(price_error) as error_stddev,
        COUNT(*) as n_trades
    FROM timed
    GROUP BY hours_bucket
    ORDER BY hours_bucket DESC
    """
    try:
        result = db.query(sql)
        cache.set(cache_key, result)
        return {"data": result, "cached": False}
    except Exception as e:
        return {"error": str(e), "data": []}


@router.get("/favorite-longshot")
def favorite_longshot_bias(
    category: str | None = None,
):
    """Favorite-longshot bias: excess returns at each price bucket."""
    category_filter = "AND m.category = $1" if category else ""
    sql = f"""
    WITH resolved AS (
        SELECT ticker, result, category
        FROM kalshi_markets
        WHERE status = 'finalized' AND result IN ('yes', 'no')
        AND volume > 100
        {category_filter}
    ),
    positions AS (
        SELECT
            CASE WHEN t.taker_side = 'yes' THEN t.yes_price ELSE t.no_price END as price,
            CASE WHEN t.taker_side = m.result THEN 1 ELSE 0 END as won,
            t.count as contracts
        FROM kalshi_trades t
        JOIN resolved m ON t.ticker = m.ticker
    )
    SELECT
        CASE
            WHEN price BETWEEN 1 AND 10 THEN '1-10 (Longshots)'
            WHEN price BETWEEN 11 AND 20 THEN '11-20'
            WHEN price BETWEEN 21 AND 30 THEN '21-30'
            WHEN price BETWEEN 31 AND 40 THEN '31-40'
            WHEN price BETWEEN 41 AND 50 THEN '41-50'
            WHEN price BETWEEN 51 AND 60 THEN '51-60'
            WHEN price BETWEEN 61 AND 70 THEN '61-70'
            WHEN price BETWEEN 71 AND 80 THEN '71-80'
            WHEN price BETWEEN 81 AND 90 THEN '81-90'
            WHEN price BETWEEN 91 AND 99 THEN '91-99 (Favorites)'
        END as price_range,
        MIN(price) as range_low,
        AVG(price) as avg_implied_prob,
        AVG(won) * 100 as actual_win_rate,
        AVG(won) * 100 - AVG(price) as mispricing_pp,
        AVG((100.0 * won - price) / price) * 100 as avg_excess_return_pct,
        COUNT(*) as n_trades,
        SUM(contracts) as total_contracts
    FROM positions
    GROUP BY price_range, range_low
    ORDER BY range_low
    """
    params = [category] if category else None
    try:
        result = db.query(sql, params)
        return {"data": result}
    except Exception as e:
        return {"error": str(e), "data": []}


@router.get("/yes-preference")
def yes_preference():
    """Measure the YES preference (Optimism Tax) across price levels."""
    cache_key = "behav_yes_preference"
    cached = cache.get(cache_key)
    if cached:
        return {"data": cached, "cached": True}

    sql = """
    SELECT
        CASE WHEN taker_side = 'yes' THEN yes_price ELSE no_price END as price,
        taker_side,
        COUNT(*) as n_trades,
        SUM(count) as total_contracts
    FROM kalshi_trades
    GROUP BY price, taker_side
    ORDER BY price, taker_side
    """
    try:
        result = db.query(sql)
        cache.set(cache_key, result)
        return {"data": result, "cached": False}
    except Exception as e:
        return {"error": str(e), "data": []}


@router.get("/temporal-patterns")
def temporal_patterns():
    """Trading patterns by day of week and hour."""
    sql = """
    WITH resolved AS (
        SELECT ticker, result
        FROM kalshi_markets
        WHERE status = 'finalized' AND result IN ('yes', 'no')
        AND volume > 100
    )
    SELECT
        EXTRACT(DOW FROM t.created_time) as day_of_week,
        EXTRACT(HOUR FROM t.created_time) as hour_utc,
        COUNT(*) as trade_count,
        SUM(t.count * t.yes_price) / 100 as volume_dollars,
        AVG(CASE WHEN t.taker_side = m.result THEN 1.0 ELSE 0.0 END) * 100 as taker_win_rate
    FROM kalshi_trades t
    JOIN resolved m ON t.ticker = m.ticker
    GROUP BY day_of_week, hour_utc
    ORDER BY day_of_week, hour_utc
    """
    try:
        result = db.query(sql)
        return {"data": result}
    except Exception as e:
        return {"error": str(e), "data": []}


@router.get("/recency-bias")
def recency_bias():
    """Measure recency bias — do prices overreact to recent outcomes?"""
    sql = """
    WITH resolved AS (
        SELECT ticker, result, category, close_time
        FROM kalshi_markets
        WHERE status = 'finalized' AND result IN ('yes', 'no')
        AND volume > 100
    ),
    timed AS (
        SELECT
            m.category,
            t.yes_price as price,
            CASE WHEN m.result = 'yes' THEN 1 ELSE 0 END as actual,
            CASE
                WHEN EXTRACT(EPOCH FROM (m.close_time - t.created_time)) / 3600.0 < 1 THEN 'last_hour'
                WHEN EXTRACT(EPOCH FROM (m.close_time - t.created_time)) / 3600.0 < 24 THEN 'last_day'
                WHEN EXTRACT(EPOCH FROM (m.close_time - t.created_time)) / 3600.0 < 168 THEN 'last_week'
                ELSE 'earlier'
            END as time_bucket
        FROM kalshi_trades t
        JOIN resolved m ON t.ticker = m.ticker
        WHERE m.close_time IS NOT NULL
    )
    SELECT
        time_bucket,
        AVG(ABS(price / 100.0 - actual)) as avg_error,
        AVG(price) as avg_price,
        COUNT(*) as n_trades
    FROM timed
    GROUP BY time_bucket
    ORDER BY
        CASE time_bucket
            WHEN 'earlier' THEN 1
            WHEN 'last_week' THEN 2
            WHEN 'last_day' THEN 3
            WHEN 'last_hour' THEN 4
        END
    """
    try:
        result = db.query(sql)
        return {"data": result}
    except Exception as e:
        return {"error": str(e), "data": []}
