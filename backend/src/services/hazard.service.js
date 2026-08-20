/**
 * Hazard Service
 */
const store = require('../data/store');
const Hazard = require('../models/hazard.model');

class HazardService {
  getAllHazards() {
    return store.getAllHazards();
  }

  getHazardById(id) {
    const hazard = store.getHazardById(id);
    if (!hazard) {
      const err = new Error(`Hazard '${id}' not found`);
      err.statusCode = 404;
      err.code = 'HAZARD_NOT_FOUND';
      throw err;
    }
    return hazard;
  }

  createHazard(data) {
    if (!data.id) {
      data.id = `hazard-${Date.now()}`;
    }
    const hazard = new Hazard(data);
    return store.saveHazard(hazard.toJSON());
  }

  updateHazard(id, updates) {
    const existing = this.getHazardById(id);
    const updated = new Hazard({
      ...existing,
      ...updates,
      id // preserve ID
    });
    return store.saveHazard(updated.toJSON());
  }

  deleteHazard(id) {
    this.getHazardById(id); // throws 404 if not found
    return store.deleteHazard(id);
  }
}

module.exports = new HazardService();
