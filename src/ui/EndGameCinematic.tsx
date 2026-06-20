import React from 'react';
import type { PlayerStats } from '../game/GameManager';
import './EndGameCinematic.css';

interface EndGameProps {
  stats: PlayerStats;
  history: string[];
  netWorth: number;
}

export const EndGameCinematic: React.FC<EndGameProps> = ({ stats, history, netWorth }) => {
  const formatMoney = (amount: number) => {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
  };

  const getEndingMessage = () => {
    if (stats.cash > 25000 && stats.health < 40) {
      return "You became wealthy, but at the cost of your health.";
    }
    if (stats.stress > 80) {
      return "You pushed yourself to the brink. Was the money worth the burnout?";
    }
    if (stats.happiness < 30) {
      return "You survived the city, but you forgot to live.";
    }
    if (stats.cash > 20000 && stats.happiness > 60) {
      return "Your disciplined decisions created financial freedom and a balanced life.";
    }
    if (stats.cash < 5000) {
      return "You prioritized short-term comfort over long-term security. You are financially vulnerable.";
    }
    return "Life is a series of trade-offs. You survived the initial grind of the city.";
  };

  return (
    <div className="cinematic-overlay animate-fade-in interactive">
      <div className="cinematic-content">
        <h1 className="cinematic-title">2 Years Later...</h1>
        
        <div className="summary-section">
          <h2>Final Status</h2>
          <div className="summary-stats">
            <div className="s-item"><span>Total Net Worth:</span> <span className="s-val text-green">{formatMoney(netWorth)}</span></div>
            <div className="s-item"><span>Liquid Cash:</span> <span className="s-val text-green">{formatMoney(stats.cash)}</span></div>
            <div className="s-item"><span>Health:</span> <span className="s-val text-red">{Math.round(stats.health)}/100</span></div>
            <div className="s-item"><span>Happiness:</span> <span className="s-val text-pink">{Math.round(stats.happiness)}/100</span></div>
            <div className="s-item"><span>Stress:</span> <span className="s-val text-purple">{Math.round(stats.stress)}/100</span></div>
          </div>
        </div>

        <div className="summary-section message-section">
          <h2>The Verdict</h2>
          <p className="verdict-message">"{getEndingMessage()}"</p>
        </div>

        <div className="summary-section history-section">
          <h2>Major Decisions</h2>
          <ul className="decision-list">
            {history.slice(-5).map((decision, i) => (
              <li key={i}>{decision}</li>
            ))}
          </ul>
        </div>

        <button className="btn btn-primary mt-4" onClick={() => window.location.reload()}>
          Play Again
        </button>
      </div>
    </div>
  );
};
