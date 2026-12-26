/** Follows a goal without ever changing speed suddenly, and never overshoots. */
export class Spring {
  value = 0;
  private speed = 0;

  /**
   * `quick` is how eagerly it follows; `limit` caps its speed near by;
   * a longer way may be faster by as much as it is longer.
   */
  constructor(
    private readonly quick: number,
    private readonly limit = Infinity,
  ) {}

  /** Stand at a value, at rest or already moving. */
  set(value: number, speed = 0) {
    this.value = value;
    this.speed = speed;
  }

  follow(goal: number, delta: number) {
    const { quick, value } = this;
    const away = value - goal;
    const near = Math.abs(away) < 0.0005 && Math.abs(this.speed) < 0.01;
    if (!delta || near) return this.set(goal);
    const most = (this.limit * Math.max(1, Math.abs(away)) * 2) / quick;
    const pull = Math.min(most, Math.max(-most, away));
    const push = (this.speed + quick * pull) * delta;
    const fade = Math.exp(-quick * delta);
    this.speed = (this.speed - quick * push) * fade;
    this.value = value - pull + (pull + push) * fade;
  }
}
