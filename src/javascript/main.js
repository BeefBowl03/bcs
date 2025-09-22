// src/main.js
import * as models from './model';
import * as services from './service';
import * as components from './component';

// Make them globally available
window.BCS = {
  ...models,
  ...services,
  ...components,
};

// Auto-initialize components
document.addEventListener('DOMContentLoaded', () => {
  // Initialize header components if they exist on the page
  if (document.querySelector('.zip-code-swivel')) {
    new components.HeaderZipCodeManager();
  }
  
  // Initialize modal components if they exist on the page
  const modalDialogs = document.querySelectorAll('[id$="-dialog"]');
  modalDialogs.forEach(dialog => {
    const modalId = dialog.id.replace('-dialog', '');
    if (modalId.includes('zip-code')) {
      new components.ZipCodeModalManager(modalId);
    }
  });
});
