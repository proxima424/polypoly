"""PredictTerm Backend — FastAPI application entry point."""

import sys
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

# Ensure backend package is on path
sys.path.insert(0, str(Path(__file__).parent))

from config import settings
from db.engine import db
from routers import trader, micro, pred, comp, macro, behav, search


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup/shutdown: initialize DuckDB, register Parquet views."""
    print("Starting PredictTerm backend...")
    print(f"  Data directory: {settings.data_dir}")
    print(f"  DuckDB threads: {settings.duckdb_threads}")
    print(f"  DuckDB memory:  {settings.duckdb_memory_limit}")

    # Initialize DuckDB connection and register views
    conn = db.connect()

    # List registered views
    views = conn.execute(
        "SELECT table_name FROM information_schema.tables WHERE table_type = 'VIEW'"
    ).fetchall()
    print(f"  Registered views: {[v[0] for v in views]}")

    yield

    # Shutdown
    print("Shutting down PredictTerm backend...")
    db.close()


app = FastAPI(
    title="PredictTerm",
    description="Bloomberg Terminal for Prediction Markets — API",
    version="0.1.0",
    lifespan=lifespan,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount routers under /api/v1
app.include_router(trader.router, prefix="/api/v1")
app.include_router(micro.router, prefix="/api/v1")
app.include_router(pred.router, prefix="/api/v1")
app.include_router(comp.router, prefix="/api/v1")
app.include_router(macro.router, prefix="/api/v1")
app.include_router(behav.router, prefix="/api/v1")
app.include_router(search.router, prefix="/api/v1")


@app.get("/")
def root():
    return {
        "name": "PredictTerm",
        "version": "0.1.0",
        "description": "Bloomberg Terminal for Prediction Markets",
        "docs": "/docs",
        "modules": [
            {"code": "TRADER", "name": "Trader Behavior & Profitability", "prefix": "/api/v1/trader"},
            {"code": "MICRO", "name": "Market Microstructure & Efficiency", "prefix": "/api/v1/micro"},
            {"code": "PRED", "name": "Accuracy & Predictive Power", "prefix": "/api/v1/pred"},
            {"code": "COMP", "name": "Platform Comparisons", "prefix": "/api/v1/comp"},
            {"code": "MACRO", "name": "Macro Trends & Event Studies", "prefix": "/api/v1/macro"},
            {"code": "BEHAV", "name": "Behavioral & Economic Insights", "prefix": "/api/v1/behav"},
            {"code": "SEARCH", "name": "Market Search", "prefix": "/api/v1/search"},
        ],
    }


@app.get("/health")
def health():
    """Health check — verifies DuckDB is connected and data is loaded."""
    try:
        result = db.query("SELECT 1 as ok")
        # Check if any data views exist
        views = db.query(
            "SELECT table_name FROM information_schema.tables WHERE table_type = 'VIEW'"
        )
        view_names = [v["table_name"] for v in views]
        return {
            "status": "healthy",
            "duckdb": "connected",
            "views": view_names,
            "data_dir": str(settings.data_dir),
            "data_exists": settings.data_dir.exists(),
        }
    except Exception as e:
        return {"status": "unhealthy", "error": str(e)}


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "main:app",
        host=settings.host,
        port=settings.port,
        reload=settings.reload,
    )
