import React, { useEffect, useState } from 'react';
import { GameManager } from '../game/GameManager';
import type { PlayerStats, GameTime } from '../game/GameManager';
import './HUD.css';

export const HUD: React.FC = () => {
  const [stats, setStats] = useState<PlayerStats>(GameManager.getInstance().stats);
  const [time, setTime] = useState<GameTime>(GameManager.getInstance().time);

  useEffect(() => {
    const gm = GameManager.getInstance();
    const interval = setInterval(() => {
      setStats({ ...gm.stats });
      setTime({ ...gm.time });
    }, 100);
    return () => clearInterval(interval);
  }, []);

  const formatMoney = (amount: number) => {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
  };

  return (
    <div className="hud-container glass">
      <div className="hud-header">
        <div className="time-display">
          <h2>Year {time.year}, Month {time.month}, Day {time.day}</h2>
        </div>
        <div className="cash-display">
          <h1 style={{ color: '#10b981' }}>{formatMoney(stats.cash)}</h1>
        </div>
      </div>
      
      <div className="stats-grid">
        <StatBar label="Health" value={stats.health} color="#ef4444" />
        <StatBar label="Energy" value={stats.energy} color="#eab308" />
        <StatBar label="Stress" value={stats.stress} color="#a855f7" />
        <StatBar label="Happiness" value={stats.happiness} color="#10b981" />
      </div>
    </div>
  );
};

const StatBar: React.FC<{ label: string, value: number, color: string }> = ({ label, value, color }) => {
  return (
    <div className="stat-item">
      <div className="stat-label">
        <span>{label}</span>
        <span>{Math.round(value)}/100</span>
      </div>
      <div className="stat-bar-bg">
        <div 
          className="stat-bar-fill" 
          style={{ width: `${Math.max(0, Math.min(100, value))}%`, backgroundColor: color }} 
        />
      </div>
    </div>
  );
};
