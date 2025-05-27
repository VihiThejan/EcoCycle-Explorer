class SensorStateManager {
  constructor() {
    this.activeCollectors = new Set();
    this.isGloballyActive = false;
  }

  // Register a new collector instance
  registerCollector(collectorId) {
    this.activeCollectors.add(collectorId);
    this.isGloballyActive = true;
    console.log(`📱 Registered sensor collector: ${collectorId}`);
  }

  // Unregister a collector instance
  unregisterCollector(collectorId) {
    this.activeCollectors.delete(collectorId);
    if (this.activeCollectors.size === 0) {
      this.isGloballyActive = false;
    }
    console.log(`📱 Unregistered sensor collector: ${collectorId}`);
  }

  // Check if any collector is active
  hasActiveCollectors() {
    return this.activeCollectors.size > 0;
  }

  // Force cleanup all collectors
  cleanup() {
    console.log('🧹 Force cleanup all sensor collectors');
    this.activeCollectors.clear();
    this.isGloballyActive = false;
  }

  // Get status
  getStatus() {
    return {
      isGloballyActive: this.isGloballyActive,
      activeCollectors: Array.from(this.activeCollectors),
      count: this.activeCollectors.size
    };
  }
}

export default new SensorStateManager();