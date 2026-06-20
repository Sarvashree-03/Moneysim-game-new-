import React, { useEffect, useState } from 'react';
import { GameManager } from '../game/GameManager';
import type { PlayerProfile, NetWorth } from '../game/GameManager';
import './PlayerProfilePanel.css';

export const PlayerProfilePanel: React.FC = () => {
  const [profile, setProfile] = useState<PlayerProfile>(GameManager.getInstance().profile);
  const [netWorth, setNetWorth] = useState<NetWorth>(GameManager.getInstance().netWorth);

  useEffect(() => {
    const gm = GameManager.getInstance();
    const interval = setInterval(() => {
      setNetWorth({ ...gm.netWorth });
      setProfile({ ...gm.profile });
    }, 500);
    return () => clearInterval(interval);
  }, []);

  const formatMoney = (amount: number) => {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
  };

  const totalNetWorth = netWorth.cash + netWorth.investments + netWorth.assets - netWorth.debt;

  return (
    <div className="profile-panel glass">
      <div className="profile-header">
        <div className="avatar-placeholder"></div>
        <div className="profile-info">
          <h3>{profile.name}, {profile.age}</h3>
          <p className="text-muted">{profile.occupation}</p>
        </div>
      </div>
      
      <div className="profile-details">
        <div className="detail-row">
          <span>Salary</span>
          <span>{formatMoney(profile.salary)}/mo</span>
        </div>
        <div className="detail-row">
          <span>Home</span>
          <span>{profile.apartment}</span>
        </div>
      </div>

      <div className="divider"></div>

      <div className="net-worth-section">
        <h4>Net Worth Dashboard</h4>
        <div className="nw-grid">
          <div className="nw-item"><span>Cash:</span> <span className="text-green">{formatMoney(netWorth.cash)}</span></div>
          <div className="nw-item"><span>Investments:</span> <span className="text-info">{formatMoney(netWorth.investments)}</span></div>
          <div className="nw-item"><span>Assets:</span> <span>{formatMoney(netWorth.assets)}</span></div>
          <div className="nw-item"><span>Debt:</span> <span className="text-red">{formatMoney(netWorth.debt)}</span></div>
        </div>
        <div className="nw-total">
          <span>Total:</span>
          <span className="text-green font-bold">{formatMoney(totalNetWorth)}</span>
        </div>
      </div>
    </div>
  );
};
