import { ConsequenceEngine } from './ConsequenceEngine';

export interface PlayerStats {
  cash: number;
  health: number;
  energy: number;
  stress: number;
  happiness: number;
  reputation: number;
  knowledge: number;
}

export interface GameTime {
  day: number;
  month: number;
  year: number;
}

export interface PlayerProfile {
  name: string;
  age: number;
  occupation: string;
  salary: number;
  apartment: string;
}

export interface NetWorth {
  cash: number;
  investments: number;
  assets: number;
  debt: number;
}

export interface Objective {
  id: string;
  text: string;
  completed: boolean;
  type: 'save' | 'invest' | 'stress' | 'time' | 'event';
  targetValue?: number;
}

export interface GameNotification {
  id: string;
  text: string;
  type: 'info' | 'success' | 'warning' | 'danger';
  timestamp: number;
}

export interface MarketStock {
  symbol: string;
  name: string;
  price: number;
  sharesOwned: number;
  dailyChangePercent: number;
}

export interface DailyDiff {
  income: number;
  expenses: number;
  investmentChange: number;
  healthChange: number;
  stressChange: number;
  netWorthChange: number;
}

export interface CompanionMessage {
  text: string;
  emotion: 'happy' | 'worry' | 'neutral' | 'angry';
}

export type EventCallback = (title: string, description: string, choices: any[]) => void;
export type SummaryCallback = (diff: DailyDiff, summaryMsg: string) => void;
export type CompanionCallback = (msg: CompanionMessage) => void;

export class GameManager {
  private static instance: GameManager;
  
  public stats: PlayerStats;
  public time: GameTime;
  public profile: PlayerProfile;
  public netWorth: NetWorth;
  public objectives: Objective[];
  public notifications: GameNotification[] = [];
  public market: MarketStock[];
  public consequenceEngine: ConsequenceEngine;
  
  // Track start of day values to calculate DailyDiff
  private startOfDayStats!: PlayerStats;
  private startOfDayNetWorth!: NetWorth;
  public dailyDiff: DailyDiff;
  
  private onStatsChanged?: (stats: PlayerStats) => void;
  private onTimeChanged?: (time: GameTime) => void;
  private onEventTriggered?: EventCallback;
  private onDaySummary?: SummaryCallback;
  private onGameOver?: (summary: any) => void;
  private onCompanionAdvice?: CompanionCallback;
  
  private history: string[] = [];
  private notificationCounter = 0;
  private marketCrashQueued = false;

  private constructor() {
    this.stats = { cash: 10000, health: 100, energy: 100, stress: 0, happiness: 80, reputation: 50, knowledge: 20 };
    this.time = { day: 1, month: 1, year: 1 };
    this.profile = { name: "Alex", age: 22, occupation: "Junior Analyst", salary: 25000, apartment: "Studio Apartment" };
    this.netWorth = { cash: 10000, investments: 2000, assets: 1000, debt: 0 };
    
    this.objectives = [
      { id: 'pay_rent', text: 'Pay Rent (₹15,000)', completed: false, type: 'event' },
      { id: 'save_10k', text: 'Save ₹15,000', completed: false, type: 'save', targetValue: 15000 },
      { id: 'keep_stress_low', text: 'Keep Stress Below 50', completed: true, type: 'stress', targetValue: 50 }
    ];

    this.market = [
      { symbol: 'TECH', name: 'TechCorp', price: 150, sharesOwned: 0, dailyChangePercent: 0 },
      { symbol: 'GRN', name: 'GreenEnergy', price: 80, sharesOwned: 0, dailyChangePercent: 0 },
      { symbol: 'CTYB', name: 'CityBank', price: 120, sharesOwned: 0, dailyChangePercent: 0 },
      { symbol: 'URB', name: 'UrbanBuild', price: 60, sharesOwned: 0, dailyChangePercent: 0 }
    ];

    this.dailyDiff = { income: 0, expenses: 0, investmentChange: 0, healthChange: 0, stressChange: 0, netWorthChange: 0 };
    this.consequenceEngine = new ConsequenceEngine(this);
    this.snapshotStartOfDay();
  }

  public static getInstance(): GameManager {
    if (!GameManager.instance) {
      GameManager.instance = new GameManager();
    }
    return GameManager.instance;
  }

  public setCallbacks(
    onStatsChanged: (stats: PlayerStats) => void,
    onTimeChanged: (time: GameTime) => void,
    onEventTriggered: EventCallback,
    onDaySummary: SummaryCallback,
    onGameOver: (summary: any) => void,
    onCompanionAdvice: CompanionCallback
  ) {
    this.onStatsChanged = onStatsChanged;
    this.onTimeChanged = onTimeChanged;
    this.onEventTriggered = onEventTriggered;
    this.onDaySummary = onDaySummary;
    this.onGameOver = onGameOver;
    this.onCompanionAdvice = onCompanionAdvice;
  }

  public triggerCompanionAdvice(text: string, emotion: 'happy' | 'worry' | 'neutral' | 'angry' = 'neutral') {
    if (this.onCompanionAdvice) {
      this.onCompanionAdvice({ text, emotion });
    }
  }

  public pushNotification(text: string, type: 'info' | 'success' | 'warning' | 'danger' = 'info') {
    const notif: GameNotification = { id: `notif_${this.notificationCounter++}`, text, type, timestamp: Date.now() };
    this.notifications.unshift(notif);
    if (this.notifications.length > 50) this.notifications.pop();
  }

  public getNotifications() {
    return this.notifications;
  }

  public clearNotification(id: string) {
    this.notifications = this.notifications.filter(n => n.id !== id);
  }

  public modifyStat(stat: keyof PlayerStats, amount: number, silent = false) {
    this.stats[stat] += amount;
    
    if (stat !== 'cash') {
      this.stats[stat] = Math.max(0, Math.min(100, this.stats[stat]));
    } else {
      this.netWorth.cash = this.stats.cash;
      if (amount > 0) this.dailyDiff.income += amount;
      else this.dailyDiff.expenses += Math.abs(amount);
      if (!silent) this.pushNotification(`Cash ${amount > 0 ? '+' : ''}${amount}`, amount > 0 ? 'success' : 'warning');
    }
    
    if (this.onStatsChanged) this.onStatsChanged({ ...this.stats });
    this.checkObjectives();
  }

  public advanceTime(hours: number) {
    this.modifyStat('energy', -2 * hours, true);
    // Time advances but we don't trigger end-of-day automatically anymore.
    // End of day is now triggered explicitly by resting at the apartment.
  }

  public snapshotStartOfDay() {
    this.startOfDayStats = { ...this.stats };
    this.startOfDayNetWorth = { ...this.netWorth };
    this.dailyDiff = { income: 0, expenses: 0, investmentChange: 0, healthChange: 0, stressChange: 0, netWorthChange: 0 };
  }

  public endDay() {
    // Process overnight logic
    this.time.day += 1;
    if (this.time.day > 30) {
      this.time.day -= 30;
      this.time.month += 1;
      this.payMonthlySalary();
    }
    if (this.time.month > 12) {
      this.time.month -= 12;
      this.time.year += 1;
    }
    
    if (this.onTimeChanged) this.onTimeChanged({ ...this.time });

    // Market fluctuations
    this.processMarket();
    
    // Calculate final Diffs
    this.dailyDiff.healthChange = this.stats.health - this.startOfDayStats.health;
    this.dailyDiff.stressChange = this.stats.stress - this.startOfDayStats.stress;
    this.dailyDiff.netWorthChange = this.calculateTotalNetWorth() - (this.startOfDayNetWorth.cash + this.startOfDayNetWorth.investments + this.startOfDayNetWorth.assets - this.startOfDayNetWorth.debt);

    // Process Passive Income (Real Estate)
    let summaryMsg = "Another day in the city concludes.";
    const rent = (this as any).rentalIncome || 0;
    if (rent > 0) {
      this.modifyStat('cash', rent);
      summaryMsg += ` | Rental Income: +₹${rent}`;
    }

    // Call summary modal (will pause game visually via React state)
    if (this.onDaySummary) {
      this.onDaySummary({ ...this.dailyDiff }, summaryMsg);
    }

    // Process consequences and random events
    this.consequenceEngine.checkQueuedEvents();
    this.consequenceEngine.rollRandomOvernightEvent();

    this.stats.energy = 100; // Reset energy
    this.snapshotStartOfDay();
    this.checkObjectives();
    this.checkEndGame();
  }

  private payMonthlySalary() {
    this.modifyStat('cash', this.profile.salary, true);
    this.pushNotification(`Salary Credited +₹${this.profile.salary}`, 'success');
    this.consequenceEngine.queueEvent(1, "Rent Due", "It's the first of the month. Rent is due.", [
      { label: "Pay Rent (-₹15,000)", action: () => {
          this.modifyStat('cash', -15000);
          this.completeObjective('pay_rent');
      }},
      { label: "Delay Payment", action: () => {
          this.pushNotification("Rent delayed. Landlord is unhappy.", "warning");
          this.modifyStat('stress', 20);
          this.consequenceEngine.queueEvent(3, "Eviction Notice", "Pay rent immediately + late fee.", [
            { label: "Pay (-₹17,000)", action: () => this.modifyStat('cash', -17000) }
          ]);
      }}
    ]);
  }

  private processMarket() {
    let totalInvestChange = 0;
    this.market.forEach(stock => {
      // Random walk between -10% and +10%
      const change = (Math.random() * 20 - 10);
      stock.dailyChangePercent = change;
      stock.price = Math.max(1, stock.price * (1 + change / 100));
      if (stock.sharesOwned > 0) {
        totalInvestChange += (stock.sharesOwned * stock.price) * (change / 100);
      }
    });
    this.netWorth.investments += totalInvestChange;
    this.dailyDiff.investmentChange = totalInvestChange;
  }

  public calculateTotalNetWorth() {
    return this.netWorth.cash + this.netWorth.investments + this.netWorth.assets - this.netWorth.debt;
  }

  public buyStock(symbol: string, amountToInvest: number) {
    if (this.stats.cash < amountToInvest) {
      this.pushNotification("Not enough cash!", "danger");
      return;
    }
    const stock = this.market.find(s => s.symbol === symbol);
    if (stock) {
      this.modifyStat('cash', -amountToInvest);
      const shares = amountToInvest / stock.price;
      stock.sharesOwned += shares;
      this.netWorth.investments += amountToInvest;
      this.pushNotification(`Bought ${stock.name} stock`, "success");
      
      // WOW Moment Demo Script
      if (amountToInvest >= 2000 && !this.marketCrashQueued) {
        this.marketCrashQueued = true;
        this.consequenceEngine.queueEvent(3, "BREAKING NEWS: MARKET CRASH", "The global economy took an unexpected turn. Stocks have plummeted overnight.", [
          { label: "Check Portfolio", action: () => {
             this.market.forEach(s => {
               s.price *= 0.6; // Drop prices by 40%
             });
             // Force recalculate net worth to show the drop immediately
             this.netWorth.investments = this.market.reduce((acc, curr) => acc + (curr.sharesOwned * curr.price), 0);
             this.triggerCompanionAdvice("High returns often come with high risk. Diversification and emergency savings protect against uncertainty.", 'worry');
             this.modifyStat('stress', 40);
          }}
        ]);
      }
    }
  }

  public checkObjectives() {
    this.objectives.forEach(obj => {
      if (obj.type === 'save' && obj.targetValue) {
        obj.completed = this.stats.cash >= obj.targetValue;
      }
      if (obj.type === 'stress' && obj.targetValue) {
        obj.completed = this.stats.stress < obj.targetValue;
      }
    });
  }

  public completeObjective(id: string) {
    const obj = this.objectives.find(o => o.id === id);
    if (obj) {
      obj.completed = true;
      this.pushNotification(`Objective Completed: ${obj.text}`, 'success');
    }
  }

  public recordDecision(decision: string) {
    this.history.push(decision);
  }

  public triggerEvent(title: string, description: string, choices: any[]) {
    if (this.onEventTriggered) {
      this.onEventTriggered(title, description, choices);
    }
  }

  public checkEndGame() {
    if (this.time.day > 30 && this.time.month === 1 && this.time.year === 1) { 
      // Changed to 30 days for demo pacing
      this.triggerGameOver();
    }
  }

  public triggerGameOver() {
    if (this.onGameOver) {
      this.onGameOver({
        stats: this.stats,
        history: this.history,
        netWorth: this.calculateTotalNetWorth()
      });
    }
  }
}
