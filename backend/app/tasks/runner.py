import asyncio
import logging
from datetime import datetime
from app.agents.graph import compiled_graph, log_agent_progress
from app.db.mongodb import get_db
from app.db.faiss_store import vector_store
from app.core.websockets import ws_manager
from celery import Celery
from app.core.config import settings

logger = logging.getLogger("marketmind.runner")

# Celery Setup
celery_app = Celery("tasks", broker=settings.REDIS_URI, backend=settings.REDIS_URI)
celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
)


async def execute_workflow(run_id: str, ticker: str):
    """Executes the agent state graph and updates database indexes."""
    initial_state = {
        "ticker": ticker.upper(),
        "run_id": run_id,
        "news_data": {},
        "financial_data": {},
        "technical_data": {},
        "trend_data": {},
        "risk_data": {},
        "report_markdown": "",
        "overall_recommendation": "HOLD",
        "scores": {},
        "logs": [],
        "completed_agents": [],
    }

    try:
        db = get_db()

        # Run graph
        result = await compiled_graph.ainvoke(initial_state)

        # Retrieve final closing price from technical analysis
        price_now = 150.0
        try:
            hist = result["technical_data"]["indicators"]["history"]
            if hist:
                price_now = float(hist[-1]["Close"])
        except Exception:
            pass

        # Create final Report Document
        report_doc = {
            "_id": run_id,
            "ticker": ticker.upper(),
            "timestamp": datetime.utcnow(),
            "overall_recommendation": result["overall_recommendation"],
            "scores": result["scores"],
            "analysis_markdown": result["report_markdown"],
            "price_at_analysis": price_now,
            "risk_meter": result["risk_data"]["risk_meter"],
            "trend_strength": result["trend_data"]["trend_strength"],
        }

        # Insert report and index vectors BEFORE marking run_id completed
        await db["reports"].insert_one(report_doc)
        vector_store.add_report(run_id, ticker, result["report_markdown"])

        await db["agent_runs"].update_one(
            {"_id": run_id},
            {
                "$set": {
                    "status": "completed",
                    "progress_pct": 100,
                    "report_id": run_id,
                    "completed_at": datetime.utcnow(),
                }
            },
            upsert=True,
        )

        # Broadcast completed status
        await ws_manager.broadcast_to_run(
            run_id,
            {
                "type": "run_completed",
                "report_id": run_id,
                "ticker": ticker.upper(),
            },
        )
        logger.info("Successfully finished execution of agent run %s for symbol %s", run_id, ticker)

    except Exception as e:
        logger.error("Error executing agent workflow: %s", str(e))
        await log_agent_progress(run_id, "System", f"Workflow execution crashed: {str(e)}", 100, "failed")
        try:
            db = get_db()
            await db["agent_runs"].update_one(
                {"_id": run_id},
                {"$set": {"status": "failed", "progress_pct": 100, "error": str(e)}},
                upsert=True,
            )
        except Exception:
            pass
        await ws_manager.broadcast_to_run(
            run_id,
            {
                "type": "run_failed",
                "error": str(e),
            },
        )


@celery_app.task(name="tasks.run_agents")
def run_agents_celery_task(run_id: str, ticker: str):
    """Entry point for Celery Worker background process."""
    loop = asyncio.get_event_loop()
    if loop.is_running():
        asyncio.ensure_future(execute_workflow(run_id, ticker))
    else:
        loop.run_until_complete(execute_workflow(run_id, ticker))
