/**
 * Building Model
 */
class Building {
  constructor({ id, name, floors = [] }) {
    this.id = id;
    this.name = name || 'Unnamed Building';
    this.floors = Array.isArray(floors) ? floors : [];
  }

  toJSON() {
    return {
      id: this.id,
      name: this.name,
      floors: this.floors
    };
  }
}

module.exports = Building;
