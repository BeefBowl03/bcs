class Mapped {
  mapping = new Map();

  add(key, object) {
    this.mapping.set(key, object);
    return this;
  }

  get(key) {
    const object = this.mapping.get(key);
    return object;
  }

  keys() {
    return this.mapping.keys();
  }

  values() {
    return this.mapping.values();
  }

  remove(key) {
    this.mapping.delete(key);
  }
}

export class Models extends Mapped {}

export class Services extends Mapped {}

export class Registry {
  models = new Models();
  services = new Services();

  addModel(key, model) {
    this.models.add(key, model);
  }

  addService(key, service) {
    this.services.add(key, service);
  }

  getModel(key) {
    return this.models.get(key);
  }

  getService(key) {
    return this.services.get(key);
  }
}

const registry = new Registry();
export default registry;
