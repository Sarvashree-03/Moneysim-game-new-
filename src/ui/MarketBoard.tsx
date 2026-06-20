import React, { useEffect, useState, useMemo } from 'react';
import { GameManager } from '../game/GameManager';
import type { MarketStock } from '../game/GameManager';
import './MarketBoard.css';

const Sparkline = ({ isUp }: { isUp: boolean }) => {
  const points = useMemo(() => {
    const pts = [];
    let y = isUp ? 35 : 5;
    for (let x = 0; x <= 100; x += 5) {
      pts.push(`${x},${y}`);
      const move = (Math.random() - 0.5) * 12;
      y += isUp ? move - 2 : move + 2; 
      if (y < 2) y = 2;
      if (y > 38) y = 38;
    }
    return `M ${pts.join(' L ')}`;
  }, [isUp]);

  return (
    <svg width="100" height="40" className="sparkline" viewBox="0 0 100 40">
      <path 
        d={points} 
        fill="none" 
        stroke={isUp ? '#10b981' : '#ef4444'} 
        strokeWidth="2" 
        strokeLinecap="round" 
        strokeLinejoin="round" 
      />
    </svg>
  );
};

interface MarketBoardProps {
  onClose: () => void;
}

export const MarketBoard: React.FC<MarketBoardProps> = ({ onClose }) => {
  const [stocks, setStocks] = useState<MarketStock[]>(GameManager.getInstance().market);

  useEffect(() => {
    const interval = setInterval(() => {
      setStocks([...GameManager.getInstance().market]);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const formatMoney = (amount: number) => {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
  };

  const buyStock = (symbol: string) => {
    const gm = GameManager.getInstance();
    // Buy 1000 INR worth of stock at a time for demo simplicity
    gm.buyStock(symbol, 1000);
    setStocks([...gm.market]);
  };

  return (
    <div className="market-overlay">
      <div className="market-card glass animate-fade-in interactive">
        <div className="market-header">
          <h2>Today's Market</h2>
          <button className="btn-close" onClick={onClose}>✕</button>
        </div>
        
        <div className="market-list">
          {stocks.map(stock => {
            const isUp = stock.dailyChangePercent >= 0;
            return (
              <div key={stock.symbol} className="market-item">
                <div className="stock-info" style={{ flex: 1 }}>
                  <span className="stock-name">{stock.name} ({stock.symbol})</span>
                  <span className="stock-shares">Owned: {stock.sharesOwned.toFixed(2)}</span>
                </div>
                
                <div className="stock-chart" style={{ margin: '0 1rem' }}>
                  <Sparkline isUp={isUp} />
                </div>

                <div className="stock-price-col" style={{ width: '80px', textAlign: 'right', marginRight: '1rem' }}>
                  <span className="stock-price">{formatMoney(stock.price)}</span>
                  <span className={`stock-change ${isUp ? 'text-green' : 'text-red'}`}>
                    {isUp ? '▲' : '▼'} {Math.abs(stock.dailyChangePercent).toFixed(1)}%
                  </span>
                </div>
                <button className="btn btn-secondary btn-buy" onClick={() => buyStock(stock.symbol)}>
                  Buy ₹1k
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
