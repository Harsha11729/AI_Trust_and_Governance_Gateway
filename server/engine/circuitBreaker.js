// Production Circuit Breaker with AbortController, Guaranteed clearTimeout, and Half-Open Mutex

export const CircuitState = {
  CLOSED: 'CLOSED',
  OPEN: 'OPEN',
  HALF_OPEN: 'HALF_OPEN'
};

export class CircuitBreaker {
  constructor(name, options = {}) {
    this.name = name;
    this.failureThreshold = options.failureThreshold || 3;
    this.resetTimeoutMs = options.resetTimeoutMs || 5000;
    this.timeoutMs = options.timeoutMs || 4000;

    this.state = CircuitState.CLOSED;
    this.failureCount = 0;
    this.lastFailureTime = null;
    this.isTrialRunning = false; // Mutex for HALF_OPEN single trial
  }

  isOpen() {
    if (this.state === CircuitState.OPEN) {
      const now = Date.now();
      if (now - this.lastFailureTime > this.resetTimeoutMs) {
        this.state = CircuitState.HALF_OPEN;
        this.isTrialRunning = false;
        return false;
      }
      return true;
    }
    return false;
  }

  async execute(actionFn) {
    // Check if OPEN
    if (this.isOpen()) {
      const error = new Error(`CircuitBreaker [${this.name}] is OPEN. Requests temporarily halted.`);
      error.code = 'CIRCUIT_BREAKER_OPEN';
      error.breakerName = this.name;
      throw error;
    }

    // In HALF_OPEN, enforce single trial execution
    if (this.state === CircuitState.HALF_OPEN) {
      if (this.isTrialRunning) {
        const error = new Error(`CircuitBreaker [${this.name}] is in HALF_OPEN trial. Concurrent requests blocked.`);
        error.code = 'CIRCUIT_BREAKER_TRIAL_BUSY';
        error.breakerName = this.name;
        throw error;
      }
      this.isTrialRunning = true;
    }

    const abortController = new AbortController();
    let timer = null;

    try {
      // Set timeout timer and ensure controller aborts on expiration
      const timeoutPromise = new Promise((_, reject) => {
        timer = setTimeout(() => {
          abortController.abort();
          const timeoutErr = new Error(`CircuitBreaker [${this.name}] timed out after ${this.timeoutMs}ms`);
          timeoutErr.code = 'CIRCUIT_TIMEOUT';
          reject(timeoutErr);
        }, this.timeoutMs);
      });

      // Execute action with abort signal
      const result = await Promise.race([
        actionFn(abortController.signal),
        timeoutPromise
      ]);

      this.onSuccess();
      return result;
    } catch (err) {
      this.onFailure(err);
      throw err;
    } finally {
      // Guaranteed clearTimeout on SUCCESS or ERROR immediately!
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      if (this.state === CircuitState.HALF_OPEN) {
        this.isTrialRunning = false;
      }
    }
  }

  onSuccess() {
    this.failureCount = 0;
    this.state = CircuitState.CLOSED;
    this.isTrialRunning = false;
  }

  onFailure(err) {
    this.failureCount++;
    this.lastFailureTime = Date.now();

    if (this.state === CircuitState.HALF_OPEN || this.failureCount >= this.failureThreshold) {
      this.state = CircuitState.OPEN;
      this.isTrialRunning = false;
    }
  }

  getStatus() {
    return {
      name: this.name,
      state: this.state,
      failureCount: this.failureCount,
      isOpen: this.isOpen(),
      isTrialRunning: this.isTrialRunning
    };
  }

  // Force trip for testing
  trip() {
    this.state = CircuitState.OPEN;
    this.lastFailureTime = Date.now();
  }

  reset() {
    this.state = CircuitState.CLOSED;
    this.failureCount = 0;
    this.lastFailureTime = null;
    this.isTrialRunning = false;
  }
}

// Global instances for NeMo and LLM
export const nemoBreaker = new CircuitBreaker('NVIDIA_NeMo_Engine', {
  failureThreshold: 2,
  resetTimeoutMs: 5000,
  timeoutMs: 3000
});

export const llmBreaker = new CircuitBreaker('External_LLM_Provider', {
  failureThreshold: 3,
  resetTimeoutMs: 5000,
  timeoutMs: 4000
});
