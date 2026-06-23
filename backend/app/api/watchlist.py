from fastapi import APIRouter, Depends, HTTPException
from app.db.mongodb import get_db
from app.api.auth import get_current_user
from app.models.schemas import WatchlistUpdate, WatchlistOut

router = APIRouter()

@router.get("", response_model=WatchlistOut)
async def get_watchlist(
    db = Depends(get_db), 
    current_user: dict = Depends(get_current_user)
):
    """Retrieves current user's stock symbol watchlist."""
    watchlist = await db["watchlists"].find_one({"user_id": str(current_user["_id"])})
    if not watchlist:
        return {"symbols": []}
    return watchlist

@router.post("/add", response_model=WatchlistOut)
async def add_to_watchlist(
    item: WatchlistUpdate,
    db = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """Appends a symbol to the user's watchlist."""
    symbol = item.symbol.upper().strip()
    user_id = str(current_user["_id"])
    
    await db["watchlists"].update_one(
        {"user_id": user_id},
        {"$addToSet": {"symbols": symbol}},
        upsert=True
    )
    
    watchlist = await db["watchlists"].find_one({"user_id": user_id})
    return watchlist

@router.post("/remove", response_model=WatchlistOut)
async def remove_from_watchlist(
    item: WatchlistUpdate,
    db = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """Removes a symbol from the user's watchlist."""
    symbol = item.symbol.upper().strip()
    user_id = str(current_user["_id"])
    
    await db["watchlists"].update_one(
        {"user_id": user_id},
        {"$pull": {"symbols": symbol}}
    )
    
    watchlist = await db["watchlists"].find_one({"user_id": user_id})
    if not watchlist:
        return {"symbols": []}
    return watchlist
