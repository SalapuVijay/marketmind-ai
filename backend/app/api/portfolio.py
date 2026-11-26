import asyncio
from fastapi import APIRouter, Depends, HTTPException
from typing import List, Dict, Any
from app.db.mongodb import get_db
from app.api.auth import get_current_user
from app.models.schemas import PortfolioItem, PortfolioOut
from app.services.market_data import MarketDataService

router = APIRouter()

@router.get("", response_model=List[PortfolioOut])
async def get_portfolio(
    db = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """Retrieves current user's holding list, calculated with live prices."""
    user_id = str(current_user["_id"])
    portfolio = await db["portfolio"].find_one({"user_id": user_id})
    if not portfolio or "assets" not in portfolio or not portfolio["assets"]:
        return []
        
    assets = portfolio["assets"]
    results = []
    
    for asset in assets:
        symbol = asset["symbol"].upper()
        shares = float(asset["shares"])
        avg_cost = float(asset["average_cost"])
        
        # Fetch current price
        try:
            df = await asyncio.to_thread(MarketDataService.get_historical_data, symbol, "1d")
            current_price = float(df["Close"].iloc[-1]) if not df.empty else avg_cost
        except Exception:
            current_price = avg_cost
            
        total_cost = shares * avg_cost
        total_value = shares * current_price
        total_gain = total_value - total_cost
        gain_pct = (total_gain / total_cost * 100) if total_cost > 0 else 0.0
        
        results.append({
            "symbol": symbol,
            "shares": shares,
            "average_cost": avg_cost,
            "current_price": current_price,
            "total_value": total_value,
            "total_gain": total_gain,
            "gain_percentage": gain_pct
        })
        
    return results

@router.post("/add")
async def add_portfolio_item(
    item: PortfolioItem,
    db = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """Adds or updates a stock position in the user's portfolio."""
    symbol = item.symbol.upper().strip()
    shares = float(item.shares)
    avg_cost = float(item.average_cost)
    user_id = str(current_user["_id"])
    
    portfolio = await db["portfolio"].find_one({"user_id": user_id})
    
    if not portfolio:
        # Create new portfolio
        new_portfolio = {
            "user_id": user_id,
            "assets": [{"symbol": symbol, "shares": shares, "average_cost": avg_cost}]
        }
        await db["portfolio"].insert_one(new_portfolio)
    else:
        # Update existing
        assets = portfolio.get("assets", [])
        found = False
        for asset in assets:
            if asset["symbol"] == symbol:
                # Average down/up calculation
                total_shares = asset["shares"] + shares
                total_cost = (asset["shares"] * asset["average_cost"]) + (shares * avg_cost)
                asset["shares"] = total_shares
                asset["average_cost"] = total_cost / total_shares if total_shares > 0 else 0
                found = True
                break
        if not found:
            assets.append({"symbol": symbol, "shares": shares, "average_cost": avg_cost})
            
        await db["portfolio"].update_one(
            {"user_id": user_id},
            {"$set": {"assets": assets}}
        )
        
    return {"status": "success", "message": f"Added position in {symbol}"}

@router.delete("/remove/{symbol}")
async def remove_portfolio_item(
    symbol: str,
    db = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """Removes a stock position entirely from the user's portfolio."""
    user_id = str(current_user["_id"])
    symbol_upper = symbol.upper().strip()
    
    portfolio = await db["portfolio"].find_one({"user_id": user_id})
    if not portfolio:
        raise HTTPException(status_code=404, detail="Portfolio not found.")
        
    assets = portfolio.get("assets", [])
    updated_assets = [a for a in assets if a["symbol"] != symbol_upper]
    
    await db["portfolio"].update_one(
        {"user_id": user_id},
        {"$set": {"assets": updated_assets}}
    )
    
    return {"status": "success", "message": f"Removed position in {symbol_upper}"}

@router.get("/summary")
async def get_portfolio_summary(
    db = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """Aggregates portfolio values, calculates total profits, and computes beta exposure."""
    user_id = str(current_user["_id"])
    portfolio_items = await get_portfolio(db, current_user)
    
    total_val = 0.0
    total_c = 0.0
    weighted_beta_sum = 0.0
    
    for item in portfolio_items:
        val = item["total_value"]
        total_val += val
        total_c += item["shares"] * item["average_cost"]
        
        # Grab beta
        try:
            fund = await asyncio.to_thread(MarketDataService.get_fundamental_data, item["symbol"])
            beta = fund.get("beta", 1.0)
        except Exception:
            beta = 1.0
        weighted_beta_sum += beta * val
        
    total_g = total_val - total_c
    total_gain_pct = (total_g / total_c * 100.0) if total_c > 0 else 0.0
    portfolio_beta = (weighted_beta_sum / total_val) if total_val > 0 else 1.0
    
    return {
        "total_value": total_val,
        "total_cost": total_c,
        "total_gain": total_g,
        "total_gain_percentage": total_gain_pct,
        "portfolio_beta": portfolio_beta
    }
