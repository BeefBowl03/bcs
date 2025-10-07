import { Storage } from '@service/storage';
import { Events, pubsub } from '@service/pubsub';
import { BranchLocation } from '@model/branch-location';
import logger from '@service/logger';
import initializer from '@service/initializer';

// ZIP Code Header Management
export class HeaderZipCodeSelector extends HTMLElement {
  storage = Storage.sessionForKey('locationInformation');

  /**
   * @type {HTMLElement}
   */
  zipDisplay;

  /** @type {boolean} */
  hasLocationInformation = false;

  /**
   * @type {HTMLElement}
   */
  zipCollector;

  async init() {
    // Listen for events that say a ZIP code was collected.
    // Our component will need to update itself when a new value appears.
    pubsub.sub(Events.zipCodeResolved, zipCodeData => {
      sessionStorage.setItem('customerZipCode', zipCodeData.zip);
      this.updateZipCodeDisplay(zipCodeData);
    });

    // Handle trigger click (show modal)
    this.zipCollector.addEventListener('click', e => {
      e.preventDefault();
      e.stopImmediatePropagation();
      pubsub.publish(Events.raiseZipCodeModal);
    });

    // Handle display click (allow changing zip code)
    if (this.zipDisplay) {
      this.zipDisplay.addEventListener('click', () => {
        pubsub.publish(Events.raiseZipCodeModal);
      });
    }

    // Is there anything in storage already?
    const storedZip = this.getStoredLocationInformation();
    if (!!storedZip) {
      const data = Object.assign(new BranchLocation(), JSON.parse(storedZip));
      if (5 === data?.zip?.length) {
        this.hasLocationInformation = true;
        this.updateZipCodeDisplay(data);
      } else {
        this.hasLocationInformation = false;
        this.updateZipCodeDisplay(null);
      }
    } else {
      this.updateZipCodeDisplay(null);
    }

    if (!this.hasLocationInformation) {
      // Check to see if this is the home page or the checkout page
      const isHomePage = window.location.pathname === '/';
      const isCheckoutPage = window.location.pathname === '/checkout';
      const isCartPage = window.location.pathname === '/cart';
      const shouldRaiseModal = isHomePage || isCheckoutPage || isCartPage;
      if (shouldRaiseModal) {
        setTimeout(() => {
          pubsub.publish(Events.raiseZipCodeModal);
        }, 3000);
      }
    }
  }

  constructor() {
    super();
    this.zipDisplay = this.querySelector('.zip-code-display');
    this.zipCollector = this.querySelector('.zip-code-collector');
    if (!this.zipDisplay || !this.zipCollector) {
      return;
    }

    this.init().then(() => {});
  }

  /**
   * Update the ZIP code display in the header
   * @param {ZipCode} zipCodeData
   */
  updateZipCodeDisplay(zipCodeData) {
    if (!zipCodeData) {
      this.zipDisplay.classList.add('hidden');
      this.zipCollector.classList.remove('hidden');
      return;
    }

    if (5 === zipCodeData?.zip?.length) {
      // Show the zip code display, hide the trigger
      this.zipCollector.classList.add('hidden');

      // show
      this.zipDisplay.innerHTML = zipCodeData.zip;
      this.zipDisplay.classList.remove('hidden');
    }
  }

  getStoredLocationInformation() {
    return (
      sessionStorage.getItem('locationInformation') || localStorage.getItem('locationInformation')
    );
  }

  isValidZipCode(zipCode) {
    return zipCode && /^\d{5}$/.test(zipCode);
  }

  static register() {
    if (!customElements.get('header-zip-code-selector')) {
      customElements.define('header-zip-code-selector', HeaderZipCodeSelector);
    }
  }
}

HeaderZipCodeSelector.register();
