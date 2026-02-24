"""MICRO module — Market Microstructure & Efficiency endpoints."""

from fastapi import APIRouter, Query
from db.engine import db
from db.cache import cache

router = APIRouter(prefix="/micro", tags=["Microstructure"])


@router.get("/maker-taker-gap")
def maker_taker_gap_by_category():
    """Maker-Taker return gap by market category (Becker's key finding)."""
    cache_key = "micro_maker_taker_gap_by_category"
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
    enriched AS (
        SELECT
            m.category,
            CASE WHEN t.taker_side = 'yes' THEN t.yes_price ELSE t.no_price END as taker_price,
            CASE WHEN t.taker_side = 'yes' THEN t.no_price ELSE t.yes_price END as maker_price,
            CASE WHEN t.taker_side = m.result THEN 1 ELSE 0 END as taker_won,
            CASE WHEN t.taker_side != m.result THEN 1 ELSE 0 END as maker_won
        FROM kalshi_trades t
        JOIN resolved m ON t.ticker = m.ticker
    )
    SELECT
        category,
        AVG((100.0 * taker_won - taker_price) / taker_price) * 100 as taker_return_pct,
        AVG((100.0 * maker_won - maker_price) / maker_price) * 100 as maker_return_pct,
        AVG((100.0 * maker_won - maker_price) / maker_price) * 100
            - AVG((100.0 * taker_won - taker_price) / taker_price) * 100 as gap_pp,
        COUNT(*) as n_trades
    FROM enriched
    GROUP BY category
    ORDER BY gap_pp DESC
    """
    try:
        result = db.query(sql)
        cache.set(cache_key, result)
        return {"data": result, "cached": False}
    except Exception as e:
        return {"error": str(e), "data": []}


@router.get("/price-impact")
def price_impact(
    platform: str = Query("kalshi", enum=["kalshi", "polymarket"]),
    min_notional: int = Query(1000, ge=100),
    window_trades: int = Query(5, ge=1, le=50),
):
    """Price impact of large trades — how whale orders move prices."""
    sql = f"""
    WITH large_trades AS (
        SELECT
            ticker,
            yes_price,
            count * yes_price as notional,
            taker_side,
            ROW_NUMBER() OVER (PARTITION BY ticker ORDER BY created_time) as trade_seq
        FROM kalshi_trades
        WHERE count * yes_price >= {min_notional}
    ),
    with_next AS (
        SELECT
            l.ticker,
            l.yes_price as trade_price,
            l.notional,
            l.taker_side,
            AVG(n.yes_price) as avg_next_price
        FROM large_trades l
        JOIN kalshi_trades n ON l.ticker = n.ticker
        WHERE n.yes_price IS NOT NULL
        GROUP BY l.ticker, l.yes_price, l.notional, l.taker_side
    )
    SELECT
        CASE
            WHEN notional < 5000 THEN '1k-5k'
            WHEN notional < 10000 THEN '5k-10k'
            WHEN notional < 50000 THEN '10k-50k'
            ELSE '50k+'
        END as size_bucket,
        AVG(avg_next_price - trade_price) as avg_price_impact,
        COUNT(*) as n_trades
    FROM with_next
    GROUP BY size_bucket
    ORDER BY size_bucket
    """
    try:
        result = db.query(sql)
        return {"data": result}
    except Exception as e:
        return {"error": str(e), "data": []}


@router.get("/order-flow-toxicity")
def order_flow_toxicity(
    category: str | None = None,
    price_bucket_size: int = Query(10, ge=5, le=20),
):
    """Order flow toxicity: measure adverse selection by price bucket."""
    category_filter = "AND m.category = $1" if category else ""
    sql = f"""
    WITH resolved AS (
        SELECT ticker, result, category
        FROM kalshi_markets
        WHERE status = 'finalized' AND result IN ('yes', 'no')
        AND volume > 100
        {category_filter}
    ),
    enriched AS (
        SELECT
            CASE WHEN t.taker_side = 'yes' THEN t.yes_price ELSE t.no_price END as price,
            CASE WHEN t.taker_side = m.result THEN 1 ELSE 0 END as taker_won,
            t.taker_side
        FROM kalshi_trades t
        JOIN resolved m ON t.ticker = m.ticker
    )
    SELECT
        FLOOR(price / {price_bucket_size}) * {price_bucket_size} as price_bucket,
        COUNT(*) as n_trades,
        AVG(taker_won) * 100 as taker_win_rate,
        (1 - AVG(taker_won)) * 100 as maker_win_rate,
        -- Toxicity: how much worse takers do vs implied odds
        AVG(taker_won) * 100 - AVG(price) as taker_mispricing_pp,
        SUM(CASE WHEN taker_side = 'yes' THEN 1 ELSE 0 END) * 100.0 / COUNT(*) as yes_pct
    FROM enriched
    GROUP BY price_bucket
    ORDER BY price_bucket
    """
    params = [category] if category else None
    try:
        result = db.query(sql, params)
        return {"data": result}
    except Exception as e:
        return {"error": str(e), "data": []}


@router.get("/yes-no-asymmetry")
def yes_no_asymmetry():
    """YES/NO return asymmetry — the 'Optimism Tax' by price level."""
    sql = """
    WITH resolved AS (
        SELECT ticker, result
        FROM kalshi_markets
        WHERE status = 'finalized' AND result IN ('yes', 'no')
        AND volume > 100
    ),
    yes_trades AS (
        SELECT
            t.yes_price as price,
            CASE WHEN m.result = 'yes' THEN 1 ELSE 0 END as won
        FROM kalshi_trades t
        JOIN resolved m ON t.ticker = m.ticker
        WHERE t.taker_side = 'yes'
    ),
    no_trades AS (
        SELECT
            t.no_price as price,
            CASE WHEN m.result = 'no' THEN 1 ELSE 0 END as won
        FROM kalshi_trades t
        JOIN resolved m ON t.ticker = m.ticker
        WHERE t.taker_side = 'no'
    )
    SELECT
        price,
        'yes' as side,
        AVG(won) * 100 as win_rate,
        AVG((100.0 * won - price) / price) * 100 as excess_return_pct,
        COUNT(*) as n_trades
    FROM yes_trades
    GROUP BY price
    HAVING COUNT(*) >= 100

    UNION ALL

    SELECT
        price,
        'no' as side,
        AVG(won) * 100 as win_rate,
        AVG((100.0 * won - price) / price) * 100 as excess_return_pct,
        COUNT(*) as n_trades
    FROM no_trades
    GROUP BY price
    HAVING COUNT(*) >= 100

    ORDER BY price, side
    """
    try:
        result = db.query(sql)
        return {"data": result}
    except Exception as e:
        return {"error": str(e), "data": []}
