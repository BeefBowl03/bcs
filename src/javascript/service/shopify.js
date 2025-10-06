import { gql, GraphQLClient } from 'graphql-request';
import { Events, pubsub } from '@/javascript/service/pubsub';
import { Storage } from '@/javascript/service/storage';

class ShopifyServiceConfiguration {
  accessToken = '9749ee2a87028098fc8c6a0b3ae94326';
  storefront = '7rn2gx-vx.myshopify.com';
  apiVersion = '2024-10';
}

export class ShopifyService {
  /** @type {ShopifyServiceConfiguration} */
  config = new ShopifyServiceConfiguration();

  /** @type {Storage} */
  storage;

  /** @type {string} */
  cartId;

  /** @type {GraphQLClient} */
  client;

  _createClient() {
    this.client = new GraphQLClient(
      `https://${this.config.storefront}/api/${this.config.apiVersion}/graphql.json`,
      {
        headers: {
          'X-Shopify-Storefront-Access-Token': this.config.accessToken,
          'Content-Type': 'application/json',
        },
      }
    );
  }

  /** @returns {boolean} */
  async listen() {
    pubsub.sub(Events.zipCodeResolved, async zipCodeData => {
      if (!!zipCodeData.hasOwnProperty('zip')) {
        const zipCode = zipCodeData.zip;
        await this.applyZipCode(zipCode);
      }
    });

    // Is there any cart information?
    const key = 'cartId';
    const cartObject = this.storage.object;
    const cartId = cartObject[key];
    if (!!cartId?.trim().length) {
      // Tell the world that we have a cart id
      this.cartId = cartId;
      pubsub.pub(Events.cartIdResolved, cartId);
    } else {
      const cartId = await this.createCart();
      cartObject[key] = cartId;
      this.storage.write(cartObject);
      // Tell the world that we have a cart id
      this.cartId = cartId;
      pubsub.pub(Events.cartIdResolved, cartId);
    }

    return true;
  }

  constructor() {
    this.storage = Storage.sessionForKey('shopify');
    this._createClient();

    this.listen();
  }

  async applyZipCode(zipCode) {
    const query = gql`
      mutation cartBuyerIdentityUpdate($cartId: ID!, $buyerIdentity: CartBuyerIdentityInput!) {
        cartBuyerIdentityUpdate(cartId: $cartId, buyerIdentity: $buyerIdentity) {
          cart {
            id
            cost {
              totalAmount {
                amount
                currencyCode
              }
            }
            buyerIdentity {
              countryCode
              deliveryAddressPreferences {
                ... on MailingAddress {
                  zip
                }
              }
            }
          }
          userErrors {
            field
            message
          }
        }
      }
    `;

    const variables = {
      cartId: this.cartId,
      buyerIdentity: {
        deliveryAddressPreferences: [
          {
            deliveryAddress: {
              country: 'US',
              zip: zipCode,
            },
          },
        ],
      },
    };

    try {
      const response = await this.client.request(query, variables);
      console.dir(response);
      return true;
    } catch (e) {
      console.error('Failed to apply zip code:', e);
      return false;
    }
  }

  /**
   * Creates a new cart in Shopify.
   * @param input
   * @returns {Promise<string>} - The ID of the created cart.
   * @throws {Error} - If there is an error creating the cart.
   */
  async createCart(input = {}) {
    const mutation = gql`
      mutation cartCreate($input: CartInput!) {
        cartCreate(input: $input) {
          cart {
            id
          }
          userErrors {
            field
            message
          }
        }
      }
    `;

    try {
      const data = await this.client.request(mutation, { input });

      if (data.cartCreate.userErrors.length > 0) {
        const error = new Error(data.cartCreate.userErrors.map(e => e.message).join(', '));
        throw error;
      }

      const id = data.cartCreate.cart.id;
      return id;
    } catch (error) {
      console.error('Failed to create cart:', error);
      throw error;
    }
    return null;
  }
}

const shopifyService = new ShopifyService();
export default shopifyService;
