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

  fetchRecords() {
    fetch(BranchLocationStore.endpoint)
      .then(response => response.json())
      .then(async data => {
        await this.processResponse(data);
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
        // Ensure database is initialized
        if (!this.db.db) {
          await this.db.init();
        }

        logger.log(`Searching for branch with zip code: ${zipCode}`);

        // Create transaction directly to maintain control
        const transaction = this.db.db.transaction([this.db.storeName], 'readonly');
        const store = transaction.objectStore(this.db.storeName);

        // First check if store has any data
        const countRequest = store.count();

        countRequest.onsuccess = event => {
          const count = event.target.result;
          logger.log(`Branch store contains ${count} records`);

          if (count === 0) {
            logger.warn('Branch store is empty - no records to search');
            resolve(null);
            return;
          }

          // Now open cursor to search
          logger.log('Opening cursor to search records...');
          const cursorRequest = store.openCursor();

          cursorRequest.onsuccess = event => {
            logger.log('Cursor success callback fired');
            const cursor = event.target.result;

            if (cursor) {
              const record = cursor.value;
              logger.log('Examining record:', record);

              // Check if zip matches (handle different property name cases)
              if (record.zip === zipCode || record.Zip === zipCode || record.zipCode === zipCode) {
                logger.log(`Found matching branch for zip code ${zipCode}:`, record);
                const branchLocation = BranchLocation.fromJSON(record);

                resolve(branchLocation);
                return;
              }

              // Continue to next record
              cursor.continue();
            } else {
              logger.log(`No branch found for zip code: ${zipCode}`);
              resolve(null);
            }
          };

          cursorRequest.onerror = event => {
            logger.error('Cursor error:', event.target.error);
            reject(event.target.error);
          };
        };

        countRequest.onerror = event => {
          logger.error('Count request error:', event.target.error);
          reject(event.target.error);
        };

        transaction.onerror = event => {
          logger.error('Transaction error:', event.target.error);
          reject(event.target.error);
        };

        transaction.onabort = event => {
          logger.error('Transaction aborted');
          reject(new Error('Transaction aborted'));
        };
      } catch (error) {
        logger.error('Error accessing branch store:', error);
        reject(error);
      }
    });
  }

  async init() {
    pubsub.sub(Events.branchDatabaseReady, async event => {
      debugger;
      this.db = database.getSimpleDb('branches');
      if (await this.db.isEmpty()) {
        logger.log('Branches store is empty. Fetching data...');
        await this.fetchRecords();
      }
    });

    pubsub.sub(Events.branchZipCodeCollected, async branchZipCode => {
      debugger;
      logger.log(`Received branch zip code request: ${branchZipCode}`);
      const response = await this.queryBranchLocationByZipCode(branchZipCode);
      if (response) {
        pubsub.pub(Events.branchLocationResolved, response);
      }
      debugger;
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
