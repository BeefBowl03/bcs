class Initializer {
  /**
   * Run a callback when the DOM is ready or right now if it is already ready already.
   * @param callback {function}
   */
  domReady(callback) {
    if (!callback || 'function' !== typeof callback) {
      throw new Error('Error: The required `callback` argument must be a function.');
    }

    const readyState = document.readyState;

    'loading' === readyState ? document.addEventListener('DOMContentLoaded', callback) : callback();
  }

  /**
   * Synonym for domReady.
   * @see domReady
   * @param callback {function}
   */
  asap(callback) {
    return this.domReady(callback);
  }
}

const initializer = new Initializer();
export default initializer;
