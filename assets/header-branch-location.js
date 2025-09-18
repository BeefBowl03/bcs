if (!customElements.get('header-branch-location')) {
  class HeaderBranchLocation extends HTMLElement {
    static locations = {
      12345: {
        city: 'Happytown',
        state: 'CA',
        status: 'Open',
        status_until: '5 PM',
      },
    };

    /**
     * @type {string|null}
     */
    currentZipCode;

    constructor() {
      super();
      this.init();
    }

    init() {
      // Try reading the current zip code from storage

      const stored = localStorage?.getItem('customerZipCode');
      if (!!stored?.trim().length) {
        this.currentZipCode = stored;
      }
    }
  }
}
