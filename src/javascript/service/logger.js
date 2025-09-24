class Logger {
  /**
   * @type {boolean}
   */
  enabled;

  constructor() {
    this.enabled = true;
  }

  /**
   * Log a message to the console.
   * @param {string} message
   * @param {*} [anything] - Optional parameter of any type
   * @returns {Logger}
   */
  log(message, anything) {
    this.enabled && console.log(message, anything);
    return this;
  }

  /**
   * Log a warning to the console.
   * @param {string} message
   * @param {*} [anything] - Optional parameter of any type
   * @returns {Logger}
   */
  warn(message, anything) {
    this.enabled && console.warn(message, anything);
    return this;
  }

  /**
   * Log an error to the console.
   * @param {string} message
   * @param {*} [anything] - Optional parameter of any type
   * @returns {Logger}
   */
  error(message, anything) {
    this.enabled && console.error(message, anything);
    return this;
  }

  /**
   * Log a debug message to the console.
   * @param {string} message
   * @param {*} [anything] - Optional parameter of any type
   * @returns {Logger}
   */
  debug(message, anything) {
    this.enabled && console.debug(message, anything);
    return this;
  }

  /**
   * Log a table to the console.
   * @param {*} message - Data to display in table format
   * @returns {Logger}
   */
  table(message) {
    this.enabled && console.table(message);
  }

  /**
   * Dissect an object in the console.
   * @param {*} message - Object to inspect
   * @returns {Logger}
   */
  dir(message) {
    this.enabled && console.dir(message);
    return this;
  }

  /**
   * Group a set of console messages together.
   * @param {string} name - Group name
   * @returns {Logger}
   */
  group(name) {
    this.enabled && console.group(name);
    return this;
  }

  /**
   * End a group of console messages.
   * @returns {Logger}
   */
  groupEnd() {
    this.enabled && console.groupEnd();
    return this;
  }

  /**
   * Log a stack trace to the console.
   * @param {string} message
   * @param {*} [anything] - Optional parameter of any type
   */
  trace(message, anything) {
    this.enabled && console.trace(message, anything);
  }

  /**
   * Log an info message to the console.
   * @param {string} message
   * @param {*} [anything] - Optional parameter of any type
   */
  info(message, anything) {
    this.enabled && console.info(message, anything);
  }
}

const logger = new Logger();
export default logger;
