import re
import uuid
from datetime import datetime
from fastapi import APIRouter, Depends, BackgroundTasks, WebSocket, WebSocketDisconnect, HTTPException
from app.db.mongodb import get_db
from app.api.auth import get_current_user
from app.core.websockets import ws_manager
from app.tasks.runner import execute_workflow, run_agents_celery_task
from app.core.config import settings

router = APIRouter()

TICKER_PATTERN = re.compile(r"^[A-Z0-9.\-^]{1,12}$")


@router.post("/run/{ticker}")
async def trigger_agent_run(
    ticker: str,
    background_tasks: BackgroundTasks,
    db=Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    """Triggers the multi-agent execution flow for a ticker."""
    t = ticker.upper().strip()
    if not TICKER_PATTERN.match(t):
        raise HTTPException(
            status_code=400,
            detail=f"Ticker symbol '{t}' must be 1-12 alphanumeric characters (e.g., AAPL, NVDA, BRK.B).",
        )

    run_id = f"run_{uuid.uuid4().hex[:12]}"

    # Initialize run status in DB
    run_doc = {
        "_id": run_id,
        "ticker": t,
        "user_id": str(current_user["_id"]),
        "status": "running",
        "progress_pct": 0,
        "logs": [],
        "created_at": datetime.utcnow(),
    }
    await db["agent_runs"].insert_one(run_doc)

    # Only dispatch via Celery when explicitly enabled with a worker; otherwise use FastAPI BackgroundTasks
    if settings.USE_CELERY and settings.REDIS_URI:
        try:
            run_agents_celery_task.delay(run_id, t)
        except Exception:
            background_tasks.add_task(execute_workflow, run_id, t)
    else:
        background_tasks.add_task(execute_workflow, run_id, t)

    return {
        "run_id": run_id,
        "ticker": t,
        "status": "running",
    }


@router.get("/run/{run_id}")
async def get_run_status(
    run_id: str,
    db=Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    """Retrieves current run details and accumulated agent execution logs."""
    run = await db["agent_runs"].find_one({"_id": run_id})
    if not run:
        raise HTTPException(status_code=404, detail="Agent run profile not found.")
    run["_id"] = str(run["_id"])
    return run


@router.websocket("/ws/{run_id}")
async def websocket_agent_logs(websocket: WebSocket, run_id: str):
    """Establishes real-time connection and replays any buffered logs/state for a run ID."""
    await ws_manager.connect(websocket, run_id)
    try:
        # Replay logs and completion state recorded before the WebSocket handshake finished
        db = get_db()
        run = await db["agent_runs"].find_one({"_id": run_id})
        if run:
            for log_entry in run.get("logs", []):
                await ws_manager.send_personal_message(
                    {"type": "agent_progress", "data": log_entry},
                    websocket,
                )
            if run.get("status") == "completed":
                await ws_manager.send_personal_message(
                    {
                        "type": "run_completed",
                        "report_id": run.get("report_id", run_id),
                        "ticker": run.get("ticker", ""),
                    },
                    websocket,
                )
            elif run.get("status") == "failed":
                await ws_manager.send_personal_message(
                    {
                        "type": "run_failed",
                        "error": run.get("error", "Workflow execution failed"),
                    },
                    websocket,
                )

        while True:
            await websocket.receive_text()
            await websocket.send_json({"type": "ping", "data": "pong"})
    except WebSocketDisconnect:
        ws_manager.disconnect(websocket, run_id)
    except Exception:
        ws_manager.disconnect(websocket, run_id)
