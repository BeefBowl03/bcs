/**
 * Algolia InstantSearch Custom Hooks - BCS Enterprise
 * Product cards, facet config, ERP inventory, facet collapse
 */

document.addEventListener("algolia.hooks.initialize", function () {

  algoliaShopify.hooks.registerHook(
    "beforeInstantSearchProductTemplate",
    function (_defaultTemplate, hit, html, components) {

      var image = hit.image || hit.product_image || "";
      if (image && image.indexOf("//") === 0) image = "https:" + image;

      var price = parseFloat(hit.price) || 0;
      var comparePrice = parseFloat(hit.compare_at_price) || 0;
      var priceStr = "$" + price.toFixed(2);
      var hasDiscount = comparePrice > 0 && comparePrice > price;

      var url = hit.handle ? "/products/" + hit.handle : "#";
      var displayTitle = buildDisplayTitle(hit);
      var inStock = Boolean(hit.can_order || hit.inventory_available);

      // Plain string vars to avoid tagged template literal issues
      var minusSign = "-";
      var plusSign = "+";

      return html`
        <div class="bcs-card">
          <a href="${url}" class="bcs-card__img-wrap">
            ${image
              ? html`<img src="${image}" alt="${displayTitle || ""}" loading="lazy" />`
              : html`<div class="bcs-card__no-img" aria-hidden="true"></div>`
            }
          </a>

          <div class="bcs-card__body">
            <h3 class="bcs-card__title">
              <a href="${url}">${displayTitle || "Untitled"}</a>
            </h3>

            ${hit.vendor ? html`<p class="bcs-card__meta bcs-card__meta--brand"><strong>Brand:</strong> ${hit.vendor}</p>` : ""}
            ${hit.sku ? html`<p class="bcs-card__meta bcs-card__meta--sku"><strong>SKU:</strong> ${hit.sku}</p>` : ""}

            <div class="bcs-card__stock-section" data-bcs-stock data-bcs-sku="${hit.sku || ""}">
              ${inStock ? html`
                <div class="bcs-card__stock bcs-card__stock--green" data-bcs-pickup-row>
                  <span class="bcs-card__dot" data-bcs-pickup-dot></span>
                  <span class="bcs-card__stock-label" data-bcs-pickup-label>Pickup in Dallas</span>
                  <strong class="bcs-card__stock-qty" data-bcs-pickup-qty></strong>
                </div>
                <div class="bcs-card__stock bcs-card__stock--green" data-bcs-ship-row>
                  <span class="bcs-card__dot" data-bcs-ship-dot></span>
                  <span class="bcs-card__stock-label">Ready to Ship:</span>
                  <strong class="bcs-card__stock-qty" data-bcs-ship-qty></strong>
                </div>
              ` : html`
                <div class="bcs-card__stock bcs-card__stock--gray">
                  <span class="bcs-card__dot"></span>
                  <span>Out of Stock</span>
                </div>
              `}
            </div>

            <div class="bcs-card__footer">
              <div class="bcs-qty" data-id="${hit.objectID}">
                <button type="button" data-bcs-qty-delta="-1" aria-label="Decrease quantity">${minusSign}</button>
                <span class="bcs-qty__value" aria-hidden="true">1</span>
                <input type="hidden" value="1" class="bcs-qty__input" />
                <button type="button" data-bcs-qty-delta="1" aria-label="Increase quantity">${plusSign}</button>
              </div>
              <div class="bcs-card__price" data-bcs-unit-price="${price}" data-bcs-compare-price="${comparePrice}">
                ${hasDiscount
                  ? html`<span class="bcs-card__compare-price" data-bcs-compare-display>$${comparePrice.toFixed(2)}</span> `
                  : ""
                }
                <span class="bcs-card__price-value" data-bcs-price-display>${priceStr}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            class="bcs-atc"
            data-variant-id="${hit.objectID}"
            data-bcs-add-to-cart
            ${!inStock ? "disabled" : ""}
          >
            ${inStock ? "Add to cart" : "Out of stock"}
          </button>
        </div>
      `;
    }
  );

  algoliaShopify.hooks.registerHook(
    "beforeInstantSearchFacetParamsOptions",
    function (params, facet) {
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
      if (!params.showMore) {
        params.limit = 10;
        params.showMore = true;
        params.showMoreLimit = 50;
      }
      return params;
    }
  );

  algoliaShopify.hooks.registerHook(
    "beforeInstantSearchOptions",
    function (options) {
      options.hitsPerPage = 24;
      return options;
    }
  );
});

// Delegated click handlers (inline onclick is stripped by Algolia's html``)
document.addEventListener("click", function (e) {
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

  var atcBtn = e.target.closest("[data-bcs-add-to-cart]");
  if (atcBtn) {
    bcsAddToCart(atcBtn);
    return;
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
      setTimeout(function () { btn.textContent = "Add to cart"; btn.disabled = false; }, 1500);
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

// ERP Inventory — fetches per-location stock from ERP API, updates card display
(function () {
  var ERP_BASE = "https://api.mw.building-controls.com/";
  var ERP_ENDPOINT = ERP_BASE + "inventory-lookup";
  function getBranchInfo() {
    try {
      var stored = sessionStorage.getItem("branchLocationInformation");
      if (!stored) return null;
      var parsed = JSON.parse(stored);
      if (parsed && parsed.id) return parsed;
    } catch (e) { /* ignore */ }
    return null;
  }

  function fetchErpInventory(sku, branchId) {
    return fetch(ERP_ENDPOINT, {
      method: "POST",
      headers: { "Accept": "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({ sku: sku, quantity: 1, branchLocations: [branchId] })
    })
      .then(function (r) { return r.json(); });
  }

  function updateCard(stockSection, branchCity, response) {
    var branchQty = 0;
    var totalAvailable = response.totalAvailable || 0;

    if (response.locations && response.locations.length > 0) {
      branchQty = response.locations[0].availableQuantity || 0;
    }
    var shipQty = Math.max(0, totalAvailable - branchQty);

    var pickupLabel = stockSection.querySelector("[data-bcs-pickup-label]");
    var pickupQtyEl = stockSection.querySelector("[data-bcs-pickup-qty]");
    var pickupDot = stockSection.querySelector("[data-bcs-pickup-dot]");
    if (pickupLabel) pickupLabel.textContent = "Pickup in " + branchCity + ":";
    if (pickupQtyEl) pickupQtyEl.textContent = branchQty.toLocaleString();
    if (pickupDot) {
      pickupDot.className = branchQty > 0
        ? "bcs-card__dot"
        : "bcs-card__dot bcs-card__dot--gray";
    }

    var shipQtyEl = stockSection.querySelector("[data-bcs-ship-qty]");
    var shipDot = stockSection.querySelector("[data-bcs-ship-dot]");
    if (shipQtyEl) shipQtyEl.textContent = shipQty.toLocaleString();
    if (shipDot) {
      shipDot.className = shipQty > 0
        ? "bcs-card__dot"
        : "bcs-card__dot bcs-card__dot--gray";
    }

    stockSection.setAttribute("data-bcs-fetched", "true");
  }

  function processCards() {
    var branch = getBranchInfo();
    if (!branch) {
      console.log("[BCS-ERP] No branch in sessionStorage, skipping");
      return;
    }

    var branchCity = branch.city || branch.name || "";
    var branchId = branch.id;
    var cards = document.querySelectorAll("[data-bcs-stock][data-bcs-sku]:not([data-bcs-fetched])");
    console.log("[BCS-ERP] Processing", cards.length, "cards, branch:", branchCity, "id:", branchId);

    cards.forEach(function (stockSection) {
      var sku = stockSection.getAttribute("data-bcs-sku");
      if (!sku) return;

      // Prevent duplicate fetches
      stockSection.setAttribute("data-bcs-fetched", "pending");

      var pickupLabel = stockSection.querySelector("[data-bcs-pickup-label]");
      if (pickupLabel) pickupLabel.textContent = "Pickup in " + branchCity + ":";
      var pickupQtyEl = stockSection.querySelector("[data-bcs-pickup-qty]");
      if (pickupQtyEl) pickupQtyEl.textContent = "...";
      var shipQtyEl = stockSection.querySelector("[data-bcs-ship-qty]");
      if (shipQtyEl) shipQtyEl.textContent = "...";

      fetchErpInventory(sku, branchId)
        .then(function (response) {
          console.log("[BCS-ERP]", sku, response);
          updateCard(stockSection, branchCity, response);
        })
        .catch(function (err) {
          console.error("[BCS-ERP] Error for", sku, err);
          stockSection.removeAttribute("data-bcs-fetched");
        });
    });
  }

  // Re-fetch on Algolia re-renders (search/pagination changes)
  var _debounceTimer = null;
  var observer = new MutationObserver(function () {
    clearTimeout(_debounceTimer);
    _debounceTimer = setTimeout(function () {
      var unfetched = document.querySelectorAll("[data-bcs-stock][data-bcs-sku]:not([data-bcs-fetched])");
      if (unfetched.length > 0) {
        processCards();
      }
    }, 300);
  });

  function startObserver() {
    var target = document.querySelector("#algolia-hits, .ais-hits, .ais-InfiniteHits, body");
    if (target) {
      observer.observe(target, { childList: true, subtree: true });
      console.log("[BCS-ERP] Observer attached to", target.tagName + (target.id ? "#" + target.id : ""));
    }
    processCards();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { setTimeout(startObserver, 1500); });
  } else {
    setTimeout(startObserver, 1500);
  }
})();

// Facet collapse — CSS hides all containers; JS opens first 4 and adds toggle
(function () {
  var EXPAND_COUNT = 4;
  var done = false;

  function setupFacets() {
    var panels = document.querySelectorAll(
      ".ais-facets > div.ais-facet-dropdown-wrapper:not([hidden])"
    );
    if (panels.length === 0) return false;

    for (var i = 0; i < panels.length; i++) {
      var panel = panels[i];

      if (i < EXPAND_COUNT) {
        panel.setAttribute("data-bcs-open", "true");
      }

      var header = panel.querySelector(".ais-facet--header");
      if (header && !header._bcsToggle) {
        header._bcsToggle = true;
        header.addEventListener("click", function (e) {
          var wrapper = this.closest(".ais-facet-dropdown-wrapper");
          if (!wrapper) return;
          if (wrapper.hasAttribute("data-bcs-open")) {
            wrapper.removeAttribute("data-bcs-open");
          } else {
            wrapper.setAttribute("data-bcs-open", "true");
          }
        });
      }
    }

    done = true;
    return true;
  }

  var attempts = 0;
  function trySetup() {
    if (done || attempts > 60) return;
    attempts++;
    if (!setupFacets()) {
      setTimeout(trySetup, 500);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { setTimeout(trySetup, 1000); });
  } else {
    setTimeout(trySetup, 1000);
  }
})();
