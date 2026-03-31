/**
 * Algolia InstantSearch Custom Hooks - BCS Enterprise
 *
 * Customizes the Algolia InstantSearch UI:
 * - CSS-only sidebar facets + 4-column product grid (no custom main template)
 * - Product cards with brand, SKU, stock status, qty selector, add-to-cart
 *
 * Confirmed hit fields: title, vendor, sku, handle, price, compare_at_price,
 *   image, product_image, can_order, inventory_available, inventory_policy,
 *   tags, named_tags, meta, collections, objectID
 */

// ---------------------------------------------------------------
// Restriction Class access control
// Checks the product metafield custom.restricted-class-id against
// the logged-in customer's tags. If the customer has a tag matching
// the restriction class ID, they have access; otherwise the product
// is shown as restricted.
// ---------------------------------------------------------------
var BCS_REQUEST_ACCESS_URL = "/pages/contact";

function bcsIsRestricted(hit) {
  var classId = hit.meta && hit.meta.custom && hit.meta.custom["restricted-class-id"];
  if (!classId) {
    console.debug("[BCS-Restrict]", hit.handle || hit.objectID, "— no restricted-class-id → unrestricted");
    return false;
  }
  var customer = window.bcsCustomer;
  if (!customer || !Array.isArray(customer.tags)) {
    console.debug("[BCS-Restrict]", hit.handle || hit.objectID, "— classId:", classId, "but no customer/tags → restricted");
    return true;
  }
  var needle = String(classId).trim().toLowerCase();
  for (var i = 0; i < customer.tags.length; i++) {
    if (String(customer.tags[i]).trim().toLowerCase() === needle) {
      console.debug("[BCS-Restrict]", hit.handle || hit.objectID, "— classId:", classId, "matched tag:", customer.tags[i], "→ unrestricted");
      return false;
    }
  }
  console.debug("[BCS-Restrict]", hit.handle || hit.objectID, "— classId:", classId, "no match in tags:", customer.tags, "→ restricted");
  return true;
}

document.addEventListener("algolia.hooks.initialize", function () {

  // ---------------------------------------------------------------
  // 1. Product Hit Template
  // ---------------------------------------------------------------
  algoliaShopify.hooks.registerHook(
    "beforeInstantSearchProductTemplate",
    function (_defaultTemplate, hit, html) {
      console.debug("[BCS-Card:IS]", hit.handle, {
        price: hit.price, compare_at_price: hit.compare_at_price,
        inventory_quantity: hit.inventory_quantity, inventory_available: hit.inventory_available,
        restricted_class_id: hit.meta && hit.meta.custom && hit.meta.custom["restricted-class-id"],
        objectID: hit.objectID, __queryID: hit.__queryID
      });

      // Image
      var image = hit.image || hit.product_image || "";
      if (image && image.indexOf("//") === 0) image = "https:" + image;

      // Price formatting
      var isLoggedIn = !!window.bcsCustomer;
      var price = parseFloat(hit.price) || 0;
      var comparePrice = parseFloat(hit.compare_at_price) || 0;
      var priceStr = isLoggedIn ? "---" : "$" + price.toFixed(2);
      var hasDiscount = !isLoggedIn && comparePrice > 0 && comparePrice > price;

      // Product URL
      var url = hit.handle ? "/products/" + hit.handle : "#";
      var shortDesc = (hit.meta && hit.meta.custom && hit.meta.custom["short-desc"]) || buildDisplayTitle(hit);
      var supplierPart = (hit.meta && hit.meta.custom && hit.meta.custom["supplier-part-number"]) || hit.sku || "";

      // Stock status
      var inStock = Boolean(hit.can_order || hit.inventory_available);

      // Product label badge (e.g. "Top Seller") from named_tags.label
      var _rawLabel = hit.named_tags && hit.named_tags.label;
      var labelBadge = Array.isArray(_rawLabel) ? (_rawLabel[0] || "") : (_rawLabel || "");

      // Read branch city from sessionStorage for pickup label
      var branchCity = "";
      try {
        var stored = sessionStorage.getItem("branchLocationInformation");
        if (stored) {
          var parsed = JSON.parse(stored);
          if (parsed) branchCity = parsed.city || parsed.name || "";
        }
      } catch (e) { /* ignore */ }
      var pickupLabel = branchCity ? "Pickup in " + branchCity : "Pickup";

      // Use plain string vars for +/- to avoid tagged template literal issues
      var minusSign = "-";
      var plusSign = "+";

      var isRestricted = bcsIsRestricted(hit);
      var displayBadge = isRestricted ? "Restricted Product" : labelBadge;
      var badgeClass = isRestricted ? "bcs-card__label-badge bcs-card__label-badge--restricted" : "bcs-card__label-badge";

      return html`
        <div class="${isRestricted ? "bcs-card bcs-card--restricted" : "bcs-card"}" data-bcs-object-id="${hit.objectID || ""}" data-bcs-query-id="${hit.__queryID || ""}" data-bcs-position="${hit.__position || ""}">
          ${displayBadge ? html`<span class="${badgeClass}">${displayBadge}</span>` : ""}
          <a href="${url}" class="bcs-card__img-wrap">
            ${image
              ? html`<img src="${image}" alt="${shortDesc || ""}" loading="lazy" />`
              : html`<div class="bcs-card__no-img" aria-hidden="true"></div>`
            }
          </a>

          <div class="bcs-card__info">
            <h3 class="bcs-card__title bcs-product">
              <a href="${url}">${shortDesc || "Untitled"}</a>
            </h3>
            <div class="bcs-card__meta-group">
              ${hit.vendor ? html`<p class="bcs-card__meta bcs-card__meta--brand">Brand: ${hit.vendor}</p>` : ""}
              ${supplierPart ? html`<p class="bcs-card__meta bcs-card__meta--sku"><strong>SKU:</strong> ${supplierPart}</p>` : ""}
            </div>
          </div>

          <div class="bcs-card__bottom">
            <div class="bcs-card__stock-section" data-bcs-stock data-bcs-sku="${hit.sku || ""}" data-bcs-handle="${hit.handle || ""}" data-bcs-available="${inStock ? "true" : "false"}" data-bcs-shopify-qty="${hit.inventory_quantity != null ? hit.inventory_quantity : ""}" data-bcs-variant-id="${hit.variants && hit.variants[0] && hit.variants[0].id ? hit.variants[0].id : hit.objectID}">
              <div class="bcs-card__stock bcs-card__stock--green" data-bcs-pickup-row style="display:none">
                <span class="bcs-card__dot" data-bcs-pickup-dot></span>
                <span class="bcs-card__stock-label" data-bcs-pickup-label>${pickupLabel}</span>
                <strong class="bcs-card__stock-qty" data-bcs-pickup-qty></strong>
              </div>
              <div class="bcs-card__stock bcs-card__stock--green" data-bcs-ship-row>
                <span class="bcs-card__dot" data-bcs-ship-dot></span>
                <span class="bcs-card__stock-label">Ready to ship:</span>
                <strong class="bcs-card__stock-qty" data-bcs-ship-qty></strong>
              </div>
            </div>

            <div class="bcs-card__footer">
              ${isRestricted
                ? html`<div class="bcs-card__restricted-notice">
                    <span class="bcs-card__restricted-notice-icon">⊘</span>
                    <span>Account approval required to view pricing and purchase this product</span>
                  </div>`
                : html`
                  <div class="bcs-qty" data-id="${hit.objectID}">
                    <button type="button" data-bcs-qty-delta="-1" aria-label="Decrease quantity">${minusSign}</button>
                    <span class="bcs-qty__value" aria-hidden="true">1</span>
                    <input type="hidden" value="1" class="bcs-qty__input" />
                    <button type="button" data-bcs-qty-delta="1" aria-label="Increase quantity">${plusSign}</button>
                  </div>
                  <div class="${"bcs-card__price" + (isLoggedIn ? " bcs-price-loading" : "")}" data-bcs-unit-price="${price}" data-bcs-compare-price="${comparePrice}">
                    ${hasDiscount
                      ? html`<span class="bcs-card__compare-price" data-bcs-compare-display>$${comparePrice.toFixed(2)}</span> `
                      : ""
                    }
                    <span class="bcs-card__price-value" data-bcs-price-display>${priceStr}</span>
                  </div>
                `
              }
            </div>

            ${isRestricted
              ? html`<a href="${BCS_REQUEST_ACCESS_URL}" class="bcs-atc bcs-atc--request">Request Access</a>`
              : html`<button type="button" class="bcs-atc" data-variant-id="${hit.objectID}" data-bcs-add-to-cart>Add to cart</button>`
            }
          </div>
        </div>
      `;
    }
  );

  // ---------------------------------------------------------------
  // 2. Facet widget options
  // ---------------------------------------------------------------
  algoliaShopify.hooks.registerHook(
    "beforeInstantSearchFacetParamsOptions",
    function (params, facet) {
      if (facet.name === "inventory_available") {
        params.showMore = false;
        params.transformItems = function (items) {
          return items
            .filter(function (item) { return item.value !== "false"; })
            .map(function (item) {
              return item.value === "true"
                ? Object.assign({}, item, { label: "In Stock" })
                : item;
            });
        };
      }

      if (facet.name === "vendor") {
        params.searchable = true;
        params.searchablePlaceholder = "Search brands...";
        params.limit = 10;
        params.showMore = true;
        params.showMoreLimit = 50;
      }
      if (facet.name === "product_type" || facet.name === "named_tags.category") {
        params.limit = 10;
        params.showMore = true;
        params.showMoreLimit = 30;
      }
      // Enable show more on all facets so multi-select is usable (except ones we explicitly disabled)
      if (!params.showMore && params.showMore !== false) {
        params.limit = 10;
        params.showMore = true;
        params.showMoreLimit = 50;
      }
      return params;
    }
  );

  // ---------------------------------------------------------------
  // Autocomplete / Autosuggest product template
  // ---------------------------------------------------------------
  algoliaShopify.hooks.registerHook(
    "beforeAutocompleteProductTemplate",
    function (_defaultTemplate, params) {
      var hit = params.item;
      var html = params.html;

      console.debug("[BCS-Card:AC]", hit.handle, {
        price: hit.price, compare_at_price: hit.compare_at_price,
        inventory_quantity: hit.inventory_quantity, inventory_available: hit.inventory_available,
        restricted_class_id: hit.meta && hit.meta.custom && hit.meta.custom["restricted-class-id"],
        objectID: hit.objectID, __queryID: hit.__queryID
      });

      var image = hit.image || hit.product_image || "";
      if (image && image.indexOf("//") === 0) image = "https:" + image;

      var isLoggedIn = !!window.bcsCustomer;
      var price = parseFloat(hit.price) || 0;
      var comparePrice = parseFloat(hit.compare_at_price) || 0;
      var priceStr = isLoggedIn ? "---" : "$" + price.toFixed(2);
      var hasDiscount = !isLoggedIn && comparePrice > 0 && comparePrice > price;

      var url = hit.handle ? "/products/" + hit.handle : "#";
      var shortDesc = (hit.meta && hit.meta.custom && hit.meta.custom["short-desc"]) || buildDisplayTitle(hit);
      var supplierPart = (hit.meta && hit.meta.custom && hit.meta.custom["supplier-part-number"]) || hit.sku || "";
      var minusSign = "-";
      var plusSign = "+";

      // Stock status
      var inStock = Boolean(hit.can_order || hit.inventory_available);

      // Product label badge (e.g. "Top Seller") from named_tags.label
      var _rawLabel = hit.named_tags && hit.named_tags.label;
      var labelBadge = Array.isArray(_rawLabel) ? (_rawLabel[0] || "") : (_rawLabel || "");

      // Read branch city from sessionStorage for pickup label
      var branchCity = "";
      try {
        var stored = sessionStorage.getItem("branchLocationInformation");
        if (stored) {
          var parsed = JSON.parse(stored);
          if (parsed) branchCity = parsed.city || parsed.name || "";
        }
      } catch (e) { /* ignore */ }
      var pickupLabel = branchCity ? "Pickup in " + branchCity : "Pickup";

      var isRestricted = bcsIsRestricted(hit);
      var displayBadge = isRestricted ? "Restricted Product" : labelBadge;
      var badgeClass = isRestricted ? "bcs-card__label-badge bcs-card__label-badge--restricted" : "bcs-card__label-badge";

      return html`
        <div class="${isRestricted ? "bcs-card bcs-card--restricted" : "bcs-card"}" data-bcs-object-id="${hit.objectID || ""}" data-bcs-query-id="${hit.__queryID || ""}" data-bcs-position="${hit.__position || ""}">
          ${displayBadge ? html`<span class="${badgeClass}">${displayBadge}</span>` : ""}
          <a href="${url}" class="bcs-card__img-wrap">
            ${image
              ? html`<img src="${image}" alt="${shortDesc || ""}" loading="lazy" />`
              : html`<div class="bcs-card__no-img" aria-hidden="true"></div>`
            }
          </a>

          <div class="bcs-card__info">
            <h3 class="bcs-card__title">
              <a href="${url}">${shortDesc || "Untitled"}</a>
            </h3>
            ${hit.vendor ? html`<p class="bcs-card__meta bcs-card__meta--brand">Brand: ${hit.vendor}</p>` : ""}
            ${supplierPart ? html`<p class="bcs-card__meta bcs-card__meta--sku"><strong>SKU:</strong> ${supplierPart}</p>` : ""}
          </div>

          <div class="bcs-card__bottom">
            <div class="bcs-card__stock-section" data-bcs-stock data-bcs-sku="${hit.sku || ""}" data-bcs-handle="${hit.handle || ""}" data-bcs-available="${inStock ? "true" : "false"}" data-bcs-shopify-qty="${hit.inventory_quantity != null ? hit.inventory_quantity : ""}" data-bcs-variant-id="${hit.variants && hit.variants[0] && hit.variants[0].id ? hit.variants[0].id : hit.objectID}">
              <div class="bcs-card__stock bcs-card__stock--green" data-bcs-pickup-row style="display:none">
                <span class="bcs-card__dot" data-bcs-pickup-dot></span>
                <span class="bcs-card__stock-label" data-bcs-pickup-label>${pickupLabel}</span>
                <strong class="bcs-card__stock-qty" data-bcs-pickup-qty></strong>
              </div>
              <div class="bcs-card__stock bcs-card__stock--green" data-bcs-ship-row>
                <span class="bcs-card__dot" data-bcs-ship-dot></span>
                <span class="bcs-card__stock-label">Ready to ship:</span>
                <strong class="bcs-card__stock-qty" data-bcs-ship-qty></strong>
              </div>
            </div>

            <div class="bcs-card__footer">
              ${isRestricted
                ? html`<div class="bcs-card__restricted-notice">
                    <span class="bcs-card__restricted-notice-icon">⊘</span>
                    <span>Account approval required to view pricing and purchase this product</span>
                  </div>`
                : html`
                  <div class="bcs-qty" data-id="${hit.objectID}">
                    <button type="button" data-bcs-qty-delta="-1" aria-label="Decrease quantity">${minusSign}</button>
                    <span class="bcs-qty__value" aria-hidden="true">1</span>
                    <input type="hidden" value="1" class="bcs-qty__input" />
                    <button type="button" data-bcs-qty-delta="1" aria-label="Increase quantity">${plusSign}</button>
                  </div>
                  <div class="${"bcs-card__price" + (isLoggedIn ? " bcs-price-loading" : "")}" data-bcs-unit-price="${price}" data-bcs-compare-price="${comparePrice}">
                    ${hasDiscount
                      ? html`<span class="bcs-card__compare-price" data-bcs-compare-display>$${comparePrice.toFixed(2)}</span> `
                      : ""
                    }
                    <span class="bcs-card__price-value" data-bcs-price-display>${priceStr}</span><span class="bcs-card__price-each"> each</span>
                  </div>
                `
              }
            </div>

            ${isRestricted
              ? html`<a href="${BCS_REQUEST_ACCESS_URL}" class="bcs-atc bcs-atc--request">Request Access</a>`
              : html`<div class="bcs-atc" role="button" tabindex="0" data-variant-id="${hit.objectID}" data-bcs-add-to-cart>Add to cart</div>`
            }
          </div>
        </div>
      `;
    }
  );

  // ---------------------------------------------------------------
  // 4. Hits per page
  // ---------------------------------------------------------------
  algoliaShopify.hooks.registerHook(
    "beforeInstantSearchOptions",
    function (options) {
      options.hitsPerPage = 24;

      // Prevent flash of empty content on page refresh when URL has ?q=
      // The Algolia routing reads the URL on the 2nd render cycle; we hide
      // results until Algolia populates them, then reveal via class removal.
      if (document.body.classList.contains('bcs-search-pending')) {
        var origRender = options.searchFunction;
        var revealed = false;
        options.searchFunction = function (helper) {
          if (!revealed) {
            var hasQuery = helper.state.query || /[?&]q=/.test(location.search);
            if (hasQuery) {
              revealed = true;
              setTimeout(function () {
                document.body.classList.remove('bcs-search-pending');
              }, 0);
            }
          }
          if (origRender) return origRender(helper);
          helper.search();
        };
      }

      return options;
    }
  );

  // 5. Stats template — strip "in X.XXXs" at the template level
  //    so Preact manages the DOM and updates properly on filter changes
  // ---------------------------------------------------------------
  algoliaShopify.hooks.registerHook(
    "beforeInstantSearchStatsTemplate",
    function (_defaultTemplate, data) {
      var first = (data.page * data.hitsPerPage) + 1;
      var last = Math.min(first + data.hitsPerPage - 1, data.nbHits);
      return first + " - " + last + " out of " + data.nbHits.toLocaleString() + " results found";
    }
  );

  // 6. Direct-to-PDP redirect on exact match (title, SKU, supplier-part-number)
  // ---------------------------------------------------------------
  algoliaShopify.hooks.registerHook(
    "beforeInstantSearchTransformItems",
    function (items) {
      if (_bcsRedirected || !items || items.length === 0) return items;
      var params = new URLSearchParams(location.search);
      var q = (params.get("q") || "").trim().toLowerCase();
      if (!q || q.length < 3) return items;

      var hit = items[0];
      var title = (hit.title || "").toLowerCase();
      var sku = (hit.sku || "").toLowerCase();
      var supplierPart = ((hit.meta && hit.meta.custom && hit.meta.custom["supplier-part-number"]) || "").toLowerCase();
      var handle = (hit.handle || "").toLowerCase();
      var stripped = q.replace(/[\s\-_]+/g, "");

      var isExact = (
        (title && (title === q || title === stripped)) ||
        (supplierPart && (supplierPart === q || supplierPart === stripped)) ||
        (sku && (sku === q || sku === stripped)) ||
        (handle && (handle === q || handle === stripped)) ||
        (items.length === 1 && title.indexOf(q) !== -1)
      );

      if (isExact && hit.handle) {
        _bcsRedirected = true;
        console.log("[BCS] Exact match redirect:", q, "→", hit.handle);
        window.location.replace("/products/" + hit.handle);
      }
      return items;
    }
  );

  // 7. Autocomplete: hits per page + Query Suggestions via built-in factory
  // ---------------------------------------------------------------
  algoliaShopify.hooks.registerHook(
    "beforeAutocompleteOptions",
    function (options) {
      if (options.hitsPerPage !== undefined) options.hitsPerPage = 6;
      if (options.nbProducts !== undefined) options.nbProducts = 6;

      if (!options.plugins) options.plugins = [];

      var searchClient = window.algoliaShopify.searchClient;
      var externals = window.algoliaShopify.externals || {};
      var createQuerySuggestionsPlugin = externals.createQuerySuggestionsPlugin;

      if (searchClient && createQuerySuggestionsPlugin) {
        var qsPlugin = createQuerySuggestionsPlugin({
          searchClient: searchClient,
          indexName: "bcs_staging_products_query_suggestions",
          getSearchParams: function () {
            return { hitsPerPage: 8 };
          },
          transformSource: function (params) {
            var source = params.source;
            return Object.assign({}, source, {
              sourceId: "querySuggestions",
              onSelect: function (p) {
                var q = p.item.query || "";
                if (q) window.location.href = "/search?q=" + encodeURIComponent(q);
              },
              templates: Object.assign({}, source.templates, {
                header: function (p) {
                  return p.html`<div class="aa-SourceHeader bcs-suggestions__header-wrap">
                    <span class="aa-SourceHeaderTitle">Popular Suggestions</span>
                    <span class="aa-SourceHeaderLine"></span>
                  </div>`;
                },
                item: function (p) {
                  var raw = p.item.query || "";
                  var text = raw.charAt(0).toUpperCase() + raw.slice(1);
                  var query = (p.state && p.state.query) || "";
                  var before = text, match = "", after = "";
                  if (query) {
                    var idx = text.toLowerCase().indexOf(query.toLowerCase());
                    if (idx !== -1) {
                      before = text.slice(0, idx);
                      match = text.slice(idx, idx + query.length);
                      after = text.slice(idx + query.length);
                    }
                  }
                  return p.html`<div class="bcs-suggestions__item">
                    <svg class="bcs-suggestions__icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <circle cx="11" cy="11" r="8"></circle>
                      <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                    </svg>
                    <span class="bcs-suggestions__text">${before}${match && p.html`<strong>${match}</strong>`}${after}</span>
                  </div>`;
                },
                noResults: function () { return ""; }
              })
            });
          }
        });
        options.plugins.push(qsPlugin);
        console.log("[BCS] Query Suggestions plugin added via createQuerySuggestionsPlugin");
      } else {
        console.warn("[BCS] createQuerySuggestionsPlugin not available:", Object.keys(externals));
      }

      return options;
    }
  );

  // ---------------------------------------------------------------
  // 7. Autocomplete panel layout — suggestions in left, products in right
  // ---------------------------------------------------------------
  algoliaShopify.hooks.registerHook(
    "beforeAutocompleteMainTemplate",
    function (_defaultTemplate, templateOptions, elements) {
      var html = templateOptions.html;
      console.log("[BCS] beforeAutocompleteMainTemplate elements:", Object.keys(elements || {}));

      return html`
        <div class="aa-PanelLayout aa-Panel--scrollable">
          <div class="aa-PanelSections">
            <div class="aa-PanelSection--left">
              ${elements.querySuggestions}
              ${elements.collections}
            </div>
            <div class="aa-PanelSection--right">
              ${elements.products}
            </div>
          </div>
        </div>
      `;
    }
  );
});

// =================================================================
// Keep autocomplete panel anchored to search bar on scroll
// =================================================================
(function () {
  var PANEL_WIDTH = 1020;

  function repositionPanel() {
    var panel = document.querySelector(".aa-Panel");
    var input = document.querySelector(".aa-Input");
    if (!panel || !input) return;

    // In Algolia detached mode (mobile), the panel lives inside
    // .aa-DetachedContainer which is a fixed full-screen overlay.
    // Let it flow naturally — skip repositioning entirely.
    if (panel.closest(".aa-DetachedContainer")) return;

    // The panel uses position:fixed so top/left are viewport-relative,
    // matching getBoundingClientRect() values exactly.
    var rect = input.getBoundingClientRect();
    var inputCenterX = rect.left + rect.width / 2;

    // Clamp so the panel doesn't overflow the viewport edges.
    var halfPanel = PANEL_WIDTH / 2;
    var viewportWidth = window.innerWidth;
    var left = inputCenterX - halfPanel;
    if (left < 8) left = 8;
    if (left + PANEL_WIDTH > viewportWidth - 8) left = viewportWidth - PANEL_WIDTH - 8;

    panel.style.top = rect.bottom + "px";
    panel.style.left = left + "px";
  }

  window.addEventListener("scroll", repositionPanel, { passive: true });
  window.addEventListener("resize", repositionPanel, { passive: true });

  // Also reposition whenever the panel first appears in the DOM.
  new MutationObserver(function (mutations) {
    mutations.forEach(function (m) {
      m.addedNodes.forEach(function (node) {
        if (node.nodeType === 1 && (node.classList.contains("aa-Panel") || node.querySelector(".aa-Panel"))) {
          repositionPanel();
        }
      });
    });
  }).observe(document.body, { childList: true, subtree: false });
})();

// =================================================================
// Prevent autocomplete panel from closing when interacting with qty/atc inside it
// =================================================================
(function () {
  function patchPanelButtons() {
    var panel = document.querySelector(".aa-Panel");
    if (!panel) return;

    panel.querySelectorAll("[data-bcs-qty-delta]").forEach(function (btn) {
      if (btn._bcsPatched) return;
      btn._bcsPatched = true;
      btn.addEventListener("mousedown", function (e) { e.preventDefault(); e.stopPropagation(); });
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        var delta = parseInt(btn.getAttribute("data-bcs-qty-delta"), 10) || 0;
        var qtyWrap = btn.closest(".bcs-qty");
        if (!qtyWrap) return;
        var input = qtyWrap.querySelector(".bcs-qty__input");
        var display = qtyWrap.querySelector(".bcs-qty__value");
        var val = Math.max(1, (parseInt(input.value, 10) || 1) + delta);
        input.value = val;
        if (display) display.textContent = String(val);
        var card = btn.closest(".bcs-card");
        if (card) {
          var priceWrap = card.querySelector("[data-bcs-unit-price]");
          if (priceWrap) {
            var unitPrice = parseFloat(priceWrap.getAttribute("data-bcs-unit-price")) || 0;
            var comparePrice = parseFloat(priceWrap.getAttribute("data-bcs-compare-price")) || 0;
            var priceDisplay = priceWrap.querySelector("[data-bcs-price-display]");
            var compareDisplay = priceWrap.querySelector("[data-bcs-compare-display]");
            if (priceDisplay) priceDisplay.textContent = "$" + (unitPrice * val).toFixed(2);
            if (compareDisplay && comparePrice > 0) compareDisplay.textContent = "$" + (comparePrice * val).toFixed(2);
          }
        }
      });
    });

    panel.querySelectorAll(".bcs-atc").forEach(function (btn) {
      if (btn._bcsPatched) return;
      btn._bcsPatched = true;
      btn.addEventListener("mousedown", function (e) { e.preventDefault(); e.stopPropagation(); });
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        bcsAddToCart(btn);
      });
    });
  }

  new MutationObserver(function () {
    if (document.querySelector(".aa-Panel")) patchPanelButtons();
  }).observe(document.body, { childList: true, subtree: true });
})();

// =================================================================
// Delegated event handlers (inline onclick is stripped by Algolia's html``)
// =================================================================
document.addEventListener("click", function (e) {
  // Qty +/- buttons
  var qtyBtn = e.target.closest("[data-bcs-qty-delta]");
  if (qtyBtn) {
    var delta = parseInt(qtyBtn.getAttribute("data-bcs-qty-delta"), 10) || 0;
    var qtyWrap = qtyBtn.closest(".bcs-qty");
    if (qtyWrap) {
      var input = qtyWrap.querySelector(".bcs-qty__input");
      var display = qtyWrap.querySelector(".bcs-qty__value");
      var val = Math.max(1, (parseInt(input.value, 10) || 1) + delta);
      input.value = val;
      if (display) display.textContent = String(val);

      // Update price display
      var card = qtyBtn.closest(".bcs-card");
      if (card) {
        var priceWrap = card.querySelector("[data-bcs-unit-price]");
        if (priceWrap) {
          var unitPrice = parseFloat(priceWrap.getAttribute("data-bcs-unit-price")) || 0;
          var comparePrice = parseFloat(priceWrap.getAttribute("data-bcs-compare-price")) || 0;
          var priceDisplay = priceWrap.querySelector("[data-bcs-price-display]");
          var compareDisplay = priceWrap.querySelector("[data-bcs-compare-display]");
          if (priceDisplay) priceDisplay.textContent = "$" + (unitPrice * val).toFixed(2);
          if (compareDisplay && comparePrice > 0) compareDisplay.textContent = "$" + (comparePrice * val).toFixed(2);
        }
      }
    }
    return;
  }

  // Add to cart button
  var atcBtn = e.target.closest("[data-bcs-add-to-cart]");
  if (atcBtn) {
    bcsAddToCart(atcBtn);
    return;
  }

  // Product card click — track for Algolia web pixel conversion attribution
  var cardLink = e.target.closest(".bcs-card a[href*='/products/']");
  if (cardLink) {
    var card = cardLink.closest(".bcs-card");
    if (card && window.algoliaShopify && algoliaShopify.helpers && algoliaShopify.helpers.handleItemClick) {
      var objectID = card.getAttribute("data-bcs-object-id");
      var queryID = card.getAttribute("data-bcs-query-id");
      var position = parseInt(card.getAttribute("data-bcs-position"), 10) || 0;
      if (objectID) {
        algoliaShopify.helpers.handleItemClick({
          objectID: objectID,
          __queryID: queryID || undefined,
          __position: position || undefined
        });
      }
    }
  }
});

function bcsAddToCart(btn) {
  var id = btn.getAttribute("data-variant-id");
  var card = btn.closest(".bcs-card");
  var qty = card ? parseInt(card.querySelector(".bcs-qty__input").value, 10) || 1 : 1;
  if (!id) return;

  btn.disabled = true;
  btn.textContent = "Adding...";

  fetch("/cart/add.js", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id: parseInt(id, 10), quantity: qty })
  })
    .then(function (r) {
      if (!r.ok) throw new Error("Failed");
      return r.json();
    })
    .then(function () {
      btn.textContent = "Added!";
      btn.style.backgroundColor = "#168935";
      setTimeout(function () { btn.textContent = "Add to cart"; btn.style.backgroundColor = ""; btn.disabled = false; }, 1500);
      document.dispatchEvent(new CustomEvent("cart:refresh"));
      document.dispatchEvent(new CustomEvent("dispatch:cart-drawer:refresh"));
      fetch("/cart.js").then(function (r) { return r.json(); }).then(function (cart) {
        document.querySelectorAll("[data-cart-count], .js-cart-count, .cart-count").forEach(function (el) {
          el.textContent = cart.item_count;
        });
      });
    })
    .catch(function () {
      btn.textContent = "Error";
      setTimeout(function () { btn.textContent = "Add to cart"; btn.disabled = false; }, 2000);
    });
}

function formatInventoryQty(value) {
  value = unwrapQtyValue(value);
  if (value === null || value === undefined || value === "") return "";
  var asNumber = Number(String(value).replace(/,/g, ""));
  if (!Number.isNaN(asNumber)) {
    return asNumber.toLocaleString();
  }
  return String(value);
}

function buildDisplayTitle(hit) {
  var raw = String(hit && hit.title ? hit.title : "").trim();
  if (!raw) return "Untitled";

  var vendor = String(hit && hit.vendor ? hit.vendor : "").trim().toLowerCase();
  var sku = normalizeAlphaNumeric(hit && hit.sku ? hit.sku : "");
  var parts = raw.split("|").map(function (part) {
    return String(part).trim();
  }).filter(Boolean);

  if (parts.length > 1) {
    if (vendor) {
      parts = parts.filter(function (part) {
        return part.toLowerCase() !== vendor;
      });
    }

    if (parts.length > 1) {
      var firstPartNorm = normalizeAlphaNumeric(parts[0]);
      if (firstPartNorm && sku && sku.indexOf(firstPartNorm) !== -1) {
        parts.shift();
      } else if (/^[A-Z0-9\-\/]{2,}$/.test(parts[0]) && parts.length > 1) {
        parts.shift();
      }
    }

    raw = parts.join(" ");
  } else {
    raw = raw.replace(/\s*\|\s*/g, " ");
  }

  raw = raw.replace(/\s{2,}/g, " ").trim();
  return raw || "Untitled";
}

function normalizeAlphaNumeric(value) {
  return String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

function unwrapQtyValue(value) {
  if (!value || typeof value !== "object") return value;

  var preferredKeys = ["quantity", "qty", "available", "count", "value"];
  for (var i = 0; i < preferredKeys.length; i++) {
    var preferred = value[preferredKeys[i]];
    if (isNonEmptyValue(preferred)) return preferred;
  }

  for (var k in value) {
    if (!Object.prototype.hasOwnProperty.call(value, k)) continue;
    if (isNonEmptyValue(value[k])) return value[k];
  }
  return "";
}

function isNonEmptyValue(value) {
  return value === 0 || (value !== null && value !== undefined && value !== "");
}

function pickFirstNonEmpty() {
  for (var i = 0; i < arguments.length; i++) {
    if (isNonEmptyValue(arguments[i])) return arguments[i];
  }
  return "";
}

function isNumericLike(value) {
  if (!isNonEmptyValue(value)) return false;
  if (typeof value === "boolean") return false;
  var asNumber = Number(String(value).replace(/,/g, ""));
  return !Number.isNaN(asNumber);
}

function extractQtyFromTaggedData(source, keyPattern) {
  if (!source) return "";

  if (Array.isArray(source)) {
    for (var i = 0; i < source.length; i++) {
      var fromArray = extractQtyFromTaggedData(source[i], keyPattern);
      if (isNonEmptyValue(fromArray)) return fromArray;
    }
    return "";
  }

  if (typeof source === "object") {
    for (var key in source) {
      if (!Object.prototype.hasOwnProperty.call(source, key)) continue;
      if (keyPattern.test(key)) {
        var direct = source[key];
        if (isNonEmptyValue(direct)) return direct;
      }
    }

    for (var nestedKey in source) {
      if (!Object.prototype.hasOwnProperty.call(source, nestedKey)) continue;
      var fromObject = extractQtyFromTaggedData(source[nestedKey], keyPattern);
      if (isNonEmptyValue(fromObject)) return fromObject;
    }
    return "";
  }

  if (typeof source === "string") {
    if (!keyPattern.test(source)) return "";
    var qtyMatch = source.match(/(\d[\d,]*)/);
    return qtyMatch ? qtyMatch[1] : "";
  }

  return "";
}

// =================================================================
// Direct-to-PDP redirect for high-confidence exact matches
// On the search results page, if the query exactly matches a product's
// title, supplier-part-number, or SKU, redirect straight to the PDP
// instead of showing search results. Only fires on initial page load
// via beforeInstantSearchTransformItems (documented Algolia hook).
// =================================================================
var _bcsRedirected = false;

// =================================================================
// Shopify Inventory for Algolia product cards
// Fetches per-location inventory via Shopify Storefront API and updates
// card stock display. No ERP or Firebase dependency — works for all
// cards that carry data-bcs-stock + data-bcs-sku + data-bcs-variant-id.
// =================================================================
(function () {
  console.log("[BCS-Inv] IIFE starting");
  console.info("[BCS-Inv] Inventory hook loaded");
  var STOREFRONT_TOKENS = {
    "www.building-controls.com":     "2df441e871f9fa35f908d4001ca03977",
    "building-controls.com":         "2df441e871f9fa35f908d4001ca03977",
    "7rn2gx-vx.myshopify.com":      "2df441e871f9fa35f908d4001ca03977",
    "staging.building-controls.com": "5f2b7a2c2914c2a9b66c91c33646b73a",
    "building-controls-staging.myshopify.com": "5f2b7a2c2914c2a9b66c91c33646b73a"
  };
  var STOREFRONT_TOKEN = STOREFRONT_TOKENS[location.hostname] || STOREFRONT_TOKENS["www.building-controls.com"];
  var STOREFRONT_ENDPOINT = location.origin + "/api/2024-10/graphql.json";
  console.info("[BCS-Inv] Shopify Storefront endpoint:", STOREFRONT_ENDPOINT);

  // Promise cache for Storefront fetches: key is "{handle}::{sku}".
  var _storefrontCache = {};

  function normalizeText(value) {
    return String(value || "").trim().toLowerCase().replace(/[^a-z0-9]/g, "");
  }

  function getBranchInfo() {
    try {
      var stored = sessionStorage.getItem("branchLocationInformation");
      if (!stored) return null;
      var parsed = JSON.parse(stored);
      if (!parsed) return null;
      if (!parsed.city && !parsed.name && !parsed.shopify) return null;
      var shopifyId = parsed.shopify || parsed.shopifyId || "";
      if (shopifyId) parsed.shopifyLocationId = String(shopifyId).trim();
      console.log("[BCS-Inv] getBranchInfo:", { city: parsed.city, name: parsed.name, shopifyLocationId: parsed.shopifyLocationId || "(none)" });
      return parsed;
    } catch (e) { /* ignore */ }
    return null;
  }

  // When no branch is stored, try to recover a matchable city from the zip
  // lookup data that zipcodes.js always writes to sessionStorage.locationInformation.
  // The branchName field there is Firebase's branch_name which mirrors Shopify
  // location names (e.g. "Hartford"). Returns null when nothing is usable.
  function getZipFallbackCity() {
    try {
      var raw = sessionStorage.getItem("locationInformation");
      if (!raw) return null;
      var data = JSON.parse(raw);
      if (!data) return null;
      // ZipCodeQueryResponse serialises branch_name as branchName
      var city = data.branchName || data.branch_name || "";
      return city.trim() || null;
    } catch (e) { /* ignore */ }
    return null;
  }

  // Fetch variant-level quantityAvailable + per-location storeAvailability
  // via Storefront API. Returns { totalQty, locations[] } or null on failure.
  function fetchShopifyLocationInventory(handle, sku) {
    var normalizedSku = normalizeText(sku || "");
    var cacheKey = String(handle) + "::" + normalizedSku;
    if (!_storefrontCache[cacheKey]) {
      var query = '{ product(handle: "' + handle + '") { variants(first: 100) { nodes { sku quantityAvailable storeAvailability(first: 50) { nodes { location { id name } quantityAvailable } } } } } }';
      _storefrontCache[cacheKey] = fetch(STOREFRONT_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Shopify-Storefront-Access-Token": STOREFRONT_TOKEN
        },
        body: JSON.stringify({ query: query })
      })
        .then(function (r) {
          if (!r.ok) throw new Error("HTTP " + r.status);
          return r.json();
        })
        .then(function (data) {
          if (data && Array.isArray(data.errors) && data.errors.length) {
            console.error("[BCS-Inv] Storefront GraphQL errors for", handle, data.errors);
            return null;
          }
          var variants = data && data.data && data.data.product && data.data.product.variants && data.data.product.variants.nodes;
          if (!Array.isArray(variants)) variants = [];
          var variant = null;
          if (normalizedSku) {
            for (var i = 0; i < variants.length; i++) {
              var v = variants[i];
              if (normalizeText(v && v.sku) === normalizedSku) {
                variant = v;
                break;
              }
            }
          }
          if (!variant) variant = variants[0] || null;
          var totalQty = (variant && variant.quantityAvailable != null) ? Number(variant.quantityAvailable) : null;
          if (totalQty != null && Number.isNaN(totalQty)) totalQty = null;
          var nodes = (variant && variant.storeAvailability && variant.storeAvailability.nodes) || [];
          var locations = nodes.map(function (n) {
            return {
              locationId: (n.location && n.location.id) || "",
              locationName: (n.location && n.location.name) || "",
              quantityAvailable: n.quantityAvailable || 0
            };
          });
          console.log("[BCS-Inv]", handle, "sku:", sku || "(none)", "variantSku:", variant && variant.sku ? variant.sku : "(none)",
            "totalQty:", totalQty, "locations:", locations.length,
            locations.map(function (n) { return n.locationName + ":" + n.quantityAvailable; }));
          return { totalQty: totalQty, locations: locations };
        })
        .catch(function (err) {
          console.error("[BCS-Inv] Storefront API error for handle", handle, err);
          delete _storefrontCache[cacheKey];
          return null;
        });
    }
    return _storefrontCache[cacheKey];
  }

  // BCS branch name → Shopify location name aliases (when they diverge)
  var BRANCH_NAME_ALIASES = {
    "Virginia Beach": "San Diego"
  };

  // Match branch to a Storefront API storeAvailability node.
  // Primary: match by branch name against location name.
  // Fallback: match by shopifyLocationId against location GID suffix.
  function getPickupQty(locations, branch) {
    if (!locations || locations.length === 0) return 0;
    var branchName = (branch && (branch.name || branch.city)) || "";
    if (!branchName) {
      console.warn("[BCS-Inv] No branch name — cannot match pickup location");
      return 0;
    }

    var namesToMatch = [branchName.toLowerCase()];
    if (BRANCH_NAME_ALIASES[branchName]) namesToMatch.push(BRANCH_NAME_ALIASES[branchName].toLowerCase());

    for (var i = 0; i < locations.length; i++) {
      var node = locations[i] || {};
      var locName = (node.locationName || "").toLowerCase();
      if (locName && namesToMatch.indexOf(locName) !== -1) {
        var qty = Number(node.quantityAvailable || 0);
        if (Number.isNaN(qty) || qty < 0) qty = 0;
        console.log("[BCS-Inv] Matched location by name:", node.locationName, "qty:", qty);
        return qty;
      }
    }

    // Fallback: ID match
    var shopifyId = (branch && branch.shopifyLocationId) || "";
    if (shopifyId) {
      for (var j = 0; j < locations.length; j++) {
        var n = locations[j] || {};
        var nodeLocId = n.locationId || "";
        if (nodeLocId && (nodeLocId === shopifyId || nodeLocId.endsWith("/" + shopifyId))) {
          var q = Number(n.quantityAvailable || 0);
          if (Number.isNaN(q) || q < 0) q = 0;
          console.log("[BCS-Inv] Matched location by ID:", n.locationName, "id:", nodeLocId, "qty:", q);
          return q;
        }
      }
    }

    console.log("[BCS-Inv] No location matched branch:", branchName, "in", locations.map(function (n) { return n.locationName; }));
    return 0;
  }

  function getShopifyQty(stockSection) {
    var raw = stockSection.getAttribute("data-bcs-shopify-qty");
    if (raw === null || raw === undefined || raw === "") return 0;
    var qty = Number(String(raw).replace(/,/g, ""));
    return Number.isNaN(qty) ? 0 : qty;
  }

  // Shows loading placeholders for both rows while Storefront API fetches.
  function showLoadingState(stockSection, branchCity) {
    var shipRow = stockSection.querySelector("[data-bcs-ship-row]");
    if (shipRow) {
      shipRow.style.display = "";
      shipRow.className = "bcs-card__stock bcs-card__stock--gray";
    }
    var shipLabel = shipRow ? shipRow.querySelector(".bcs-card__stock-label") : null;
    var shipQtyEl = stockSection.querySelector("[data-bcs-ship-qty]");
    if (shipLabel) shipLabel.textContent = "Ready to ship:";
    if (shipQtyEl) shipQtyEl.textContent = "...";

    if (branchCity) {
      var pickupRow = stockSection.querySelector("[data-bcs-pickup-row]");
      if (pickupRow) {
        pickupRow.style.display = "";
        pickupRow.className = "bcs-card__stock bcs-card__stock--gray";
      }
      var pickupLabelEl = stockSection.querySelector("[data-bcs-pickup-label]");
      var pickupQtyEl = stockSection.querySelector("[data-bcs-pickup-qty]");
      if (pickupLabelEl) pickupLabelEl.textContent = "Pickup in " + branchCity + ":";
      if (pickupQtyEl) pickupQtyEl.textContent = "...";
    }
  }

  // Called after Storefront API resolves with real data.
  function applyInventoryData(stockSection, result, branch) {
    var totalQty = (result && result.totalQty != null) ? result.totalQty : getShopifyQty(stockSection);
    var branchCity = branch ? (branch.city || branch.name || "") : "";

    // Ship row — national total
    var shipRow = stockSection.querySelector("[data-bcs-ship-row]");
    if (shipRow) {
      shipRow.style.display = "";
      shipRow.className = "bcs-card__stock " + (totalQty > 0 ? "bcs-card__stock--green" : "bcs-card__stock--gray");
    }
    var shipLabel = shipRow ? shipRow.querySelector(".bcs-card__stock-label") : null;
    var shipQtyEl = stockSection.querySelector("[data-bcs-ship-qty]");
    if (totalQty > 0) {
      if (shipLabel) shipLabel.textContent = "Ready to ship:";
      if (shipQtyEl) shipQtyEl.textContent = totalQty.toLocaleString();
    } else {
      if (shipLabel) shipLabel.textContent = "Available to Order";
      if (shipQtyEl) shipQtyEl.textContent = "";
    }

    // Pickup row — branch-specific
    var pickupRow = stockSection.querySelector("[data-bcs-pickup-row]");
    if (branch && branchCity) {
      var pickupQty = getPickupQty(result ? result.locations : [], branch);
      if (pickupRow) {
        pickupRow.style.display = "";
        pickupRow.className = "bcs-card__stock " + (pickupQty > 0 ? "bcs-card__stock--green" : "bcs-card__stock--gray");
      }
      var pickupLabelEl = stockSection.querySelector("[data-bcs-pickup-label]");
      if (pickupLabelEl) pickupLabelEl.textContent = "Pickup in " + branchCity + ":";
      var pickupQtyEl = stockSection.querySelector("[data-bcs-pickup-qty]");
      if (pickupQtyEl) pickupQtyEl.textContent = pickupQty.toLocaleString();
    } else if (pickupRow) {
      pickupRow.style.display = "none";
    }

    var card = stockSection.closest(".bcs-card");
    var atcBtn = card ? card.querySelector("[data-bcs-add-to-cart]") : null;
    if (atcBtn) {
      atcBtn.disabled = false;
      atcBtn.textContent = "Add to cart";
    }

    stockSection.setAttribute("data-bcs-inv-fetched", "true");
  }

  function processCards() {
    var branch = getBranchInfo();
    var cards = document.querySelectorAll("[data-bcs-stock][data-bcs-sku]:not([data-bcs-inv-fetched])");
    console.log("[BCS-Inv] processCards: found", cards.length, "cards, branch:", branch ? (branch.city || branch.name) : "none");
    if (cards.length === 0) return;

    // Failsafe: if cards rendered but bcs-search-pending is still on body, remove it
    if (document.body.classList.contains('bcs-search-pending')) {
      console.log("[BCS-Inv] Failsafe: removing bcs-search-pending (cards already in DOM)");
      document.body.classList.remove('bcs-search-pending');
    }

    if (!branch) {
      var fallbackCity = getZipFallbackCity();
      if (fallbackCity && fallbackCity.toLowerCase() !== "ecommerce") {
        console.log("[BCS-Inv] No branch selected, using zip fallback city:", fallbackCity);
        branch = { city: fallbackCity, name: fallbackCity };
      } else if (fallbackCity) {
        console.log("[BCS-Inv] eCommerce branch — showing national inventory only");
      }
    }

    var branchCity = branch ? (branch.city || branch.name || "") : "";
    console.log("[BCS-Inv] Processing", cards.length, "cards, branch:", branchCity || "(none)", "shopifyId:", (branch && branch.shopifyLocationId) || "(none)");

    cards.forEach(function (stockSection) {
      var sku = stockSection.getAttribute("data-bcs-sku") || "";
      var handle = stockSection.getAttribute("data-bcs-handle") || "";
      if (!handle) {
        applyInventoryData(stockSection, null, branch);
        return;
      }

      stockSection.setAttribute("data-bcs-inv-fetched", "pending");
      showLoadingState(stockSection, branchCity);

      fetchShopifyLocationInventory(handle, sku)
        .then(function (result) {
          if (!result) {
            applyInventoryData(stockSection, null, branch);
            return;
          }
          console.log("[BCS-Inv] handle:", handle, "totalQty:", result.totalQty, "locations:", result.locations.length);
          applyInventoryData(stockSection, result, branch);
        })
        .catch(function (err) {
          console.error("[BCS-Inv] Unexpected error for handle", handle, err);
          stockSection.removeAttribute("data-bcs-inv-fetched");
        });
    });
  }

  // Re-fetch on Algolia re-renders (search/pagination/autocomplete changes)
  var _debounceTimer = null;
  var observer = new MutationObserver(function () {
    clearTimeout(_debounceTimer);
    _debounceTimer = setTimeout(function () {
      // Autocomplete reuses DOM elements between renders — always reset so fresh qty is applied
      document.querySelectorAll(".aa-Panel [data-bcs-stock]").forEach(function (el) {
        el.removeAttribute("data-bcs-inv-fetched");
      });
      var unfetched = document.querySelectorAll("[data-bcs-stock][data-bcs-sku]:not([data-bcs-inv-fetched])");
      if (unfetched.length > 0) {
        processCards();
      }
      // Stats text cleanup is handled by the beforeInstantSearchStatsTemplate hook.
      // Do NOT modify .ais-Stats textContent here — it breaks Preact's
      // virtual DOM reconciliation, causing stale stats on filter changes.
    }, 100);
  });

  function startObserver() {
    var target = document.body;
    if (target) {
      observer.observe(target, { childList: true, subtree: true });
      console.log("[BCS-Inv] Observer attached to document.body");
    }
    processCards();
  }

  // When branch changes, reset all cards and re-fetch with new branch.
  function onBranchChange() {
    _storefrontCache = {};
    var branch = getBranchInfo();
    var branchCity = branch ? (branch.city || branch.name || "") : "";
    var pickupLabelText = branchCity ? "Pickup in " + branchCity : "Pickup";

    // Reset all fetched cards
    var fetched = document.querySelectorAll("[data-bcs-stock][data-bcs-inv-fetched]");
    fetched.forEach(function (el) {
      el.removeAttribute("data-bcs-inv-fetched");
    });

    // Update pickup labels on all visible cards
    var labels = document.querySelectorAll("[data-bcs-pickup-label]");
    labels.forEach(function (el) {
      el.textContent = pickupLabelText;
    });

    // Re-process cards
    processCards();
  }

  // Intercept sessionStorage to detect branch changes in same tab
  var _origSetItem = sessionStorage.setItem.bind(sessionStorage);
  sessionStorage.setItem = function (key, value) {
    _origSetItem(key, value);
    if (key === "branchLocationInformation") {
      onBranchChange();
    }
  };

  var _origRemoveItem = sessionStorage.removeItem.bind(sessionStorage);
  sessionStorage.removeItem = function (key) {
    _origRemoveItem(key);
    if (key === "branchLocationInformation") {
      onBranchChange();
    }
  };

  window.addEventListener("storage", function (e) {
    if (e.key === "branchLocationInformation") {
      onBranchChange();
    }
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { setTimeout(startObserver, 500); });
  } else {
    setTimeout(startObserver, 500);
  }
})();


// =================================================================
// Catalog price fetch for logged-in customers
// When a customer is logged in, Shopify applies their catalog price
// server-side. We fetch /products/{handle}?view=price-json to get
// the real price (cents) and update Algolia card displays.
// =================================================================
(function () {
  // Only run if a customer is logged in (injected by theme.liquid)
  if (!window.bcsCustomer) {
    console.log('[BCS-Price] Guest session — using Algolia indexed prices.');
    return;
  }

  console.log('[BCS-Price] Customer logged in:', window.bcsCustomer.email, '— will fetch catalog prices.');

  // Cache: handle -> Promise<{ price, compare }>
  var _priceCache = {};

  function fetchCatalogPrice(handle) {
    if (!_priceCache[handle]) {
      _priceCache[handle] = fetch('/products/' + handle + '?view=price-json')
        .then(function (r) { return r.text(); })
        .then(function (text) {
          var parts = text.trim().split(',');
          var result = {
            price: (parseFloat(parts[0]) || 0) / 100,
            compare: (parseFloat(parts[1]) || 0) / 100
          };
          console.log('[BCS-Price] Fetched:', handle, '→ $' + result.price.toFixed(2) + (result.compare > result.price ? ' (compare: $' + result.compare.toFixed(2) + ')' : '') + ' [cached]');
          return result;
        })
        .catch(function (err) {
          console.warn('[BCS-Price] Failed to fetch price for:', handle, err);
          return null;
        });
    } else {
      console.log('[BCS-Price] Cache hit:', handle);
    }
    return _priceCache[handle];
  }

  function applyPriceToCard(card, price, compare) {
    var priceWrap = card.querySelector('[data-bcs-unit-price]');
    if (!priceWrap) return;

    var oldPrice = parseFloat(priceWrap.getAttribute('data-bcs-unit-price')) || 0;
    priceWrap.setAttribute('data-bcs-unit-price', price);
    priceWrap.setAttribute('data-bcs-compare-price', compare);

    var qtyInput = card.querySelector('.bcs-qty__input');
    var qty = qtyInput ? (parseInt(qtyInput.value, 10) || 1) : 1;

    var priceDisplay = priceWrap.querySelector('[data-bcs-price-display]');
    if (priceDisplay) priceDisplay.textContent = '$' + (price * qty).toFixed(2);

    var compareDisplay = priceWrap.querySelector('[data-bcs-compare-display]');
    if (compare > price) {
      if (compareDisplay) {
        compareDisplay.textContent = '$' + (compare * qty).toFixed(2);
        compareDisplay.style.display = '';
      } else {
        var span = document.createElement('span');
        span.className = 'bcs-card__compare-price';
        span.setAttribute('data-bcs-compare-display', '');
        span.textContent = '$' + (compare * qty).toFixed(2);
        priceWrap.insertBefore(span, priceDisplay);
      }
    } else if (compareDisplay) {
      compareDisplay.style.display = 'none';
    }

    priceWrap.classList.remove('bcs-price-loading');

    if (oldPrice !== price) {
      console.log('[BCS-Price] Applied catalog price — was: $' + oldPrice.toFixed(2) + ' → now: $' + price.toFixed(2));
    } else {
      console.log('[BCS-Price] Catalog price matches Algolia index ($' + price.toFixed(2) + ') — no change.');
    }
  }

  function processCatalogPrices() {
    // handle lives on the stock-section div; walk up to the card
    var stockSections = document.querySelectorAll('[data-bcs-stock][data-bcs-handle]');
    if (stockSections.length === 0) return;

    console.log('[BCS-Price] Processing', stockSections.length, 'card(s)...');

    stockSections.forEach(function (section) {
      var handle = section.getAttribute('data-bcs-handle');
      var card = section.closest('.bcs-card');
      if (!handle || !card || card._bcsPriceFetched) return;
      card._bcsPriceFetched = true;

      fetchCatalogPrice(handle).then(function (result) {
        if (!result) return;
        applyPriceToCard(card, result.price, result.compare);
      });
    });
  }

  // Re-run whenever Algolia re-renders (search/pagination/autocomplete)
  var _priceDebounce = null;
  new MutationObserver(function () {
    clearTimeout(_priceDebounce);
    _priceDebounce = setTimeout(function () {
      // Reset flag on autocomplete panel cards (they get recycled between renders)
      document.querySelectorAll('.aa-Panel .bcs-card').forEach(function (card) {
        card._bcsPriceFetched = false;
      });
      processCatalogPrices();
    }, 150);
  }).observe(document.body, { childList: true, subtree: true });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', processCatalogPrices);
  } else {
    processCatalogPrices();
  }
})();

// =================================================================
// Collapse facets: CSS hides ALL containers by default.
// JS marks the first 4 visible panels as "open" so CSS shows them.
// MutationObserver ensures late-loading facets (e.g. Availability) are caught.
// =================================================================
(function () {
  var EXPAND_COUNT = 5;

  function setupFacets() {
    var panels = document.querySelectorAll(
      ".ais-facets > div.ais-facet-dropdown-wrapper:not([hidden])"
    );
    if (panels.length === 0) return;

    for (var i = 0; i < panels.length; i++) {
      var panel = panels[i];
      var header = panel.querySelector(".ais-facet--header");
      var isToggleFacet = !panel.querySelector(".ais-facet-dropdown-container");

      // Toggle-style facets (e.g. Availability/boolean) have no .ais-facet-dropdown-container.
      // Always mark them open and let the native checkbox control visibility.
      if (isToggleFacet) {
        panel.setAttribute("data-bcs-open", "true");
        var cb = panel.querySelector("input.ais-dropdown-checkbox");
        if (cb && !cb.checked) cb.checked = true;
      } else if (i < EXPAND_COUNT && !panel.hasAttribute("data-bcs-open")) {
        panel.setAttribute("data-bcs-open", "true");
        var container = panel.querySelector(".ais-facet-dropdown-container");
        if (container) container.style.setProperty("display", "block", "important");
      }

      // Wire click toggle on list-style facets (toggle facets use native label/checkbox)
      if (!isToggleFacet && header && !header._bcsToggle) {
        header._bcsToggle = true;
        header.addEventListener("click", function () {
          var wrapper = this.closest(".ais-facet-dropdown-wrapper");
          if (!wrapper) return;
          if (wrapper.hasAttribute("data-bcs-open")) {
            wrapper.removeAttribute("data-bcs-open");
            var cont = wrapper.querySelector(".ais-facet-dropdown-container");
            if (cont) cont.style.setProperty("display", "none", "important");
          } else {
            wrapper.setAttribute("data-bcs-open", "true");
            var cont = wrapper.querySelector(".ais-facet-dropdown-container");
            if (cont) cont.style.setProperty("display", "block", "important");
          }
        });
      }
    }
  }

  // Re-run whenever the facet sidebar changes so late-loading facets are caught
  var _facetDebounce = null;
  new MutationObserver(function () {
    clearTimeout(_facetDebounce);
    _facetDebounce = setTimeout(setupFacets, 150);
  }).observe(document.body, { childList: true, subtree: true });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { setTimeout(setupFacets, 500); });
  } else {
    setTimeout(setupFacets, 500);
  }

})();

// Locksmith IIFE removed — restriction access is now determined client-side
// by matching hit.meta.custom["restricted-class-id"] against customer tags
// in the bcsIsRestricted() function above.

// =================================================================
// Mobile Filter / Sort toolbar
// =================================================================
(function() {
  // ── helpers ──────────────────────────────────────────────────
  function el(tag, cls) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    return e;
  }

  function getCount() {
    var s = document.querySelector(".ais-Stats");
    if (!s) return "";
    var m = s.textContent.match(/([\d,]+)/);
    return m ? m[1] : "";
  }

  function updateShowBtn(btn) {
    var c = getCount();
    btn.textContent = c ? "Show " + c + " results" : "Show results";
  }

  // The chrome overlay (header / catlist / footer)
  var chrome = null;
  // Backdrop covering page in View A
  var backdrop = null;
  // Currently visible panel in View B, or null in View A
  var activePanelEl = null;
  // Ancestor transforms disabled while overlay is open (restoring them on close)
  var savedAncestorStyles = [];
  // React stays connected because the sidebar never leaves its DOM position.
  function disableAncestorTransforms(el) {
    savedAncestorStyles = [];
    var node = el.parentElement;
    while (node && node !== document.documentElement) {
      var cs = window.getComputedStyle(node);
      if (cs.transform !== "none" || cs.willChange !== "auto" || cs.filter !== "none") {
        savedAncestorStyles.push({
          el: node,
          transform: node.style.transform,
          willChange: node.style.willChange,
          filter: node.style.filter
        });
        node.style.transform = "none";
        node.style.willChange = "auto";
        node.style.filter = "none";
      }
      node = node.parentElement;
    }
  }

  function restoreAncestorTransforms() {
    savedAncestorStyles.forEach(function(s) {
      s.el.style.transform = s.transform;
      s.el.style.willChange = s.willChange;
      s.el.style.filter = s.filter;
    });
    savedAncestorStyles = [];
  }

  function getFacetsSidebar() {
    return (
      document.querySelector(".ais-page > .ais-facets") ||
      document.querySelector(".ais-facets")
    );
  }

  function getPanels(sidebar) {
    var panels = sidebar
      ? sidebar.querySelectorAll(".ais-Panel, .ais-facet-dropdown-wrapper")
      : [];
    // Fall back to document-wide search if sidebar not found
    if (!panels.length) panels = document.querySelectorAll(".ais-Panel");
    return Array.prototype.slice.call(panels);
  }

  // A panel is "useful" if Algolia has visible items for the current search state
  function panelHasItems(panel) {
    // Algolia adds this class when a panel has zero refinements available
    if (panel.classList.contains("ais-Panel--noRefinement")) return false;
    var items = panel.querySelectorAll(
      ".ais-RefinementList-item, .ais-Menu-item, " +
      ".ais-HierarchicalMenu-item, .ais-NumericMenu-item, " +
      ".ais-facet--item"
    );
    // Require at least one item with non-empty text (filters out panels with
    // hidden/empty lists that still contain DOM nodes)
    for (var i = 0; i < items.length; i++) {
      if (items[i].textContent.trim().length > 0) return true;
    }
    return false;
  }

  function forceBodyVisible(panel) {
    // Remove Algolia's collapsed class variants
    panel.classList.remove("ais-Panel--collapsed", "ais-Panel--noRefinement");
    var body = panel.querySelector(".ais-Panel-body, .ais-facet-dropdown-container");
    if (!body) return;
    var props = ["display", "height", "max-height", "overflow", "visibility", "opacity",
                 "clip", "clip-path", "transform", "pointer-events"];
    var vals  = ["block",   "auto",   "none",       "visible",  "visible",    "1",
                 "auto",    "none",      "none",      "auto"];
    for (var i = 0; i < props.length; i++) {
      body.style.setProperty(props[i], vals[i], "important");
    }
    // Also force direct children visible
    var children = body.children;
    for (var j = 0; j < children.length; j++) {
      children[j].style.setProperty("display", "block", "important");
      children[j].style.setProperty("visibility", "visible", "important");
      children[j].style.setProperty("opacity", "1", "important");
      children[j].style.setProperty("height", "auto", "important");
      children[j].style.setProperty("max-height", "none", "important");
      children[j].style.setProperty("overflow", "visible", "important");
    }
  }

  function clearBodyForce(panel) {
    if (!panel) return;
    var body = panel.querySelector(".ais-Panel-body, .ais-facet-dropdown-container");
    if (!body) return;
    var props = ["display", "height", "max-height", "overflow", "visibility", "opacity",
                 "clip", "clip-path", "transform", "pointer-events"];
    for (var i = 0; i < props.length; i++) body.style.removeProperty(props[i]);
    var children = body.children;
    for (var j = 0; j < children.length; j++) {
      ["display", "visibility", "opacity", "height", "max-height", "overflow"]
        .forEach(function(p) { children[j].style.removeProperty(p); });
    }
  }

  // Remove overlay classes and restore ancestor transforms
  function restoreSidebar() {
    var sidebar = getFacetsSidebar();
    if (sidebar) {
      sidebar.classList.remove("bcs-facets-overlay-open", "bcs-facets-drilldown");
      getPanels(sidebar).forEach(function(p) { p.classList.remove("bcs-panel-hidden"); });
    }
    restoreAncestorTransforms();
  }

  // Populate the category-list with one button per filter panel that has items.
  // Called every time the modal opens so the list is always fresh.
  function populateCatList(catList) {
    // Clear previous rows
    while (catList.firstChild) catList.removeChild(catList.firstChild);

    var sidebar = getFacetsSidebar();
    if (!sidebar) return;

    getPanels(sidebar).forEach(function(panel) {
      var hdr = panel.querySelector(".ais-Panel-header, .ais-facet--header");
      if (!hdr) return;
      if (!panelHasItems(panel)) return;
      // Read the label text from the header WITHOUT triggering Algolia's handler
      var name = hdr.textContent.trim();

      var row = document.createElement("button");
      row.className = "bcs-filter-modal__row";
      row.type = "button";
      row.textContent = name;
      // Capture panel + name in closure — no reference to the header element
      row.addEventListener("click", (function(p, n) {
        return function() { showViewB(p, n); };
      }(panel, name)));

      catList.appendChild(row);
    });
  }

  function showViewA() {
    if (!chrome) return;

    // If coming back from View B: clear forced style, restore sidebar DOM position
    clearBodyForce(activePanelEl);
    activePanelEl = null;
    restoreSidebar();

    // Show backdrop, hide sidebar overlay classes (sidebar is back in its original place)
    if (backdrop) backdrop.style.display = "block";

    // Switch chrome to View A
    chrome.querySelector(".bcs-chrome-viewA").style.display = "";
    chrome.querySelector(".bcs-chrome-viewB").style.display = "none";
    updateShowBtn(chrome.querySelector(".bcs-chrome-viewA .bcs-filter-modal__show-btn"));
  }

  function showViewB(panel, panelName) {
    if (!chrome) return;

    // Hide the backdrop — sidebar will be the full-screen overlay
    if (backdrop) backdrop.style.display = "none";

    activePanelEl = panel;

    var sidebar = getFacetsSidebar();
    if (sidebar) {
      disableAncestorTransforms(sidebar);
      sidebar.classList.add("bcs-facets-overlay-open", "bcs-facets-drilldown");
      getPanels(sidebar).forEach(function(p) {
        if (p === panel) {
          p.classList.remove("bcs-panel-hidden");
        } else {
          p.classList.add("bcs-panel-hidden");
        }
      });
    }

    // Force panel body visible (belt + suspenders: immediate + deferred)
    forceBodyVisible(panel);
    setTimeout(function() { forceBodyVisible(panel); }, 0);
    setTimeout(function() { forceBodyVisible(panel); }, 200);

    // Close overlay when any filter item is selected
    if (sidebar) {
      var onFilterClick = function(e) {
        var item = e.target.closest(
          ".ais-RefinementList-item, .ais-RefinementList-label, " +
          ".ais-facet--item, .ais-facet--label, " +
          "input[type='checkbox']"
        );
        if (item) {
          sidebar.removeEventListener("click", onFilterClick);
          setTimeout(closeOverlay, 150);
        }
      };
      sidebar.addEventListener("click", onFilterClick);
    }

    // Switch chrome to View B
    chrome.querySelector(".bcs-chrome-viewA").style.display = "none";
    var viewB = chrome.querySelector(".bcs-chrome-viewB");
    viewB.style.display = "";
    viewB.querySelector(".bcs-filter-modal__drilldown-title").textContent = panelName;
    updateShowBtn(viewB.querySelector(".bcs-filter-modal__show-btn"));
  }

  function closeOverlay() {
    clearBodyForce(activePanelEl);
    activePanelEl = null;
    restoreSidebar();
    if (backdrop) backdrop.style.display = "none";
    if (chrome) chrome.style.display = "none";
    document.body.style.overflow = "";
  }

  // ── build chrome overlay ────────────────────────────────────────
  function buildChrome() {
    // Solid white backdrop for View A (covers page behind the chrome)
    backdrop = el("div", "bcs-filter-backdrop");
    backdrop.style.display = "none";
    document.body.appendChild(backdrop);

    chrome = el("div", "bcs-filter-chrome");
    chrome.style.display = "none";

    // ---- View A ----
    var viewA = el("div", "bcs-chrome-viewA");

    var hdrA = el("div", "bcs-filter-modal__header");
    var titleA = el("span", "bcs-filter-modal__title");
    titleA.textContent = "Filters";
    var closeA = el("button", "bcs-filter-modal__close");
    closeA.setAttribute("aria-label", "Close filters");
    closeA.textContent = "\u2715";
    closeA.addEventListener("click", closeOverlay);
    hdrA.appendChild(titleA);
    hdrA.appendChild(closeA);

    // Scrollable category list — populated when modal opens
    var catList = el("div", "bcs-chrome-catlist");

    var ftA = el("div", "bcs-filter-modal__footer");
    var showBtnA = el("button", "bcs-filter-modal__show-btn");
    ftA.appendChild(showBtnA);
    showBtnA.addEventListener("click", closeOverlay);

    viewA.appendChild(hdrA);
    viewA.appendChild(catList);
    viewA.appendChild(ftA);

    // ---- View B ----
    var viewB = el("div", "bcs-chrome-viewB");
    viewB.style.display = "none";

    // Two-row header: [‹ Filters]  [✕]  /  [Category Title]
    var hdrB = el("div", "bcs-filter-modal__header bcs-filter-modal__header--drilldown");
    var hdrBTop = el("div", "bcs-filter-modal__header-top");
    var backBtn = el("button", "bcs-filter-modal__back");
    backBtn.textContent = "\u2039 Filters";
    var closeB = el("button", "bcs-filter-modal__close");
    closeB.setAttribute("aria-label", "Close filters");
    closeB.textContent = "\u2715";
    closeB.addEventListener("click", closeOverlay);
    backBtn.addEventListener("click", function() { showViewA(); });
    hdrBTop.appendChild(backBtn);
    hdrBTop.appendChild(closeB);
    var titleB = el("div", "bcs-filter-modal__drilldown-title");
    hdrB.appendChild(hdrBTop);
    hdrB.appendChild(titleB);

    var ftB = el("div", "bcs-filter-modal__footer");
    var showBtnB = el("button", "bcs-filter-modal__show-btn");
    ftB.appendChild(showBtnB);
    showBtnB.addEventListener("click", closeOverlay);

    viewB.appendChild(hdrB);
    viewB.appendChild(ftB);

    chrome.appendChild(viewA);
    chrome.appendChild(viewB);
    document.body.appendChild(chrome);

    return chrome;
  }

  // ── build modal ──────────────────────────────────────────────
  function buildModal() {
    buildChrome();

    function openModal() {
      var sidebar = getFacetsSidebar();
      if (!sidebar) return;

      // Ensure no leftover overlay classes on the sidebar
      sidebar.classList.remove("bcs-facets-overlay-open", "bcs-facets-drilldown");
      getPanels(sidebar).forEach(function(p) { p.classList.remove("bcs-panel-hidden"); });

      // Populate category rows from sidebar panels (reads text, never clicks headers)
      var catList = chrome.querySelector(".bcs-chrome-catlist");
      populateCatList(catList);

      // Reset chrome to View A
      activePanelEl = null;
      chrome.querySelector(".bcs-chrome-viewA").style.display = "";
      chrome.querySelector(".bcs-chrome-viewB").style.display = "none";

      // Show backdrop + chrome; lock scroll
      backdrop.style.display = "block";
      chrome.style.display = "";
      document.body.style.overflow = "hidden";

      updateShowBtn(chrome.querySelector(".bcs-chrome-viewA .bcs-filter-modal__show-btn"));
    }

    return { openModal: openModal };
  }

  // ── build toolbar ─────────────────────────────────────────────
  function buildToolbar(openModal) {
    var toolbar = el("div", "bcs-mobile-toolbar");

    // Sort: styled select
    var sortWrap = el("div", "ais-sort-orders-container");
    var origSelect = document.querySelector(".ais-SortBy-select");
    if (origSelect) {
      var mirror = origSelect.cloneNode(true);
      mirror.addEventListener("change", function() {
        var live = document.querySelector(".ais-SortBy-select:not(.bcs-mirror)");
        if (live) {
          live.value = mirror.value;
          live.dispatchEvent(new Event("change", { bubbles: true }));
        }
      });
      mirror.classList.add("bcs-mirror");
      sortWrap.appendChild(mirror);
    }
    toolbar.appendChild(sortWrap);

    // Filters button
    var filterBtn = el("button", "bcs-mobile-filter-btn");
    filterBtn.textContent = "FILTERS";
    filterBtn.addEventListener("click", openModal);
    toolbar.appendChild(filterBtn);

    return toolbar;
  }

  // ── init ──────────────────────────────────────────────────────
  var toolbar = null;
  var bodyObs = null;

  function getAnchor(aisPage) {
    var el = aisPage;
    while (el.parentElement && el.parentElement !== document.body) {
      var p = el.parentElement;
      var tag = p.tagName ? p.tagName.toLowerCase() : "";
      // Stop when the parent is shopify-section, main, or a role=main container
      if (tag === "shopify-section" || tag === "main" ||
          p.getAttribute("role") === "main" || p.id === "MainContent") {
        return el; // el is the direct child of that stable container
      }
      el = p;
    }
    return el; // fallback: direct child of body
  }

  function syncSortMirror() {
    if (!toolbar) return;
    var sortWrap = toolbar.querySelector(".ais-sort-orders-container");
    if (!sortWrap) return;
    var live = document.querySelector(".ais-SortBy-select:not(.bcs-mirror)");
    if (!live) return;
    var mirror = sortWrap.querySelector(".ais-SortBy-select.bcs-mirror");
    var sig = live.innerHTML;
    if (!mirror || mirror.getAttribute("data-sig") !== sig) {
      if (mirror) mirror.parentNode.removeChild(mirror);
      mirror = live.cloneNode(true);
      mirror.classList.add("bcs-mirror");
      mirror.setAttribute("data-sig", sig);
      mirror.addEventListener("change", function() {
        var l = document.querySelector(".ais-SortBy-select:not(.bcs-mirror)");
        if (l) {
          var setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value").set;
          setter.call(l, mirror.value);
          l.dispatchEvent(new Event("change", { bubbles: true }));
        }
      });
      sortWrap.appendChild(mirror);
    }
    mirror.value = live.value;
  }

  function ensureToolbar() {
    var aisPage = document.querySelector(".ais-page");
    if (!aisPage) return;

    if (!toolbar) {
      var m = buildModal();
      toolbar = buildToolbar(m.openModal);
    }

    // Find the stable insertion point (outside Algolia's section)
    var anchor = getAnchor(aisPage);

    // Already in the right place?
    if (toolbar.nextSibling === anchor && toolbar.parentNode === anchor.parentNode) {
      syncSortMirror();
      return;
    }

    // Insert toolbar immediately before the Algolia section
    anchor.parentNode.insertBefore(toolbar, anchor);

    // Disconnect body observer — toolbar is now outside Algolia's reach
    if (bodyObs) { bodyObs.disconnect(); bodyObs = null; }

    // Sync sort mirror — keep polling for 6 seconds to catch Algolia's full
    // option list (it renders RELEVANCE first, then adds remaining sort options)
    syncSortMirror();
    var syncTicks = 0;
    var syncInterval = setInterval(function() {
      syncSortMirror();
      syncTicks++;
      if (syncTicks >= 12) clearInterval(syncInterval); // stop after 6 s
    }, 500);
  }

  function waitAndInit() {
    bodyObs = new MutationObserver(ensureToolbar);
    bodyObs.observe(document.body, { childList: true, subtree: true });
    ensureToolbar();
  }

  function initIfMobile() {
    if (window.innerWidth <= 768) {
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", waitAndInit);
      } else {
        waitAndInit();
      }
    }
  }

  initIfMobile();
  window.addEventListener("resize", function() {
    if (window.innerWidth <= 768 && !toolbar) {
      waitAndInit();
    }
  });

}());

// =================================================================
// Grid / List view toggle (desktop + mobile)
// =================================================================
(function () {
  var STORAGE_KEY = "bcs-view-mode";
  var currentMode = localStorage.getItem(STORAGE_KEY) || "grid";

  var ICON_LIST = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="1" y="2" width="14" height="3" rx="1" fill="currentColor"/><rect x="1" y="7" width="14" height="3" rx="1" fill="currentColor"/><rect x="1" y="12" width="14" height="3" rx="1" fill="currentColor"/></svg>';
  var ICON_GRID = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="1" y="1" width="6" height="6" rx="1" fill="currentColor"/><rect x="9" y="1" width="6" height="6" rx="1" fill="currentColor"/><rect x="1" y="9" width="6" height="6" rx="1" fill="currentColor"/><rect x="9" y="9" width="6" height="6" rx="1" fill="currentColor"/></svg>';

  function applyMode(block, btn, mode) {
    if (mode === "list") {
      block.classList.add("bcs-list-view");
      btn.innerHTML = ICON_GRID;
      btn.title = "Switch to grid view";
    } else {
      block.classList.remove("bcs-list-view");
      btn.innerHTML = ICON_LIST;
      btn.title = "Switch to list view";
    }
  }

  function makeBtn(block) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "bcs-view-toggle-btn";
    applyMode(block, btn, currentMode);
    btn.addEventListener("click", function () {
      currentMode = currentMode === "list" ? "grid" : "list";
      localStorage.setItem(STORAGE_KEY, currentMode);
      // Update all rendered toggle buttons (mobile + desktop may both exist)
      document.querySelectorAll(".bcs-view-toggle-btn").forEach(function (b) {
        applyMode(block, b, currentMode);
      });
    });
    return btn;
  }

  function ensureToggle() {
    var block = document.querySelector(".ais-block");
    if (!block) return;

    // Apply saved mode on every check (in case block was re-rendered)
    if (currentMode === "list") {
      block.classList.add("bcs-list-view");
    } else {
      block.classList.remove("bcs-list-view");
    }

    var isMobile = window.innerWidth <= 768;

    if (isMobile) {
      // Mobile: inject into the custom toolbar
      var toolbar = document.querySelector(".bcs-mobile-toolbar");
      if (!toolbar || toolbar.querySelector(".bcs-view-toggle-btn")) return;
      toolbar.appendChild(makeBtn(block));
    } else {
      // Desktop: inject into Algolia's search header
      var header = document.querySelector(".ais-block .ais-search-header");
      if (!header || header.querySelector(".bcs-view-toggle-btn")) return;
      header.appendChild(makeBtn(block));
    }
  }

  var obs = new MutationObserver(ensureToggle);
  obs.observe(document.body, { childList: true, subtree: true });
  ensureToggle();
}());



