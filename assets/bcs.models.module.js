export class BranchLocation {
  static unknown = () => {
    const instance = new BranchLocation();
    instance.city = 'Unknown';
    instance.stateCode = 'XX';
    instance.postalCode = '00000';
    instance.isOpen = true;
    instance.isClosed = false;
    instance.opensAt = '9 AM';
    instance.closesAt = '5 PM';
    return instance;
  };

  static sample = () => {
    const instance = new BranchLocation();
    instance.city = 'El Dorado';
    instance.stateCode = 'CO';
    instance.closesAt = '5 PM';
    instance.opensAt = '8 AM';
    instance.postalCode = '12345';
    return instance;
  };

  /**
   * type {Date}
   */
  timestamp = +new Date();

  /**
   * @type {string|null}
   */
  city;

  /**
   * @type {string|null}
   */
  stateCode;

  /**
   * @type {string|null|}
   */
  postalCode;

  /**
   * @type {boolean}
   */
  isOpen = false;

  /**
   * @type {boolean}
   */
  isClosed = false;

  /**
   * @type {string|null}
   */
  opensAt;

  /**
   * @type {string|null}
   */
  closesAt;

  stamp() {
    this.timestamp = +new Date();
  }

  toString() {
    return JSON.stringify(this);
  }

  static fromJSON(json) {
    if (!json || typeof json !== 'object') {
      return BranchLocation.unknown();
    }
    const instance = new BranchLocation();

    instance.city = json.city || null;
    instance.stateCode = json.stateCode || null;
    instance.postalCode = json.postalCode || null;
    instance.isOpen = json.isOpen || false;
    instance.isClosed = json.isClosed || false;
    instance.opensAt = json.opensAt || null;
    instance.closesAt = json.closesAt || null;

    return instance;
  }

  get isValid() {
    const now = +new Date();
    const drift = now - this.timestamp;
    const spoil = 1000 * 60 * 60 * 24; // 1 day
    const spoiled = drift > spoil;

    let maybe = true;
    // too old?
    maybe = maybe && !spoiled;

    // Not zip-code looking?
    maybe = maybe && /^\d{5}$/.test(this.postalCode);

    return maybe;
  }
}
