/** Hysteresis for the 3D canvas. Measure active play only. Wall time spent in
 * a menu, a paused animation or reading a card is neither fast nor slow. */
const SCALE = [1, .85, .7];
export class ResolutionBudget {
  level = 0;
  late = 0;
  smooth = 0;
  probation = 0;
  recovery = 7500;

  get scale() { return SCALE[this.level]; }

  /** Return true exactly when the backing store needs a new size. */
  sample(ms, allowRecovery = true) {
    if (!(ms > 0) || ms > 100) return false;
    this.late = ms > 24 ? this.late + 1 : Math.max(0, this.late - .5);
    this.probation = Math.max(0, this.probation - ms);
    if (this.late > 90) {
      this.late = this.smooth = 0;
      if (this.level === SCALE.length - 1) return false;
      // A device on the edge of its budget shouldn't keep reallocating
      // targets. Wait longer if the last upgrade immediately failed.
      this.recovery = this.probation ? Math.min(60000, this.recovery * 2) : 7500;
      this.probation = 0;
      this.level++;
      return true;
    }
    if (!this.level) return false;
    this.smooth = ms < 20 ? Math.min(this.recovery, this.smooth + ms)
                         : Math.max(0, this.smooth - ms * 6);
    return allowRecovery && this.recover();
  }

  recover() {
    if (!this.level || this.late > 0 || this.smooth < this.recovery) return false;
    this.level--;
    this.smooth = 0;
    this.probation = 7000;
    return true;
  }
}
