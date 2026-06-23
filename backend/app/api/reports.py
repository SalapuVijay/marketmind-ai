from fastapi import APIRouter, Depends, HTTPException, Query
from typing import List, Optional
from app.db.mongodb import get_db
from app.api.auth import get_current_user
from app.db.faiss_store import vector_store
from fastapi.responses import Response

router = APIRouter()

@router.get("")
async def list_reports(
    ticker: Optional[str] = None, 
    recommendation: Optional[str] = None,
    db = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """Lists generated research reports, optionally filtered by symbol or recommendation."""
    query = {}
    if ticker:
        query["ticker"] = ticker.upper().strip()
    if recommendation:
        query["overall_recommendation"] = recommendation.upper().strip()
        
    cursor = db["reports"].find(query).sort("_id", -1)
    reports = await cursor.to_list(length=100)
    for r in reports:
        r["_id"] = str(r["_id"])
    return reports

@router.get("/semantic-search")
async def semantic_search_reports(
    q: str = Query(..., min_length=2),
    db = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """Searches through old reports using natural language embedding matching."""
    matches = vector_store.search(q, k=5)
    
    # Retrieve complete report metadata for each chunk match
    enriched_results = []
    for match in matches:
        report_id = match["report_id"]
        report = await db["reports"].find_one({"_id": report_id})
        if report:
            enriched_results.append({
                "chunk_text": match["text"],
                "score": match["score"],
                "ticker": match["ticker"],
                "report_id": report_id,
                "overall_recommendation": report.get("overall_recommendation", "HOLD"),
                "timestamp": report.get("timestamp"),
                "scores": report.get("scores")
            })
    return enriched_results

@router.get("/{report_id}")
async def get_report(
    report_id: str, 
    db = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """Retrieves a single research report by its run/report ID."""
    report = await db["reports"].find_one({"_id": report_id})
    if not report:
        raise HTTPException(status_code=404, detail="Research report not found.")
    report["_id"] = str(report["_id"])
    return report

@router.get("/ticker/{ticker}/history")
async def get_ticker_history(
    ticker: str,
    db = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """Retrieves version history list of reports generated for a given stock symbol."""
    cursor = db["reports"].find({"ticker": ticker.upper()}).sort("timestamp", -1)
    reports = await cursor.to_list(length=50)
    for r in reports:
        r["_id"] = str(r["_id"])
    return reports

@router.get("/{report_id}/export/markdown")
async def export_report_markdown(
    report_id: str,
    db = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """Exports and downloads the report in Markdown (.md) format."""
    report = await db["reports"].find_one({"_id": report_id})
    if not report:
        raise HTTPException(status_code=404, detail="Research report not found.")
        
    markdown_content = report["analysis_markdown"]
    filename = f"MarketMind_Research_{report['ticker']}_{report_id}.md"
    
    return Response(
        content=markdown_content,
        media_type="text/markdown",
        headers={
            "Content-Disposition": f"attachment; filename={filename}"
        }
    )
