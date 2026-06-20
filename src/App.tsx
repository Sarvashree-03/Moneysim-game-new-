import { useEffect, useState } from 'react';
import { GameManager } from './game/GameManager';
import type { DailyDiff } from './game/GameManager';
import { HUD } from './ui/HUD';
import { EventModal } from './ui/EventModal';
import type { EventModalProps } from './ui/EventModal';
import { EndGameCinematic } from './ui/EndGameCinematic';
import { PlayerProfilePanel } from './ui/PlayerProfilePanel';
import { ObjectivesPanel } from './ui/ObjectivesPanel';
import { NotificationFeed } from './ui/NotificationFeed';
import { DaySummaryModal } from './ui/DaySummaryModal';
import { MarketBoard } from './ui/MarketBoard';
import { CompanionDialogue } from './ui/CompanionDialogue';
import type { CompanionMessage } from './game/GameManager';
import { World3D } from './game/scenes/World3D';

function App() {
  const [currentEvent, setCurrentEvent] = useState<EventModalProps | null>(null);
  const [gameOver, setGameOver] = useState<{ stats: any, history: string[], netWorth: number } | null>(null);
  const [daySummary, setDaySummary] = useState<{ diff: DailyDiff, msg: string } | null>(null);
  const [showMarket, setShowMarket] = useState(false);
  const [companionMessage, setCompanionMessage] = useState<CompanionMessage | null>(null);
  const [energy, setEnergy] = useState(100);
  const [day, setDay] = useState(1);
  const [interactionPrompt, setInteractionPrompt] = useState<string | null>(null);

  useEffect(() => {
    const gm = GameManager.getInstance();
    
    gm.setCallbacks(
      (stats) => { setEnergy(stats.energy); },
      (time) => { setDay(time.day); },
      (title, description, choices) => {
        setCurrentEvent({ title, description, choices, onClose: () => setCurrentEvent(null) });
      },
      (diff, summaryMsg) => {
        setDaySummary({ diff, msg: summaryMsg });
      },
      (summary) => {
        setGameOver(summary);
      },
      (msg) => {
        setCompanionMessage(msg);
      }
    );

    // Initial setup
    gm.pushNotification("Welcome to MoneySim 3D", "success");
    gm.pushNotification("Walk up to a building and press SPACE", "info");

    return () => {
      // Clean up game manager subscriptions if needed
    };
  }, []);

  const handleZoneInteraction = (zoneId: string) => {
    const gm = GameManager.getInstance();
    const ce = gm.consequenceEngine;

    switch (zoneId) {
      case 'apartment':
        setCurrentEvent({
          title: 'Apartments Reception',
          description: 'Hey! Your friend is waiting in the lobby for you.',
          choices: [
            { label: 'Sleep (End Day)', action: () => gm.endDay() },
            { label: 'Lend Friend ₹2000', action: () => ce.handleLendMoneyToFriend() },
            { label: 'Leave', action: () => {} }
          ],
          onClose: () => setCurrentEvent(null)
        });
        break;
      case 'office':
        setCurrentEvent({
          title: 'Corporate HQ Reception',
          description: '"Welcome back. Are you clocking in for a normal shift or overtime?"',
          choices: [
            { label: 'Work Overtime (+1500 Cash)', action: () => ce.handleWorkOvertime() },
            { label: 'Normal Shift', action: () => {
                gm.modifyStat('cash', 800);
                gm.modifyStat('energy', -20);
                gm.modifyStat('stress', 5);
                gm.advanceTime(8);
                gm.recordDecision("Worked a normal shift");
                gm.pushNotification("Worked normal shift", "info");
            }},
            { label: 'Gossip (-20 Energy, +15 Rep)', action: () => {
                gm.modifyStat('energy', -20);
                gm.modifyStat('reputation', 15);
                gm.pushNotification("Reputation increased!", "success");
            }},
            { label: 'Leave', action: () => {} }
          ],
          onClose: () => setCurrentEvent(null)
        });
        break;
      case 'hospital':
        setCurrentEvent({
          title: 'Hospital Reception',
          description: '"Hello, do you need to pay for a medical checkup today?"',
          choices: [
            { label: 'Get Checkup (-₹500, +20 Health)', action: () => {
                gm.modifyStat('cash', -500);
                gm.modifyStat('health', 20);
                gm.advanceTime(2);
                gm.recordDecision("Paid for a medical checkup");
            }},
            { label: 'Skip Checkup', action: () => ce.handleSkipHealthcare() },
            { label: 'Leave', action: () => {} }
          ],
          onClose: () => setCurrentEvent(null)
        });
        break;
      case 'mall':
        setCurrentEvent({
          title: 'The Mall Info Desk',
          description: '"Welcome to the Mall! Treat yourself to something nice today!"',
          choices: [
            { label: 'Impulse Shopping (-₹1500)', action: () => ce.handleImpulseShopping() },
            { label: 'Skip Meal (Save Money)', action: () => ce.handleSkipMeal() },
            { label: 'Leave', action: () => {} }
          ],
          onClose: () => setCurrentEvent(null)
        });
        break;
      case 'bank':
        setCurrentEvent({
          title: 'City Bank Reception',
          description: '"Welcome to the Bank. Would you like to view the market board or speak to a loan officer?"',
          choices: [
            { label: 'View Market Board', action: () => setShowMarket(true) },
            { label: 'Take ₹5000 Loan', action: () => ce.handleTakeLoan() },
            { label: 'Buy Market Tip (-₹500)', action: () => {
                if (gm.stats.cash >= 500) {
                  gm.modifyStat('cash', -500);
                  gm.modifyStat('knowledge', 10);
                  gm.pushNotification("Knowledge increased. Market might swing soon.", "info");
                  gm.triggerCompanionAdvice("Information is power, but don't blindly trust everyone in a suit.", 'neutral');
                } else {
                  gm.pushNotification("Not enough cash.", "danger");
                }
            }},
            { label: 'Leave', action: () => {} }
          ],
          onClose: () => setCurrentEvent(null)
        });
        break;
      case 'university':
        setCurrentEvent({
          title: 'City University',
          description: '"Invest in your future. Upskilling takes time and energy, but raises your earning potential permanently."',
          choices: [
            { label: 'Take Course (-₹2000, -40 Energy)', action: () => {
                if (gm.stats.cash >= 2000 && gm.stats.energy >= 40) {
                  gm.modifyStat('cash', -2000);
                  gm.modifyStat('energy', -40);
                  gm.modifyStat('knowledge', 25);
                  gm.modifyStat('reputation', 25); // Reputation boosts salary
                  gm.advanceTime(4);
                  gm.pushNotification("Completed course! Salary potential increased.", "success");
                  gm.recordDecision("Invested in education");
                } else {
                  gm.pushNotification("Not enough cash or energy.", "danger");
                }
            }},
            { label: 'Leave', action: () => {} }
          ],
          onClose: () => setCurrentEvent(null)
        });
        break;
      case 'realestate':
        setCurrentEvent({
          title: 'Real Estate Broker',
          description: '"Property is the ultimate passive income. Want to buy a rental apartment?"',
          choices: [
            { label: 'Buy Apartment (-₹25000)', action: () => {
                if (gm.stats.cash >= 25000) {
                  gm.modifyStat('cash', -25000);
                  gm.netWorth.investments += 25000;
                  (gm as any).rentalIncome = ((gm as any).rentalIncome || 0) + 1000;
                  gm.pushNotification("Bought rental property! +₹1000/day passive income.", "success");
                  gm.recordDecision("Purchased Real Estate");
                  gm.triggerCompanionAdvice("Real estate builds generational wealth. Great move!", "neutral");
                } else {
                  gm.pushNotification("Not enough cash.", "danger");
                }
            }},
            { label: 'Leave', action: () => {} }
          ],
          onClose: () => setCurrentEvent(null)
        });
        break;
    }
  };

  return (
    <div className="app-container">
      <World3D 
        onInteract={handleZoneInteraction} 
        onHover={(label: string | null) => setInteractionPrompt(label)}
        isPaused={!!currentEvent || !!gameOver || !!daySummary || showMarket} 
        energy={energy}
        day={day}
      />

      {interactionPrompt && !currentEvent && !gameOver && !daySummary && !showMarket && (
        <div className="interaction-prompt glass">
          [SPACE] Enter {interactionPrompt}
        </div>
      )}
      
      <div className="ui-layer" style={{ pointerEvents: (currentEvent || gameOver || daySummary || showMarket) ? 'auto' : 'none' }}>
        {!gameOver && (
          <>
            <HUD />
            <PlayerProfilePanel />
            <ObjectivesPanel />
            <NotificationFeed />
          </>
        )}

        {currentEvent && !gameOver && (
          <EventModal 
            title={currentEvent.title}
            description={currentEvent.description}
            choices={currentEvent.choices}
            onClose={currentEvent.onClose}
          />
        )}

        {showMarket && !gameOver && (
          <MarketBoard onClose={() => setShowMarket(false)} />
        )}

        {daySummary && !gameOver && (
          <DaySummaryModal 
            diff={daySummary.diff} 
            message={daySummary.msg} 
            onClose={() => setDaySummary(null)} 
          />
        )}

        <CompanionDialogue 
          message={companionMessage} 
          onClear={() => setCompanionMessage(null)} 
        />

        {gameOver && (
          <EndGameCinematic stats={gameOver.stats} history={gameOver.history} netWorth={gameOver.netWorth} />
        )}
      </div>
    </div>
  );
}

export default App;
