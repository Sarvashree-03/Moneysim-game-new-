import { GameManager } from './GameManager';

interface QueuedEvent {
  triggerDay: number;
  triggerMonth: number;
  triggerYear: number;
  title: string;
  description: string;
  choices: any[];
}

export class ConsequenceEngine {
  private gameManager: GameManager;
  private queuedEvents: QueuedEvent[] = [];
  
  private daysSkippedHealthcare = 0;
  private daysSkippedMeals = 0;

  constructor(gameManager: GameManager) {
    this.gameManager = gameManager;
  }

  public queueEvent(daysFromNow: number, title: string, description: string, choices: any[]) {
    const time = { ...this.gameManager.time };
    time.day += daysFromNow;
    
    while (time.day > 30) {
      time.day -= 30;
      time.month += 1;
    }
    while (time.month > 12) {
      time.month -= 12;
      time.year += 1;
    }

    this.queuedEvents.push({
      triggerDay: time.day,
      triggerMonth: time.month,
      triggerYear: time.year,
      title,
      description,
      choices
    });
  }

  public checkQueuedEvents() {
    const time = this.gameManager.time;
    
    const eventsToTrigger = this.queuedEvents.filter(e => 
      e.triggerYear < time.year || 
      (e.triggerYear === time.year && e.triggerMonth < time.month) ||
      (e.triggerYear === time.year && e.triggerMonth === time.month && e.triggerDay <= time.day)
    );

    this.queuedEvents = this.queuedEvents.filter(e => !eventsToTrigger.includes(e));

    eventsToTrigger.forEach((event, index) => {
      setTimeout(() => {
        this.gameManager.triggerEvent(event.title, event.description, event.choices);
      }, 500 * (index + 1));
    });
  }

  public rollRandomOvernightEvent() {
    // 30% chance for a random event every night
    if (Math.random() > 0.3) return;

    const events = [
      {
        title: "Laptop Broke",
        desc: "Your laptop died unexpectedly. You need it for work.",
        cost: 2000,
        type: 'bad'
      },
      {
        title: "Medical Emergency",
        desc: "You woke up with severe stomach pain. ER visit required.",
        cost: 3000,
        type: 'bad'
      },
      {
        title: "Unexpected Bonus",
        desc: "Your boss recognized your hard work!",
        cost: -4000, // Negative cost means you gain money
        type: 'good'
      },
      {
        title: "Investment Opportunity",
        desc: "A friend is starting a business and needs angel funding.",
        cost: 1000,
        type: 'invest'
      }
    ];

    const ev = events[Math.floor(Math.random() * events.length)];

    if (ev.type === 'bad') {
      this.gameManager.triggerEvent(ev.title, ev.desc, [
        {
          label: `Pay ₹${ev.cost}`,
          action: () => {
            if (this.gameManager.stats.cash < ev.cost) {
              // No emergency fund penalty
              this.gameManager.modifyStat('cash', -ev.cost);
              this.gameManager.modifyStat('stress', 40);
              this.gameManager.pushNotification("Went into debt to pay for emergency!", "danger");
            } else {
              this.gameManager.modifyStat('cash', -ev.cost);
            }
          }
        }
      ]);
    } else if (ev.type === 'good') {
      this.gameManager.triggerEvent(ev.title, ev.desc, [
        {
          label: `Awesome! (+₹${Math.abs(ev.cost)})`,
          action: () => {
            this.gameManager.modifyStat('cash', Math.abs(ev.cost));
            this.gameManager.modifyStat('happiness', 15);
          }
        }
      ]);
    } else if (ev.type === 'invest') {
      this.gameManager.triggerEvent(ev.title, ev.desc, [
        {
          label: `Invest ₹${ev.cost}`,
          action: () => {
            if (this.gameManager.stats.cash >= ev.cost) {
              this.gameManager.modifyStat('cash', -ev.cost);
              this.gameManager.netWorth.investments += ev.cost;
              this.gameManager.pushNotification("Investment made.", "success");
              // 50% chance it pays off later
              if (Math.random() > 0.5) {
                this.queueEvent(10, "Angel Investment Returns", "Your friend's business took off!", [
                  { label: "Cash out (+₹3000)", action: () => this.gameManager.modifyStat('cash', 3000) }
                ]);
              }
            } else {
              this.gameManager.pushNotification("Not enough cash to invest.", "warning");
            }
          }
        },
        { label: "Decline", action: () => {} }
      ]);
    }
  }

  // --- Handlers for specific player actions ---

  public handleWorkOvertime() {
    this.gameManager.modifyStat('cash', 1500);
    this.gameManager.modifyStat('stress', 30);
    this.gameManager.modifyStat('energy', -40);
    this.gameManager.advanceTime(4);
    this.gameManager.recordDecision("Worked overtime");
    this.gameManager.pushNotification("Worked Overtime: +₹1500", "info");

    if (this.gameManager.stats.stress > 80) {
      this.queueEvent(1, "Burnout", "You pushed yourself too hard and collapsed.", [
        {
          label: "Pay for recovery (-₹2000)",
          action: () => {
            this.gameManager.modifyStat('cash', -2000);
            this.gameManager.modifyStat('health', -20);
            this.gameManager.modifyStat('stress', -50);
          }
        }
      ]);
    }
  }

  public handleSkipHealthcare() {
    this.gameManager.modifyStat('cash', 500); // Saved money
    this.gameManager.recordDecision("Skipped healthcare");
    this.daysSkippedHealthcare++;

    if (this.daysSkippedHealthcare > 2) {
      this.queueEvent(5, "Medical Emergency", "Ignoring your health caught up with you.", [
        {
          label: "Emergency Surgery (-₹5000)",
          action: () => {
            this.gameManager.modifyStat('cash', -5000);
            this.gameManager.modifyStat('health', -30);
            this.gameManager.modifyStat('stress', 40);
          }
        }
      ]);
      this.daysSkippedHealthcare = 0; // Reset
    }
  }

  public handleSkipMeal() {
    this.gameManager.modifyStat('cash', 200);
    this.gameManager.modifyStat('energy', -20);
    this.daysSkippedMeals++;
    
    if (this.daysSkippedMeals > 3) {
      this.queueEvent(2, "Malnutrition", "Skipping meals has weakened your immune system.", [
        {
          label: "Buy Vitamins (-₹1000)",
          action: () => {
            this.gameManager.modifyStat('cash', -1000);
            this.gameManager.modifyStat('health', -15);
          }
        }
      ]);
      this.daysSkippedMeals = 0;
    }
    
    this.gameManager.modifyStat('health', -10);
    this.gameManager.modifyStat('energy', -15);
    this.gameManager.recordDecision("Skipped a meal to save money");
    this.gameManager.pushNotification("Saved money, but health dropped.", "info");
    this.gameManager.triggerCompanionAdvice("You saved a few bucks, but your health is your most valuable asset. Never neglect it.", 'angry');
  }

  public handleImpulseShopping() {
    this.gameManager.modifyStat('cash', -1500);
    this.gameManager.modifyStat('happiness', 40);
    this.gameManager.advanceTime(2);
    this.gameManager.recordDecision("Went impulse shopping");
    this.gameManager.triggerCompanionAdvice("Treating yourself is fine, but remember the 50/30/20 rule. Don't blow your savings on wants!", 'worry');

    this.queueEvent(10, "Credit Card Bill", "Your impulse purchases caught up with you.", [
      {
        label: "Pay minimum",
        action: () => {
          this.gameManager.modifyStat('cash', -200);
          this.gameManager.modifyStat('stress', 20);
        }
      },
      {
        label: "Pay full (-₹1500)",
        action: () => {
          this.gameManager.modifyStat('cash', -1500);
          this.gameManager.modifyStat('stress', -10);
        }
      }
    ]);
  }

  public handleTakeLoan() {
    this.gameManager.modifyStat('cash', 5000);
    this.gameManager.netWorth.debt += 5000;
    this.gameManager.pushNotification("Took out a ₹5000 Loan", "warning");
    this.gameManager.recordDecision("Took a bank loan");
    this.gameManager.triggerCompanionAdvice("High-interest debt is a trap! Make sure you prioritize paying off that ₹5000 loan immediately.", 'worry');

    this.queueEvent(15, "Loan Repayment Due", "The bank is collecting the loan plus interest.", [
      {
        label: "Pay ₹6000",
        action: () => {
          this.gameManager.modifyStat('cash', -6000);
          this.gameManager.netWorth.debt -= 5000;
          this.gameManager.pushNotification("Loan Repaid", "success");
        }
      },
      {
        label: "Default (Stress +50, Lose Assets)",
        action: () => {
          this.gameManager.modifyStat('stress', 50);
          this.gameManager.netWorth.assets *= 0.5;
          this.gameManager.netWorth.debt -= 5000;
          this.gameManager.pushNotification("Defaulted on Loan", "danger");
        }
      }
    ]);
  }

  public handleLendMoneyToFriend() {
    if (this.gameManager.stats.cash >= 2000) {
      this.gameManager.modifyStat('cash', -2000);
      this.gameManager.modifyStat('happiness', 10);
      this.gameManager.pushNotification("Lent ₹2000 to a friend", "info");
      this.gameManager.recordDecision("Lent money to a friend");
      this.gameManager.triggerCompanionAdvice("Lending to friends is risky. Treat it as a gift, not a guaranteed return.", 'neutral');

      // 70% chance they pay you back with interest, 30% chance they vanish
      if (Math.random() > 0.3) {
        this.queueEvent(7, "Friend Repayment", "Hey, thanks again for the help! Here is the money plus a little extra.", [
          { label: "Accept ₹2500", action: () => this.gameManager.modifyStat('cash', 2500) }
        ]);
      } else {
        this.queueEvent(10, "Friend Ghosted You", "You haven't heard from the friend you lent money to.", [
          { label: "Let it go (-₹2000, +20 Stress)", action: () => this.gameManager.modifyStat('stress', 20) }
        ]);
      }
    } else {
      this.gameManager.pushNotification("Not enough cash to lend.", "danger");
    }
  }
}
