import { BranchLocation } from '@model';
import database, { SimpleDb } from '@service/database';
import { Events, pubsub } from '@service';
import logger from '@service/logger';

export class BranchLocationStore {
  static endpoint =
    'https://building-controls-solutions-default-rtdb.firebaseio.com/locations.json';

  /**
   *
   * @type {SimpleDb}
   */
  db;

  /**
   *
   * @returns {Promise<BranchLocation[]>}
   */
  async fetchRecords() {
    return new Promise(async (resolve, reject) => {
      fetch(BranchLocationStore.endpoint)
        .then(response => response.json())
        .then(async data => {
          if (Array.isArray(data)) {
            const records = data.map(it => {
              const branchLocation = BranchLocation.fromJSON(it);
              return branchLocation;
            });
            resolve(records);
            return;
          }
          resolve([]);
        })
        .catch(error => {
          console.error(error);
          reject(error);
          return;
        });
    });
  }

  /**
   * Query the branch location store for a branch location by zip code.
   * @param {string} zipCode
   * @returns {Promise<BranchLocation>}
   */
  async queryBranchLocationByZipCode(zipCode) {
    return new Promise(async (resolve, reject) => {
      try {
        logger.log(`Searching for branch with zip code: ${zipCode}`);
        const records = await this.fetchRecords();
        const match = records.find(it => it.zip === zipCode);
        if (!!match) {
          resolve(match);
        } else {
          resolve(null);
        }
      } catch (error) {
        logger.error('Error accessing branch store:', error);
        reject(error);
      }
    });
  }

  /**
   * Ensure the database is initialized.
   * @returns {SimpleDb}
   */
  ensureDb() {
    if (!this.db) {
      const db = database.getSimpleDb('branches');
      this.db = db;
      return db;
    }
    return this.db;
  }

  async init() {
    pubsub.sub(Events.branchDatabaseReady, async event => {
      this.ensureDb();
      if (await this.db.isEmpty()) {
        logger.log('Branches store is empty. Fetching data...');
        await this.fetchRecords();
      }
    });

    pubsub.sub(Events.branchZipCodeCollected, async branchZipCode => {
      logger.log(`Received branch zip code request: ${branchZipCode}`);
      const response = await this.queryBranchLocationByZipCode(branchZipCode);
      if (response) {
        pubsub.pub(Events.branchLocationResolved, response);
      }
    });
  }

  constructor() {
    this.init().then(() => {});
  }

  async processResponse(json) {
    logger.log('Processing branch location response data...');
    if (Array.isArray(json)) {
      const records = json;

      const store = await this.db.writable();

      records.forEach((record, index) => {
        const object = BranchLocation.fromJSON(record);
        store.put(object);
      });

      return new Promise((resolve, reject) => {
        transaction.oncomplete = () => {
          logger.log('Transaction completed successfully');
          resolve();
        };
        transaction.onerror = event => {
          logger.error('Transaction error:', event.target.error);
          reject(transaction.error);
        };
      });
    }
  }
}

const branchLocations = new BranchLocationStore();
export default branchLocations;
