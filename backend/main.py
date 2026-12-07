import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from auth import seed_owner_account
from config import PORT, HOST

# Import Routers
from routers.auth_router import router as auth_router
from routers.products_router import router as products_router
from routers.companies_router import router as companies_router
from routers.inward_router import router as inward_router
from routers.lots_router import router as lots_router
from routers.production_router import router as production_router
from routers.dispatch_router import router as dispatch_router
from routers.billing_router import router as billing_router
from routers.reports_router import router as reports_router
from routers.insights_router import router as insights_router
from routers.audit_router import router as audit_router

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("patex_erp")

from contextlib import asynccontextmanager

@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Initializing PATEX ERP FastAPI backend...")
    seed_owner_account()
    logger.info("PATEX ERP initialized successfully.")
    yield

app = FastAPI(
    title="PATEX ERP — Trunks Job-Work Execution Engine",
    description="Industrial ERP backend for men's innerwear (trunks) stitching units.",
    version="1.2.0",
    lifespan=lifespan
)

# Configure CORS for Vite frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API Routers with /api prefix
app.include_router(auth_router, prefix="/api")
app.include_router(products_router, prefix="/api")
app.include_router(companies_router, prefix="/api")
app.include_router(inward_router, prefix="/api")
app.include_router(lots_router, prefix="/api")
app.include_router(production_router, prefix="/api")
app.include_router(dispatch_router, prefix="/api")
app.include_router(billing_router, prefix="/api")
app.include_router(reports_router, prefix="/api")
app.include_router(insights_router, prefix="/api")
app.include_router(audit_router, prefix="/api")



@app.get("/api/health")
def health_check():
    return {
        "status": "ONLINE",
        "system": "PATEX ERP Trunks Execution Core",
        "version": "1.2.0 Production"
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host=HOST, port=PORT, reload=True)
