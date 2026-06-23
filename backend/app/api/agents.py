import uuid
from datetime import datetime
from fastapi import APIRouter, Depends, BackgroundTasks, WebSocket, WebSocketDisconnect, HTTPException
from app.db.mongodb import get_db
from app.api.auth import get_current_user
from app.core.websockets import ws_manager
from app.tasks.runner import execute_workflow, run_agents_celery_task
from app.core.config import settings
import yfinance as yf

router = APIRouter()

@router.post("/run/{ticker}")
async def trigger_agent_run(
    ticker: str, 
    background_tasks: BackgroundTasks, 
    db = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """Triggers the multi-agent execution flow for a ticker."""
    t = ticker.upper().strip()
    
    # Quick ticker validation using yfinance
    try:
        ticker_obj = yf.Ticker(t)
        # Check if history works or info exists
        hist = ticker_obj.history(period="1d")
        if hist.empty and t != "MOCK":
            raise HTTPException(status_code=400, detail=f"Ticker symbol '{t}' is invalid or has no active trade history.")
    except Exception:
        if t != "MOCK":
            raise HTTPException(status_code=400, detail=f"Ticker symbol '{t}' could not be verified.")

    run_id = f"run_{uuid.uuid4().hex[:12]}"
    
    # Initialize run status in DB
    run_doc = {
        "_id": run_id,
        "ticker": t,
        "user_id": str(current_user["_id"]),
        "status": "running",
        "progress_pct": 0,
        "logs": [],
        "created_at": datetime.utcnow()
    }
    await db["agent_runs"].insert_one(run_doc)
    
    # Trigger background execution
    # If using Redis queue and in production, schedule Celery task
    # Else default to FastAPI background tasks
    if settings.ENV == "production" or (not settings.USE_MOCK_AGENTS and settings.REDIS_URI):
        try:
            run_agents_celery_task.delay(run_id, t)
        except Exception:
            # Fallback to local background tasks if Redis broker is offline
            background_tasks.add_task(execute_workflow, run_id, t)
    else:
        background_tasks.add_task(execute_workflow, run_id, t)
        
    return {
        "run_id": run_id,
        "ticker": t,
        "status": "running"
    }

@router.get("/run/{run_id}")
async def get_run_status(run_id: str, db = Depends(get_db), current_user: dict = Depends(get_current_user)):
    """Retrieves current run details and accumulated agent execution logs."""
    run = await db["agent_runs"].find_one({"_id": run_id})
    if not run:
        raise HTTPException(status_code=404, detail="Agent run profile not found.")
    return run

@router.websocket("/ws/{run_id}")
async def websocket_agent_logs(websocket: WebSocket, run_id: str):
    """Establishes real-time connection to receive log streams for a run ID."""
    await ws_manager.connect(websocket, run_id)
    try:
        # Keep connection alive
        while True:
            # Heartbeats / receive clients signals if needed
            data = await websocket.receive_text()
            # Send message echo or handle client prompts if any
            await websocket.send_json({"type": "ping", "data": "pong"})
    except WebSocketDisconnect:
        ws_manager.disconnect(websocket, run_id)
    except Exception:
        ws_manager.disconnect(websocket, run_id)
