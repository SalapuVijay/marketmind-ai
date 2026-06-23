import yfinance as yf
import pandas as pd
import numpy as np
from datetime import datetime, timedelta
import logging

logger = logging.getLogger("marketmind.market_data")

class MarketDataService:
    @staticmethod
    def get_historical_data(ticker: str, period: str = "1y") -> pd.DataFrame:
        """Fetches historical price data using yfinance."""
        try:
            stock = yf.Ticker(ticker)
            df = stock.history(period=period)
            if df.empty:
                raise ValueError(f"No price data found for ticker: {ticker}")
            return df
        except Exception as e:
            logger.warning("Error fetching actual data for %s: %s. Generating mock history.", ticker, str(e))
            return MarketDataService.generate_mock_history(ticker, period)

    @staticmethod
    def get_fundamental_data(ticker: str) -> dict:
        """Fetches company key financial statement figures and ratios."""
        try:
            stock = yf.Ticker(ticker)
            info = stock.info
            
            # Extract standard fundamentals or fallback
            return {
                "name": info.get("longName", ticker),
                "sector": info.get("sector", "Technology"),
                "industry": info.get("industry", "Software"),
                "market_cap": info.get("marketCap", 100_000_000_000),
                "pe_ratio": info.get("trailingPE", 25.0),
                "price_to_book": info.get("priceToBook", 5.0),
                "revenue_growth": info.get("revenueGrowth", 0.12), # 12%
                "profit_margins": info.get("profitMargins", 0.20), # 20%
                "operating_margins": info.get("operatingMargins", 0.25),
                "debt_to_equity": info.get("debtToEquity", 80.0), # 80%
                "current_ratio": info.get("currentRatio", 1.8),
                "free_cash_flow": info.get("freeCashflow", 5_000_000_000),
                "dividend_yield": info.get("dividendYield", 0.015), # 1.5%
                "beta": info.get("beta", 1.1)
            }
        except Exception as e:
            logger.warning("Error fetching fundamentals for %s: %s. Generating mock fundamentals.", ticker, str(e))
            return MarketDataService.generate_mock_fundamentals(ticker)

    @staticmethod
    def calculate_indicators(df: pd.DataFrame) -> dict:
        """Calculates RSI, MACD, Bollinger Bands, SMAs, Support/Resistance."""
        try:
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
            df["BB_Middle"] = df["Close"].rolling(window=20).mean()
            df["BB_Std"] = df["Close"].rolling(window=20).std()
            df["BB_Upper"] = df["BB_Middle"] + (df["BB_Std"] * 2)
            df["BB_Lower"] = df["BB_Middle"] - (df["BB_Std"] * 2)
            
            # Clean up NaNs
            df = df.bfill().ffill()
            
            # Support / Resistance (using local min/max over last 60 days)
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
            
            # Trend Detection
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
                "history": df.reset_index().to_dict(orient="records")
            }
        except Exception as e:
            logger.error("Failed to compute technical indicators: %s", str(e))
            # Safe basic return values
            return {
                "rsi": 50.0, "macd": 0.0, "macd_signal": 0.0, "macd_histogram": 0.0,
                "bb_upper": 105.0, "bb_lower": 95.0, "bb_middle": 100.0,
                "support": 90.0, "resistance": 110.0, "sma_50": 100.0, "sma_200": 100.0,
                "trend": "SIDEWAYS", "history": []
            }

    @staticmethod
    def generate_mock_history(ticker: str, period: str) -> pd.DataFrame:
        """Generates statistical stock price movement history for testing."""
        np.random.seed(hash(ticker) % 1234567)
        days = 252 if period == "1y" else 126
        dates = [datetime.now() - timedelta(days=i) for i in range(days)]
        dates.reverse()
        
        # Base price by ticker name length/letters
        base_price = 50.0 + (len(ticker) * 25.0) + (ord(ticker[0]) % 50)
        drift = 0.0005 # Upward drift
        volatility = 0.02
        
        prices = [base_price]
        highs = [base_price * 1.01]
        lows = [base_price * 0.99]
        volumes = [int(np.random.randint(1_000_000, 10_000_000))]
        
        for i in range(1, days):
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
            "Volume": volumes
        }
        df = pd.DataFrame(data, index=dates)
        df.index.name = "Date"
        return df

    @staticmethod
    def generate_mock_fundamentals(ticker: str) -> dict:
        """Generates realistic company details for the given ticker."""
        sectors = ["Technology", "Financial Services", "Healthcare", "Consumer Cyclical", "Energy"]
        industries = ["Software - Infrastructure", "Diversified Banks", "Biotechnology", "Internet Retail", "Oil & Gas"]
        
        idx = hash(ticker) % len(sectors)
        
        return {
            "name": f"{ticker.upper()} Corp",
            "sector": sectors[idx],
            "industry": industries[idx],
            "market_cap": float(np.random.randint(10, 500) * 1_000_000_000),
            "pe_ratio": float(12.0 + (hash(ticker) % 40)),
            "price_to_book": float(1.5 + (hash(ticker) % 15) / 2.0),
            "revenue_growth": float(0.02 + (hash(ticker) % 30) / 100.0),
            "profit_margins": float(0.05 + (hash(ticker) % 35) / 100.0),
            "operating_margins": float(0.08 + (hash(ticker) % 40) / 100.0),
            "debt_to_equity": float(20.0 + (hash(ticker) % 150)),
            "current_ratio": float(1.0 + (hash(ticker) % 30) / 10.0),
            "free_cash_flow": float(np.random.randint(1, 15) * 1_000_000_000),
            "dividend_yield": float((hash(ticker) % 5) / 100.0),
            "beta": float(0.5 + (hash(ticker) % 15) / 10.0)
        }
