import React, { useEffect, useState } from 'react';
import { GameManager } from '../game/GameManager';
import type { GameNotification } from '../game/GameManager';
import './NotificationFeed.css';

export const NotificationFeed: React.FC = () => {
  const [notifications, setNotifications] = useState<GameNotification[]>([]);

  useEffect(() => {
    const gm = GameManager.getInstance();
    const interval = setInterval(() => {
      // Just grab the latest 5 notifications and render them permanently.
      const recent = gm.getNotifications().slice(0, 5);
      setNotifications([...recent]);
    }, 100);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="notification-feed">
      {notifications.map(notif => (
        <div key={notif.id} className={`notification-card type-${notif.type}`}>
          <div className="notif-icon">
            {notif.type === 'success' && '✓'}
            {notif.type === 'warning' && '⚠'}
            {notif.type === 'danger' && '❌'}
            {notif.type === 'info' && 'ℹ'}
          </div>
          <div className="notif-text">{notif.text}</div>
        </div>
      ))}
    </div>
  );
};
