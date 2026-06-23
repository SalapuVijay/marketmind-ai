import os
import sys
import numpy as np
import pandas as pd
import pytest

# Add parent to path to support imports
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.core.security import get_password_hash, verify_password, create_access_token
from app.services.market_data import MarketDataService


def test_password_security():
    """Verifies that hashing hashes passwords securely and matches verify controls."""
    pwd = "secure_analyst_pwd"
    h = get_password_hash(pwd)
    
    assert h != pwd
    assert verify_password(pwd, h) is True
    assert verify_password("wrong_pwd", h) is False


def test_jwt_generation():
    """Verifies access token generation works without crashing."""
    token = create_access_token(subject="user_test_id")
    assert isinstance(token, str)
    assert len(token) > 20


def test_technical_calculations():
    """Tests technical computations using standard mock history tables."""
    # Generate linear mock price history
    dates = pd.date_range(start="2026-01-01", periods=100)
    prices = np.linspace(100.0, 150.0, 100) # upward trending close prices
    
    df = pd.DataFrame({
        "Open": prices,
        "High": prices * 1.01,
        "Low": prices * 0.99,
        "Close": prices,
        "Volume": [1000000] * 100
    }, index=dates)
    
    indicators = MarketDataService.calculate_indicators(df)
    
    assert indicators["rsi"] > 50 # upward trending stock should have high RSI
    assert indicators["trend"] == "STRONG_UP"
    assert "bb_upper" in indicators
    assert indicators["bb_upper"] > indicators["bb_lower"] # Upper band should be above lower band
    assert indicators["support"] >= 99.0 # support level within historical bounds


