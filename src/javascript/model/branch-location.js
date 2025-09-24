export class BranchLocation {
  /**
   * @type {string}
   */
  address;
  /**
   * @type {string}
   */
  city;

  /**
   * Key field
   *
   * @type {number}
   */
  id;

  /**
   * @type {string}
   */
  name;

  /**
   * @type {string}
   */
  phone;

  /**
   * @type {string}
   */
  state;

  /**
   * @type {string}
   */
  zip;

  toString() {
    return JSON.stringify(this);
  }

  static fromJSON(json) {
    const instance = new BranchLocation();
    Object.keys(json).forEach(key => {
      const normalizedKey = key.toLowerCase();
      if (instance.hasOwnProperty(normalizedKey)) {
        instance[normalizedKey] = json[key];
      }
    });
    return instance;
  }
}
