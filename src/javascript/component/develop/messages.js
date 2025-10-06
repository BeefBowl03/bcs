import { Events, pubsub } from '@service';

export class BcsMessages extends HTMLElement {
  /** @type {Array} */
  messages = [];

  /** @type {HTMLElement} */
  list;

  constructor() {
    super();
    this.list = this.querySelector('ul');
  }

  async init() {
    pubsub.sub(Events.message, message => {
      const li = document.createElement('li');
      li.textContent = message;
      this.list.appendChild(li);
    });

    setInterval(() => {
      const children = this.list.children;
      const maxChildren = 15;
      if (children.length > maxChildren) {
        for (let i = 0; i < children.length - maxChildren; i++) {
          children[i].remove();
        }
      }
    }, 3000);
  }

  static register() {
    if (!customElements.get('bcs-messages')) {
      customElements.define('bcs-messages', BcsMessages);
    }
  }
}

BcsMessages.register();
