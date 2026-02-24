"""PRED module — Accuracy & Predictive Power endpoints."""

from fastapi import APIRouter, Query
from db.engine import db
from db.cache import cache

router = APIRouter(prefix="/pred", tags=["Prediction"])


@router.get("/calibration")
def calibration_curve(
    platform: str = Query("kalshi", enum=["kalshi", "polymarket"]),
    bucket_size: int = Query(5, ge=1, le=10),
):
    """Calibration curve: implied probability vs actual win rate."""
    cache_key = f"pred_calibration_{platform}_{bucket_size}"
    cached = cache.get(cache_key)
    if cached:
        return {"data": cached, "cached": True}

    sql = f"""
    WITH resolved AS (
        SELECT ticker, result
        FROM kalshi_markets
        WHERE status = 'finalized' AND result IN ('yes', 'no')
        AND volume > 100
    ),
    all_positions AS (
        -- Taker YES positions
        SELECT
            t.yes_price as price,
            CASE WHEN m.result = 'yes' THEN 1 ELSE 0 END as won
        FROM kalshi_trades t
        JOIN resolved m ON t.ticker = m.ticker
        WHERE t.taker_side = 'yes'

        UNION ALL

        -- Taker NO positions (mapped to cost basis)
        SELECT
            t.no_price as price,
            CASE WHEN m.result = 'no' THEN 1 ELSE 0 END as won
        FROM kalshi_trades t
        JOIN resolved m ON t.ticker = m.ticker
        WHERE t.taker_side = 'no'
    )
    SELECT
        FLOOR(price / {bucket_size}) * {bucket_size} + {bucket_size}/2.0 as price_midpoint,
        FLOOR(price / {bucket_size}) * {bucket_size} as bucket_low,
        FLOOR(price / {bucket_size}) * {bucket_size} + {bucket_size} as bucket_high,
        AVG(won) * 100 as actual_win_rate,
        AVG(price) as avg_implied_probability,
        AVG(won) * 100 - AVG(price) as mispricing_pp,
        COUNT(*) as n_trades
    FROM all_positions
    WHERE price BETWEEN 1 AND 99
    GROUP BY FLOOR(price / {bucket_size})
    ORDER BY price_midpoint
    """
    try:
        result = db.query(sql)
        cache.set(cache_key, result)
        return {"data": result, "cached": False}
    except Exception as e:
        return {"error": str(e), "data": []}


@router.get("/brier-scores")
def brier_scores_by_category():
    """Brier scores by market category — lower is better (more accurate)."""
    cache_key = "pred_brier_by_category"
    cached = cache.get(cache_key)
    if cached:
        return {"data": cached, "cached": True}

    sql = """
    WITH resolved AS (
        SELECT ticker, result, category
        FROM kalshi_markets
        WHERE status = 'finalized' AND result IN ('yes', 'no')
        AND volume > 100
    ),
    scored AS (
        SELECT
            m.category,
            POWER(
                t.yes_price / 100.0 - CASE WHEN m.result = 'yes' THEN 1.0 ELSE 0.0 END,
                2
            ) as brier_component
        FROM kalshi_trades t
        JOIN resolved m ON t.ticker = m.ticker
    )
    SELECT
        category,
        AVG(brier_component) as brier_score,
        COUNT(*) as n_trades,
        COUNT(DISTINCT ticker) as n_markets
    FROM scored
    GROUP BY category
    ORDER BY brier_score
    """
    try:
        result = db.query(sql)
        cache.set(cache_key, result)
        return {"data": result, "cached": False}
    except Exception as e:
        return {"error": str(e), "data": []}


@router.get("/longshot-bias")
def longshot_bias():
    """Longshot bias quantification: mispricing at every price level."""
    cache_key = "pred_longshot_bias"
    cached = cache.get(cache_key)
    if cached:
        return {"data": cached, "cached": True}

    sql = """
    WITH resolved AS (
        SELECT ticker, result
        FROM kalshi_markets
        WHERE status = 'finalized' AND result IN ('yes', 'no')
        AND volume > 100
    ),
    all_positions AS (
        SELECT
            CASE WHEN t.taker_side = 'yes' THEN t.yes_price ELSE t.no_price END as price,
            CASE WHEN t.taker_side = m.result THEN 1 ELSE 0 END as won
        FROM kalshi_trades t
        JOIN resolved m ON t.ticker = m.ticker

        UNION ALL

        SELECT
            CASE WHEN t.taker_side = 'yes' THEN t.no_price ELSE t.yes_price END as price,
            CASE WHEN t.taker_side != m.result THEN 1 ELSE 0 END as won
        FROM kalshi_trades t
        JOIN resolved m ON t.ticker = m.ticker
    )
    SELECT
        price,
        price / 100.0 as implied_probability,
        AVG(won) * 100 as actual_win_rate,
        AVG(won) * 100 - price as mispricing_pp,
        -- Mispricing as percentage of implied
        (AVG(won) * 100 - price) / NULLIF(price, 0) * 100 as mispricing_pct,
        COUNT(*) as n_trades
    FROM all_positions
    WHERE price BETWEEN 1 AND 99
    GROUP BY price
    ORDER BY price
    """
    try:
        result = db.query(sql)
        cache.set(cache_key, result)
        return {"data": result, "cached": False}
    except Exception as e:
        return {"error": str(e), "data": []}


@router.get("/win-rate-by-price")
def win_rate_by_price(bucket_size: int = Query(5, ge=1, le=10)):
    """Win rate vs implied probability at each price level."""
    sql = f"""
    WITH resolved AS (
        SELECT ticker, result
        FROM kalshi_markets
        WHERE status = 'finalized' AND result IN ('yes', 'no')
        AND volume > 100
    ),
    all_positions AS (
        SELECT
            CASE WHEN t.taker_side = 'yes' THEN t.yes_price ELSE t.no_price END as price,
            CASE WHEN t.taker_side = m.result THEN 1 ELSE 0 END as won
        FROM kalshi_trades t
        JOIN resolved m ON t.ticker = m.ticker

        UNION ALL

        SELECT
            CASE WHEN t.taker_side = 'yes' THEN t.no_price ELSE t.yes_price END as price,
            CASE WHEN t.taker_side != m.result THEN 1 ELSE 0 END as won
        FROM kalshi_trades t
        JOIN resolved m ON t.ticker = m.ticker
    )
    SELECT
        FLOOR(price / {bucket_size}) * {bucket_size} as price_bucket,
        AVG(won) * 100 as actual_win_rate,
        AVG(price) as implied_probability,
        COUNT(*) as n_trades
    FROM all_positions
    WHERE price BETWEEN 1 AND 99
    GROUP BY FLOOR(price / {bucket_size})
    ORDER BY price_bucket
    """
    try:
        result = db.query(sql)
        return {"data": result}
    except Exception as e:
        return {"error": str(e), "data": []}
