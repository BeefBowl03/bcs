import { BranchLocation } from '@model';
import { Events, pubsub } from '@service';
import logger from '@service/logger';
import timeZoneService from '@service/timezone';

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
        if (!!match) {
          // Update its operating hours if possible
          const matchTimeZone = timeZoneService.getTimeZoneForState(match.state);
          if (!!matchTimeZone) {
            const currentTimeInMatchedLocation =
              timeZoneService.getCurrentTimeInTimeZone(matchTimeZone);
            const operatingHours = timeZoneService.getOperatingHoursForTimeZone(matchTimeZone);
            if (2 === operatingHours.length) {
              const [openTime, closeTime] = operatingHours;
              const isClosed =
                currentTimeInMatchedLocation < openTime || currentTimeInMatchedLocation > closeTime;
              match.isClosed = isClosed;
              match.operatingHours.timeZone = matchTimeZone;
              match.operatingHours.open = openTime;
              match.operatingHours.close = closeTime;
            }
          }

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

  async init() {
    pubsub.sub(Events.branchZipCodeCollected, async branchZipCode => {
      const response = await this.queryBranchLocationByZipCode(branchZipCode);
      if (response) {
        pubsub.pub(Events.branchLocationResolved, response);
      }
    });
  }

  constructor() {
    this.init().then(() => {});
  }
}

const branchLocations = new BranchLocationStore();
export default branchLocations;
