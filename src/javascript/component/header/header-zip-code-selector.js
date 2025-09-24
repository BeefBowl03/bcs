import { Storage } from '@service/storage';
import { Events, pubsub } from '@service/pubsub';
import { BranchLocation } from '@model/branch-location';
import logger from '@service/logger';

// ZIP Code Header Management
export class HeaderZipCodeManager {
  storage = Storage.sessionForKey('locationInformation');

  /**
   * @type {HTMLElement|null}
   */
  zipDisplay;

  /** @type {boolean} */
  hasLocationInformation = false;

  /**
   * @type {HTMLElement|null}
   */
  zipCollector;

  /**
   * @type {HTMLElement|null}
   */
  swivel;

  constructor() {
    this.swivel = document.querySelector('.zip-code-swivel');
    if (!!this.swivel) {
      this.zipDisplay = this.swivel.querySelector('.zip-code-display');
      this.zipCollector = this.swivel.querySelector('.zip-code-collector');
      this.init();
    }
  }

  init() {
    if (!this.swivel) {
      logger.error('There is no working area to add/update a ZIP code');
      return;
    }

    // Handle trigger click (show modal)
    this.zipCollector &&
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

    pubsub.sub(Events.zipCodeResolved, zipCodeData => {
      sessionStorage.setItem('customerZipCode', zipCodeData.zip);
      this.updateZipCodeDisplay(zipCodeData);
    });
  }

  /**
   * Update the ZIP code display in the header
   * @param {ZipCode} zipCodeData
   */
  updateZipCodeDisplay(zipCodeData) {
    if (!zipCodeData) {
      let thing = null;
      thing = this.zipDisplay;
      thing && thing.classList.add('hidden');

      thing = this.zipCollector;
      thing && thing.classList.remove('hidden');

      setTimeout(() => {
        pubsub.publish(Events.raiseZipCodeModal);
      }, 2000);

      return;
    }
    if (5 === zipCodeData?.zip?.length) {
      // Show the zip code display, hide the trigger
      let thing = this.zipCollector;
      thing && thing.classList.add('hidden');

      // show
      thing && (thing.innerHTML = zipCodeData.zip);
      thing && thing.classList.remove('hidden');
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
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    new HeaderZipCodeManager();
  });
} else {
  new HeaderZipCodeManager();
}
