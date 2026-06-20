import React from 'react';
import './EventModal.css';

interface Choice {
  label: string;
  action: () => void;
}

export interface EventModalProps {
  title: string;
  description: string;
  choices: Choice[];
  onClose: () => void;
}

export const EventModal: React.FC<EventModalProps> = ({ title, description, choices, onClose }) => {
  return (
    <div className="modal-overlay">
      <div className="modal-content glass animate-fade-in interactive">
        <h2 className="modal-title">{title}</h2>
        <p className="modal-description">{description}</p>
        
        <div className="modal-choices">
          {choices.map((choice, idx) => (
            <button 
              key={idx} 
              className={`btn ${idx === 0 ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => {
                choice.action();
                onClose();
              }}
            >
              {choice.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
