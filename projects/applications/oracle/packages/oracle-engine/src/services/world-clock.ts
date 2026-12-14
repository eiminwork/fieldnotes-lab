import pino from 'pino';

/**
 * The World Clock maintains game time.
 * 1 real hour = 1 game day
 * 1 real day ≈ 1 game month
 * 1 real month ≈ 2 game years
 */

export class WorldClock {
  private logger: pino.Logger;
  private interval: NodeJS.Timeout | null = null;
  private gameYear: number = 1;
  private gameMonth: number = 1;
  private gameDay: number = 1;
  private gameHour: number = 6; // start at dawn

  private readonly TICK_INTERVAL_MS = 150_000; // 2.5 real minutes = 1 game hour
  private readonly HOURS_PER_DAY = 24;
  private readonly DAYS_PER_MONTH = 30;
  private readonly MONTHS_PER_YEAR = 12;

  private moonPhases = [
    'new_moon', 'waxing_crescent', 'first_quarter', 'waxing_gibbous',
    'full_moon', 'waning_gibbous', 'last_quarter', 'waning_crescent',
  ];

  private seasons = ['spring', 'summer', 'autumn', 'winter'] as const;

  constructor(logger: pino.Logger) {
    this.logger = logger.child({ service: 'WorldClock' });
  }

  start(): void {
    this.logger.info(`World Clock started. Year ${this.gameYear}, Day ${this.gameDay}, Hour ${this.gameHour}`);

    this.interval = setInterval(() => {
      this.tick();
    }, this.TICK_INTERVAL_MS);
  }

  stop(): void {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
      this.logger.info('World Clock stopped');
    }
  }

  private tick(): void {
    this.gameHour++;

    if (this.gameHour >= this.HOURS_PER_DAY) {
      this.gameHour = 0;
      this.gameDay++;

      if (this.gameDay > this.DAYS_PER_MONTH) {
        this.gameDay = 1;
        this.gameMonth++;

        if (this.gameMonth > this.MONTHS_PER_YEAR) {
          this.gameMonth = 1;
          this.gameYear++;
          this.logger.info({ year: this.gameYear }, '🌅 A new year dawns');
        }
      }
    }

    // Log significant time transitions
    if (this.gameHour === 6) {
      this.logger.debug({ day: this.gameDay, month: this.gameMonth }, '☀️ Dawn breaks');
    }
    if (this.gameHour === 18) {
      this.logger.debug({ day: this.gameDay, month: this.gameMonth }, '🌙 Dusk falls');
    }
  }

  getGameTime() {
    return {
      currentYear: this.gameYear,
      currentMonth: this.gameMonth,
      currentDay: this.gameDay,
      currentHour: this.gameHour,
      moonPhase: this.getMoonPhase(),
      season: this.getSeason(),
    };
  }

  private getMoonPhase(): string {
    // Day of month maps to 8 moon phases
    const phaseIndex = this.gameDay % 8;
    return this.moonPhases[phaseIndex];
  }

  private getSeason(): string {
    // Each season lasts 3 months
    const seasonIndex = Math.floor((this.gameMonth - 1) / 3);
    return this.seasons[seasonIndex];
  }

  /**
   * Convert a real date to approximate game date for display
   */
  static realToGameAge(realMsSinceCreation: number): number {
    const realHours = realMsSinceCreation / (1000 * 60 * 60);
    const gameDays = realHours; // 1 real hour = 1 game day
    const gameYears = gameDays / (30 * 12); // approximate
    return Math.floor(gameYears);
  }
}