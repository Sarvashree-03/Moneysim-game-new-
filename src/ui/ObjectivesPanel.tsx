import React, { useEffect, useState } from 'react';
import { GameManager } from '../game/GameManager';
import type { Objective } from '../game/GameManager';
import './ObjectivesPanel.css';

export const ObjectivesPanel: React.FC = () => {
  const [objectives, setObjectives] = useState<Objective[]>(GameManager.getInstance().objectives);

  useEffect(() => {
    const gm = GameManager.getInstance();
    const interval = setInterval(() => {
      setObjectives([...gm.objectives]);
    }, 500);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="objectives-panel glass">
      <h4 className="obj-title">Current Objectives</h4>
      <ul className="obj-list">
        {objectives.map(obj => (
          <li key={obj.id} className={`obj-item ${obj.completed ? 'completed' : ''}`}>
            <div className="checkbox">{obj.completed ? '✓' : ''}</div>
            <span>{obj.text}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};
