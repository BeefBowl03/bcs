import { Storage } from '@services/storage';
import { Events, pubsub } from '@services/pubsub';
import { BranchLocation } from '@models/branch-location';

// ZIP Code Header Management
export class HeaderZipCodeManager {
  storage = Storage.sessionForKey('locationInformation');

  /**
   * @type {HTMLElement|null}
   */
  zipDisplay;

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
      console.error('There is no working area to add/update a ZIP code');
      return;
    }

    // Check localStorage on page load
    this.updateZipCodeDisplay();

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

    // Listen for zip code updates from the modal
    window.addEventListener('zipCodeCollected', event => {
      this.updateZipCodeDisplay();
    });
  }

  updateZipCodeDisplay() {
    const locationInfo = this.storage.bindTo(new BranchLocation());
    if (locationInfo?.isValid) {
      // Show the zip code display, hide the trigger
      let thing = this.zipCollector;
      thing && thing.classList.add('hidden');

      // show
      thing = this.zipDisplay;
      thing && (thing.innerHTML = locationInfo.postalCode);
      thing && thing.classList.remove('hidden');
    } else {
      // I don't have a zip code and need to show a CTA
      let thing = null;
      thing = this.zipDisplay;
      thing && thing.classList.add('hidden');

      thing = this.zipCollector;
      thing && thing.classList.remove('hidden');

      setTimeout(() => {
        pubsub.publish(Events.raiseZipCodeModal);
      }, 2000);
    }
  }

  getStoredZipCode() {
    return sessionStorage.getItem('customerZipCode') || localStorage.getItem('customerZipCode');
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
