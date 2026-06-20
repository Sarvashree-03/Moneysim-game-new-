import { useEffect } from 'react';
import type { CompanionMessage } from '../game/GameManager';
import './CompanionDialogue.css';

interface Props {
  message: CompanionMessage | null;
  onClear: () => void;
}

export function CompanionDialogue({ message, onClear }: Props) {
  useEffect(() => {
    if (message) {
      const timer = setTimeout(() => {
        onClear();
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [message, onClear]);

  if (!message) return null;

  return (
    <div className={`companion-dialogue-container emotion-${message.emotion}`}>
      <div className="companion-bubble">
        <div className="companion-name">Fin-Bot 3000</div>
        <div className="companion-text">{message.text}</div>
      </div>
      <div className="companion-avatar">
        <img src="/companion.png" alt="Companion" />
      </div>
    </div>
  );
}
