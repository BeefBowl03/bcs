import { ZipCode } from '@model';
import database, { SimpleDb } from '@service/database';
import { Events, pubsub, Storage } from '@service';
import logger from '@service/logger';
import { ZipCodeQueryResponse } from '@model/http';

export class ZipcodeStore {
  static endpoint =
    'https://building-controls-solutions-default-rtdb.firebaseio.com/zip-codes.json';

  /**
   *
   * @type {SimpleDb}
   */
  db;

  /** @type {Storage} */
  session = sessionStorage;

  async fetchRecords() {
    fetch(ZipcodeStore.endpoint)
      .then(response => response.json())
      .then(async data => {
        await this.processResponse(data);
      });
  }

  async init() {
    this.session = Storage.sessionForKey('locationInformation');

    const topic = Events.zipcodeDatabaseReady;
    pubsub.sub(topic, async () => {
      this.db = database.namedStore('zipcodes');
      const isEmpty = await this.db.isEmpty();

      if (isEmpty) {
        logger.log('Database is empty. Fetching data...');
        await this.fetchRecords();
      }
    });

    // Receiving a ZIP code from somewhere
    pubsub.sub(Events.zipCodeCollected, async zipCode => {
      logger.log(`Querying zipcode endpoint for: "${zipCode}"...`);
      const zipCodeData = await this.getZipCode(zipCode);

      // Announce that a zip code object was collected
      pubsub.pub(Events.zipCodeResolved, zipCodeData);

      // Store the data for quick access later
      sessionStorage.setItem('locationInformation', JSON.stringify(zipCodeData));

      // If there is a branch zip code in this object then we need to query the branch location store for it
      if (zipCodeData.branchZipCode) {
        logger.log(`Branch zip code found: ${zipCodeData.branchZipCode}`);
        pubsub.pub(Events.branchZipCodeCollected, zipCodeData.branchZipCode);
      }
    });
  }

  constructor() {
    this.init().then(() => {});
  }

  buildFirebaseQuery = zipCode => {
    const baseUrl =
      'https://building-controls-solutions-default-rtdb.firebaseio.com/zip-codes.json';
    const url = new URL(baseUrl);
    // The query string parameters have to be "JSON-encoded", which seems just to mean that
    // the parameter names have to be wrapped by double quotes.
    url.searchParams.set('orderBy', '"zip"');
    url.searchParams.set('equalTo', `"${zipCode}"`);
    return url.toString();
  };

  /**
   *
   * @param zipCode
   * @returns {Promise<ZipCodeQueryResponse>}
   */
  async getZipCode(zipCode) {
    return new Promise((resolve, reject) => {
      const url = this.buildFirebaseQuery(zipCode);
      logger.log(`Fetching zipcode data for ${zipCode}...`);

      fetch(url)
        .then(response => {
          if (!response.ok) {
            reject(response.status);
            return;
          }
          return response.json();
        })
        .then(data => {
          // We have a ZIP code object now that looks like:
          // {
          //     "some_property_do_not_care": {
          //         "this": "part",
          //         "is": "what we want",
          //         "zip": "12345",
          //         "city": "Some City"
          //     }

          // Get the first property of the object
          const zipCodeObject = Object.values(data)[0];
          const zipCodeResponse = ZipCodeQueryResponse.fromJSON(zipCodeObject);
          resolve(zipCodeResponse);
          return zipCodeResponse;
        });
    });
  }

  async processResponse(json) {
    logger.log('Processing zip code response data...');
    logger.dir(json);

    if (Array.isArray(json)) {
      const records = json;
      logger.log(`Processing ${records.length} zipcode records...`);

      try {
        // Process records one by one to avoid transaction issues
        for (let i = 0; i < records.length; i++) {
          const record = records[i];
          const object = ZipCode.fromJSON(record);

          logger.log(`Saving zipcode record ${i + 1}/${records.length}:`, object.zip);
          await this.db.put(object);
        }

        logger.log('✅ All zipcode records saved successfully!');
      } catch (error) {
        logger.error('❌ Error saving zipcode records:', error);
      }
    } else {
      logger.warn('Expected array of records, got:', typeof json);
    }
  }
}

const zipcodes = new ZipcodeStore();
export default zipcodes;
