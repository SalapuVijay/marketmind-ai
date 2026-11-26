import yfinance as yf
import pandas as pd
import numpy as np
from datetime import datetime, timedelta
import logging

logger = logging.getLogger("marketmind.market_data")


def _safe_float(info: dict, key: str, default: float) -> float:
    val = info.get(key)
    if val is None:
        return default
    try:
        return float(val)
    except (TypeError, ValueError):
        return default


def _safe_str(info: dict, key: str, default: str) -> str:
    val = info.get(key)
    return str(val) if val else default


class MarketDataService:
    @staticmethod
    def get_historical_data(ticker: str, period: str = "1y") -> pd.DataFrame:
        """Fetches historical price data using yfinance with deterministic fallback."""
        try:
            stock = yf.Ticker(ticker)
            df = stock.history(period=period)
            if df is None or df.empty:
                raise ValueError(f"No price data found for ticker: {ticker}")
            return df
        except Exception as e:
            logger.warning("Error fetching actual data for %s: %s. Generating mock history.", ticker, str(e))
            return MarketDataService.generate_mock_history(ticker, period)

    @staticmethod
    def get_fundamental_data(ticker: str) -> dict:
        """Fetches company key financial statement figures and ratios with safe null handling."""
        try:
            stock = yf.Ticker(ticker)
            info = stock.info or {}
            if not isinstance(info, dict) or len(info) <= 2:
                raise ValueError(f"Incomplete yfinance info payload for {ticker}")

            return {
                "name": _safe_str(info, "longName", _safe_str(info, "shortName", f"{ticker.upper()} Corp")),
                "sector": _safe_str(info, "sector", "Technology"),
                "industry": _safe_str(info, "industry", "Software"),
                "market_cap": _safe_float(info, "marketCap", 100_000_000_000.0),
                "pe_ratio": _safe_float(info, "trailingPE", 25.0),
                "price_to_book": _safe_float(info, "priceToBook", 5.0),
                "revenue_growth": _safe_float(info, "revenueGrowth", 0.12),
                "profit_margins": _safe_float(info, "profitMargins", 0.20),
                "operating_margins": _safe_float(info, "operatingMargins", 0.25),
                "debt_to_equity": _safe_float(info, "debtToEquity", 80.0),
                "current_ratio": _safe_float(info, "currentRatio", 1.8),
                "free_cash_flow": _safe_float(info, "freeCashflow", 5_000_000_000.0),
                "dividend_yield": _safe_float(info, "dividendYield", 0.015),
                "beta": _safe_float(info, "beta", 1.1),
            }
        except Exception as e:
            logger.warning("Error fetching fundamentals for %s: %s. Generating mock fundamentals.", ticker, str(e))
            return MarketDataService.generate_mock_fundamentals(ticker)

    @staticmethod
    def calculate_indicators(df: pd.DataFrame) -> dict:
        """Calculates RSI, MACD, Bollinger Bands, SMAs, Support/Resistance."""
        try:
            df = df.copy()
            close = df["Close"].values
            high = df["High"].values
            low = df["Low"].values

            # Moving Averages
            df["SMA_50"] = df["Close"].rolling(window=min(50, len(close))).mean()
            df["SMA_200"] = df["Close"].rolling(window=min(200, len(close))).mean()

            # RSI
            delta = df["Close"].diff()
            gain = (delta.where(delta > 0, 0)).rolling(window=14).mean()
            loss = (-delta.where(delta < 0, 0)).rolling(window=14).mean()
            rs = gain / (loss + 1e-9)
            df["RSI"] = 100 - (100 / (1 + rs))
            df["RSI"] = df["RSI"].fillna(50)

            # MACD
            exp1 = df["Close"].ewm(span=12, adjust=False).mean()
            exp2 = df["Close"].ewm(span=26, adjust=False).mean()
            df["MACD"] = exp1 - exp2
            df["MACD_Signal"] = df["MACD"].ewm(span=9, adjust=False).mean()
            df["MACD_Hist"] = df["MACD"] - df["MACD_Signal"]

            # Bollinger Bands
            df["BB_Middle"] = df["Close"].rolling(window=min(20, len(close))).mean()
            df["BB_Std"] = df["Close"].rolling(window=min(20, len(close))).std().fillna(0)
            df["BB_Upper"] = df["BB_Middle"] + (df["BB_Std"] * 2)
            df["BB_Lower"] = df["BB_Middle"] - (df["BB_Std"] * 2)

            df = df.bfill().ffill()

            recent_highs = high[-60:] if len(high) >= 60 else high
            recent_lows = low[-60:] if len(low) >= 60 else low
            resistance = float(np.max(recent_highs))
            support = float(np.min(recent_lows))

            latest_rsi = float(df["RSI"].iloc[-1])
            latest_macd = float(df["MACD"].iloc[-1])
            latest_macd_sig = float(df["MACD_Signal"].iloc[-1])
            latest_close = float(df["Close"].iloc[-1])
            sma_50 = float(df["SMA_50"].iloc[-1])
            sma_200 = float(df["SMA_200"].iloc[-1])

            if latest_close > sma_50 > sma_200:
                trend = "STRONG_UP"
            elif latest_close > sma_50:
                trend = "UP"
            elif latest_close < sma_50 < sma_200:
                trend = "STRONG_DOWN"
            elif latest_close < sma_50:
                trend = "DOWN"
            else:
                trend = "SIDEWAYS"

            return {
                "rsi": latest_rsi,
                "macd": latest_macd,
                "macd_signal": latest_macd_sig,
                "macd_histogram": float(df["MACD_Hist"].iloc[-1]),
                "bb_upper": float(df["BB_Upper"].iloc[-1]),
                "bb_lower": float(df["BB_Lower"].iloc[-1]),
                "bb_middle": float(df["BB_Middle"].iloc[-1]),
                "support": support,
                "resistance": resistance,
                "sma_50": sma_50,
                "sma_200": sma_200,
                "trend": trend,
                "history": df.reset_index().to_dict(orient="records"),
            }
        except Exception as e:
            logger.error("Failed to compute technical indicators: %s", str(e))
            return {
                "rsi": 50.0, "macd": 0.0, "macd_signal": 0.0, "macd_histogram": 0.0,
                "bb_upper": 105.0, "bb_lower": 95.0, "bb_middle": 100.0,
                "support": 90.0, "resistance": 110.0, "sma_50": 100.0, "sma_200": 100.0,
                "trend": "SIDEWAYS", "history": [],
            }

    @staticmethod
    def generate_mock_history(ticker: str, period: str) -> pd.DataFrame:
        """Generates statistical stock price movement history for testing."""
        clean_ticker = (ticker or "AAPL").upper()
        seed_val = sum((i + 1) * ord(ch) for i, ch in enumerate(clean_ticker)) % 1234567
        np.random.seed(seed_val)
        days = 252 if period == "1y" else 126
        dates = [datetime.now() - timedelta(days=i) for i in range(days)]
        dates.reverse()

        base_price = 50.0 + (len(clean_ticker) * 25.0) + (ord(clean_ticker[0]) % 50)
        drift = 0.0005
        volatility = 0.02

        prices = [base_price]
        highs = [base_price * 1.01]
        lows = [base_price * 0.99]
        volumes = [int(np.random.randint(1_000_000, 10_000_000))]

        for _ in range(1, days):
            ret = np.random.normal(drift, volatility)
            new_price = prices[-1] * (1 + ret)
            prices.append(new_price)
            highs.append(max(new_price, prices[-2]) * (1 + abs(np.random.normal(0, 0.005))))
            lows.append(min(new_price, prices[-2]) * (1 - abs(np.random.normal(0, 0.005))))
            volumes.append(int(np.random.randint(1_000_000, 10_000_000)))

        data = {
            "Open": prices,
            "High": highs,
            "Low": lows,
            "Close": prices,
            "Volume": volumes,
        }
        df = pd.DataFrame(data, index=dates)
        df.index.name = "Date"
        return df

    @staticmethod
    def generate_mock_fundamentals(ticker: str) -> dict:
        """Generates realistic company details for the given ticker."""
        clean_ticker = (ticker or "AAPL").upper()
        ticker_hash = sum((i + 1) * ord(ch) for i, ch in enumerate(clean_ticker))
        sectors = ["Technology", "Financial Services", "Healthcare", "Consumer Cyclical", "Energy"]
        industries = ["Software - Infrastructure", "Diversified Banks", "Biotechnology", "Internet Retail", "Oil & Gas"]

        idx = ticker_hash % len(sectors)

        return {
            "name": f"{clean_ticker} Corp",
            "sector": sectors[idx],
            "industry": industries[idx],
            "market_cap": float((10 + (ticker_hash % 490)) * 1_000_000_000),
            "pe_ratio": float(12.0 + (ticker_hash % 40)),
            "price_to_book": float(1.5 + (ticker_hash % 15) / 2.0),
            "revenue_growth": float(0.02 + (ticker_hash % 30) / 100.0),
            "profit_margins": float(0.05 + (ticker_hash % 35) / 100.0),
            "operating_margins": float(0.08 + (ticker_hash % 40) / 100.0),
            "debt_to_equity": float(20.0 + (ticker_hash % 150)),
            "current_ratio": float(1.0 + (ticker_hash % 30) / 10.0),
            "free_cash_flow": float((1 + (ticker_hash % 15)) * 1_000_000_000),
            "dividend_yield": float((ticker_hash % 5) / 100.0),
            "beta": float(0.5 + (ticker_hash % 15) / 10.0),
        }
