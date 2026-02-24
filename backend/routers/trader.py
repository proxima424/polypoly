"""TRADER module — Trader Behavior & Profitability endpoints."""

from fastapi import APIRouter, Query
from db.engine import db
from db.cache import cache

router = APIRouter(prefix="/trader", tags=["Trader"])


@router.get("/leaderboard")
def trader_leaderboard(
    platform: str = Query("kalshi", enum=["kalshi", "polymarket"]),
    limit: int = Query(100, ge=1, le=1000),
    sort_by: str = Query("pnl", enum=["pnl", "win_rate", "trade_count", "volume"]),
    category: str | None = None,
):
    """Top traders ranked by PnL, win rate, or volume."""
    cache_key_sql = f"leaderboard_{platform}_{limit}_{sort_by}_{category}"
    cached = cache.get(cache_key_sql)
    if cached:
        return {"data": cached, "cached": True}

    if platform == "kalshi":
        # Kalshi doesn't have wallet addresses, so we analyze by maker/taker role
        sql = f"""
        WITH resolved AS (
            SELECT ticker, result, category
            FROM kalshi_markets
            WHERE status = 'finalized' AND result IN ('yes', 'no')
            AND volume > 100
            {"AND category = $1" if category else ""}
        ),
        taker_trades AS (
            SELECT
                t.ticker,
                CASE WHEN t.taker_side = 'yes' THEN t.yes_price ELSE t.no_price END as price,
                CASE WHEN t.taker_side = m.result THEN 1 ELSE 0 END as won,
                t.count as contracts,
                t.taker_side as side,
                'taker' as role
            FROM kalshi_trades t
            JOIN resolved m ON t.ticker = m.ticker
        ),
        role_stats AS (
            SELECT
                role,
                COUNT(*) as trade_count,
                SUM(contracts) as total_contracts,
                SUM(CASE WHEN won = 1 THEN (100 - price) * contracts ELSE -price * contracts END) as pnl_cents,
                AVG(CASE WHEN won = 1 THEN 1.0 ELSE 0.0 END) * 100 as win_rate,
                SUM(price * contracts) as volume_cents
            FROM taker_trades
            GROUP BY role
        )
        SELECT * FROM role_stats
        ORDER BY {sort_by} DESC
        LIMIT {limit}
        """
        params = [category] if category else None
    else:
        # Polymarket has maker/taker addresses for per-trader analysis
        sql = f"""
        WITH resolved AS (
            SELECT *
            FROM polymarket_markets
            WHERE result IS NOT NULL
        ),
        trader_pnl AS (
            SELECT
                t.maker_address as address,
                COUNT(*) as trade_count,
                SUM(t.amount) as volume,
                100.0 * AVG(CASE WHEN
                    (t.side = 'buy' AND m.result = 'Yes') OR
                    (t.side = 'sell' AND m.result = 'No')
                    THEN 1.0 ELSE 0.0 END) as win_rate
            FROM polymarket_trades t
            JOIN resolved m ON t.market_slug = m.market_slug
            GROUP BY t.maker_address
            HAVING COUNT(*) >= 10
        )
        SELECT *
        FROM trader_pnl
        ORDER BY {sort_by} DESC
        LIMIT {limit}
        """
        params = None

    try:
        result = db.query(sql, params)
        cache.set(cache_key_sql, result)
        return {"data": result, "cached": False}
    except Exception as e:
        return {"error": str(e), "data": []}


@router.get("/wealth-concentration")
def wealth_concentration(platform: str = Query("kalshi", enum=["kalshi", "polymarket"])):
    """Wealth concentration metrics — how much profit the top X% captures."""
    sql = """
    WITH role_pnl AS (
        SELECT
            'taker' as role,
            SUM(CASE
                WHEN t.taker_side = m.result
                THEN (100 - CASE WHEN t.taker_side = 'yes' THEN t.yes_price ELSE t.no_price END) * t.count
                ELSE -(CASE WHEN t.taker_side = 'yes' THEN t.yes_price ELSE t.no_price END) * t.count
            END) as total_pnl,
            COUNT(*) as trade_count
        FROM kalshi_trades t
        JOIN kalshi_markets m ON t.ticker = m.ticker
        WHERE m.status = 'finalized' AND m.result IN ('yes', 'no') AND m.volume > 100
        GROUP BY role
    )
    SELECT * FROM role_pnl
    """
    try:
        result = db.query(sql)
        return {"data": result}
    except Exception as e:
        return {"error": str(e), "data": []}


@router.get("/maker-taker-split")
def maker_taker_split(
    category: str | None = None,
    price_min: int = Query(1, ge=1, le=99),
    price_max: int = Query(99, ge=1, le=99),
):
    """Maker vs Taker excess returns breakdown."""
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
            CASE WHEN t.taker_side = 'yes' THEN t.yes_price ELSE t.no_price END as taker_price,
            CASE WHEN t.taker_side = 'yes' THEN t.no_price ELSE t.yes_price END as maker_price,
            CASE WHEN t.taker_side = m.result THEN 1 ELSE 0 END as taker_won,
            CASE WHEN t.taker_side != m.result THEN 1 ELSE 0 END as maker_won,
            m.category
        FROM kalshi_trades t
        JOIN resolved m ON t.ticker = m.ticker
    )
    SELECT
        'taker' as role,
        AVG((100.0 * taker_won - taker_price) / taker_price) * 100 as avg_excess_return_pct,
        COUNT(*) as n_trades,
        AVG(taker_won) * 100 as win_rate
    FROM enriched
    WHERE taker_price BETWEEN {price_min} AND {price_max}

    UNION ALL

    SELECT
        'maker' as role,
        AVG((100.0 * maker_won - maker_price) / maker_price) * 100 as avg_excess_return_pct,
        COUNT(*) as n_trades,
        AVG(maker_won) * 100 as win_rate
    FROM enriched
    WHERE maker_price BETWEEN {price_min} AND {price_max}
    """
    params = [category] if category else None
    try:
        result = db.query(sql, params)
        return {"data": result}
    except Exception as e:
        return {"error": str(e), "data": []}
