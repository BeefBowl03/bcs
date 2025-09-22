import { BranchLocation } from '@models/branch-location';
import { Storage } from '@services/storage';
import { pubsub } from '@services/pubsub';

export class ZipCodeModalManager {
  /**
   *
   * @type {boolean}
   */
  raised = false;

  /**
   *
   * @type {Storage}
   */
  storage = Storage.sessionForKey('locationInformation');

  /**
   * @type {BranchLocation|null}
   */
  currentLocation = new BranchLocation();

  /**
   * @type {string}
   */
  modalId;

  /**
   * @type {HTMLDialogElement|null}
   */
  dialog;

  /**
   * @type {HTMLInputElement|null}
   */
  input;

  /**
   * @type {HTMLFormElement|null}
   */
  form;

  /**
   * @type {HTMLElement|null}
   */
  errorMessage;

  /**
   * @type {HTMLButtonElement|null}
   */
  submitButton;

  /**
   * @type {NodeListOf<HTMLElement>}
   */
  closeButtons;

  /**
   * @type {string}
   */
  currentContext;

  constructor(modalId) {
    this.currentLocation = this.getStoredLocationInformation();
    this.dialog = document.getElementById(`${modalId}-dialog`);
    if (!this.dialog) {
      return;
    }

    this.modalId = modalId;
    this.dialog = document.getElementById(`${modalId}-dialog`);
    this.input = document.getElementById(`${modalId}-input`);
    this.form = this.dialog.querySelector('[data-zipcode-form]');
    this.errorMessage = this.dialog.querySelector('[data-error-message]');
    this.submitButton = this.dialog.querySelector('[data-submit-zipcode]');
    this.closeButtons = this.dialog.querySelectorAll('[data-modal-close]');
    this.currentContext = modalId.includes('checkout') ? 'checkout' : 'entry';

    this.init();
  }

  init() {
    pubsub.subscribe('zip-code-modal:show', () => {
      this.show();
    });

    // Form submission
    this.form.addEventListener('submit', e => {
      e.preventDefault();
      this.handleSubmit();
    });

    // Input formatting and validation
    this.input.addEventListener('input', () => {
      this.formatInput();
      this.clearError();
    });

    // Enter key handling
    this.input.addEventListener('keypress', e => {
      if (e.key === 'Enter') {
        e.preventDefault();
        this.handleSubmit();
      }
    });

    // Close button handlers
    this.closeButtons.forEach(button => {
      button.addEventListener('click', () => this.close());
    });

    // Submit button click
    this.submitButton.addEventListener('click', e => {
      e.preventDefault();
      this.handleSubmit();
    });

    // Dialog close event (handles ESC key and click outside)
    this.dialog.addEventListener('close', () => {
      this.onDialogClose();
    });

    // Handle backdrop click (click outside dialog)
    this.dialog.addEventListener('click', e => {
      if (e.target === this.dialog) {
        this.close();
      }
    });

    // Prevent form submission from closing dialog unexpectedly
    this.dialog.addEventListener('cancel', e => {
      // Allow ESC to close, but prevent other cancellation
      if (e.type === 'cancel') {
        this.close();
      }
    });
  }

  show() {
    if (this.raised) {
      return;
    }
    this.reset();

    this.raised = true;

    // Show the dialog as modal (blocks interaction with rest of page)
    this.dialog.showModal();

    // Focus input after dialog opens
    requestAnimationFrame(() => {
      this.input.focus();
    });

    this.trackEvent('modal_displayed', { context: this.currentContext });
  }

  close() {
    // Add exit animation
    this.dialog.classList.add('animate-slide-out');

    // Close dialog after animation
    setTimeout(() => {
      this.raised = false;
      this.dialog.close();
      this.dialog.classList.remove('animate-slide-out');
    }, 200);
  }

  onDialogClose() {
    // This runs when dialog is actually closed
    this.raised = false;
    this.trackEvent('modal_closed', { context: this.currentContext });
  }

  reset() {
    this.input.value = '';
    this.clearError();
    this.submitButton.disabled = false;
    this.submitButton.textContent = 'Continue';
    this.raised = false;
  }

  formatInput() {
    let value = this.input.value.replace(/\D/g, '');
    if (value.length > 5) {
      value = value.substring(0, 5);
    }
    this.input.value = value;
  }

  validateZipCode(zipCode) {
    return /^\d{5}$/.test(zipCode);
  }

  showError(message = 'Please enter a valid 5-digit ZIP code.') {
    this.input.classList.add('border-red-500', 'focus:border-red-500', 'focus:ring-red-200');
    this.input.classList.remove('border-gray-200', 'focus:border-blue-500', 'focus:ring-blue-200');
    this.errorMessage.textContent = message;
    this.errorMessage.classList.remove('hidden');

    // Set aria-invalid for accessibility
    this.input.setAttribute('aria-invalid', 'true');
    this.input.setAttribute('aria-describedby', this.errorMessage.id);
  }

  clearError() {
    this.input.classList.remove('border-red-500', 'focus:border-red-500', 'focus:ring-red-200');
    this.input.classList.add('border-gray-200', 'focus:border-blue-500', 'focus:ring-blue-200');
    this.errorMessage.classList.add('hidden');

    // Clear aria-invalid
    this.input.removeAttribute('aria-invalid');
    this.input.removeAttribute('aria-describedby');
  }

  async handleSubmit() {
    const zipCode = this.input.value.trim();

    if (!this.validateZipCode(zipCode)) {
      this.showError();
      this.input.focus();
      return;
    }

    this.submitButton.disabled = true;
    this.submitButton.textContent = 'Processing...';

    try {
      // Store the ZIP code
      this.storeZipCode(zipCode);

      // Track successful submission
      this.trackEvent('zipcode_submitted', {
        zipCode,
        context: this.currentContext,
      });

      // Simulate API delay (remove in production)
      await new Promise(resolve => setTimeout(resolve, 800));

      // Handle success
      this.handleSuccess(zipCode);
    } catch (error) {
      console.error('Error submitting ZIP code:', error);
      this.showError('Something went wrong. Please try again.');
      this.submitButton.disabled = false;
      this.submitButton.textContent = 'Continue';
    }
  }

  storeZipCode(zipCode) {
    const instance = this.getStoredLocationInformation();
    instance.postalCode = zipCode;
    instance.stamp();
    this.storage.write(instance);

    // Shopify-specific storage
    if (typeof Shopify !== 'undefined' && Shopify.checkout) {
      // Add to checkout attributes
      Shopify.checkout.attributes = Shopify.checkout.attributes || {};
      Shopify.checkout.attributes.customer_zip_code = zipCode;
    }

    console.log(`ZIP code ${zipCode} stored for branch mapping (context: ${this.currentContext})`);
  }

  handleSuccess(zipCode) {
    // Close modal
    this.close();

    // Dispatch custom event for other scripts to listen to
    window.dispatchEvent(
      new CustomEvent('zipCodeCollected', {
        detail: {
          zipCode,
          context: this.currentContext,
          timestamp: Date.now(),
        },
      })
    );
  }

  isVisible() {
    return this.dialog.open;
  }

  trackEvent(eventName, data = {}) {
    console.log('ZIP Modal Event:', eventName, data);

    // Google Analytics 4
    if (typeof gtag !== 'undefined') {
      gtag('event', eventName, {
        event_category: 'ZIP_Modal',
        event_label: data.context,
        custom_parameter_1: data.context,
        custom_parameter_2: data.zipCode,
      });
    }

    // Shopify Analytics
    if (typeof ShopifyAnalytics !== 'undefined' && ShopifyAnalytics.track) {
      ShopifyAnalytics.track(eventName, data);
    }

    // Custom analytics hook
    if (typeof window.customAnalytics !== 'undefined') {
      window.customAnalytics.track(eventName, data);
    }
  }

  getStoredLocationInformation() {
    const thing = this.storage.read();
    if (!thing) {
      return BranchLocation.sample();
    }
    try {
      const parsed = JSON.parse(thing);
      return BranchLocation.fromJSON(parsed);
    } catch (e) {
      const fallback = BranchLocation.unknown();
      return fallback;
    }
  }

  shouldShowModal() {
    const stored = this.getStoredLocationInformation();
    const valid = stored.isValid ?? false;
    // If the stored location is invalid, then show the modal
    const should = !valid;
    return should;
  }
}

// Initialize when DOM is ready
function initializeModal() {
  const modalInstance = new ZipCodeModalManager('{{ modal_id }}');

  // Auto-show modal if configured and conditions are met
  if (modalInstance.shouldShowModal()) {
    setTimeout(() => {
      modalInstance.show();
    }, 2000);
  }

  return modalInstance;
}

// Initialize immediately if DOM is ready, otherwise wait
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeModal);
} else {
  initializeModal();
}
