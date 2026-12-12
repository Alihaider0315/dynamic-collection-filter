/**
 * Dynamic Collection Filter — storefront widget.
 *
 * Data source: the collection's public products.json feed
 * (/collections/<handle>/products.json), which every Shopify storefront
 * exposes without authentication. Filtering is 100% client-side: the widget
 * builds a product index from that feed, then shows/hides the product cards
 * the theme already rendered on the page. No page reload, no app proxy.
 */
(function () {
  "use strict";

  var PAGE_LIMIT = 250;
  var MAX_PAGES = 20; // hard cap: 5,000 products per collection

  function fetchAllProducts(handle) {
    var all = [];
    function page(n) {
      return fetch(
        "/collections/" +
          encodeURIComponent(handle) +
          "/products.json?limit=" +
          PAGE_LIMIT +
          "&page=" +
          n,
        { credentials: "same-origin" },
      )
        .then(function (res) {
          if (!res.ok) throw new Error("products.json " + res.status);
          return res.json();
        })
        .then(function (data) {
          var products = data.products || [];
          all = all.concat(products);
          if (products.length === PAGE_LIMIT && n < MAX_PAGES) {
            return page(n + 1);
          }
          return all;
        });
    }
    return page(1);
  }

  function normalize(p) {
    var prices = (p.variants || []).map(function (v) {
      return parseFloat(v.price);
    });
    return {
      handle: p.handle,
      available: (p.variants || []).some(function (v) {
        return v.available;
      }),
      onSale: (p.variants || []).some(function (v) {
        var compare = parseFloat(v.compare_at_price);
        return !isNaN(compare) && compare > parseFloat(v.price);
      }),
      minPrice: prices.length ? Math.min.apply(null, prices) : 0,
      maxPrice: prices.length ? Math.max.apply(null, prices) : 0,
      vendor: p.vendor || "",
      type: p.product_type || "",
      tags: p.tags || [],
    };
  }

  function indexProducts(products) {
    var byHandle = {};
    products.forEach(function (p) {
      byHandle[p.handle] = normalize(p);
    });
    return byHandle;
  }

  function facetValues(products, key) {
    var counts = {};
    products.forEach(function (p) {
      var values = key === "tags" ? p.tags : [p[key]];
      values.forEach(function (v) {
        if (v) counts[v] = (counts[v] || 0) + 1;
      });
    });
    return Object.keys(counts)
      .map(function (v) {
        return { value: v, count: counts[v] };
      })
      .sort(function (a, b) {
        return b.count - a.count || a.value.localeCompare(b.value);
      });
  }

  /** Find the product cards the theme rendered, mapped to product handles. */
  function findCards(root) {
    var cards = [];
    var links = document.querySelectorAll('a[href*="/products/"]');
    links.forEach(function (a) {
      if (root.contains(a)) return; // never treat our own UI as a card
      var m = (a.getAttribute("href") || "").match(/\/products\/([^/?#]+)/);
      if (!m) return;
      var card =
        a.closest(
          "li, article, .card-wrapper, .grid__item, .collection-product-card, .product-card, .product-item",
        ) || a.parentElement;
      if (!card) return;
      // A product usually has several links (image, title, button) in one
      // card — keep only the first card element per product card.
      if (
        cards.some(function (c) {
          return c.el === card;
        })
      )
        return;
      cards.push({ el: card, handle: decodeURIComponent(m[1]) });
    });
    return cards;
  }

  function buildOptions(container, facets, groupName) {
    facets.forEach(function (f) {
      var label = document.createElement("label");
      label.className = "dcf__option";
      var input = document.createElement("input");
      input.type = "checkbox";
      input.value = f.value;
      input.setAttribute("data-dcf-filter", groupName);
      var text = document.createElement("span");
      text.textContent = f.value + " (" + f.count + ")";
      label.appendChild(input);
      label.appendChild(text);
      container.appendChild(label);
    });
  }

  function init(root) {
    if (root.getAttribute("data-dcf-init") === "1") return;
    root.setAttribute("data-dcf-init", "1");

    var enabled = {
      availability: root.getAttribute("data-enable-availability") === "true",
      sale: root.getAttribute("data-enable-sale") === "true",
      price: root.getAttribute("data-enable-price") === "true",
      vendor: root.getAttribute("data-enable-vendor") === "true",
      type: root.getAttribute("data-enable-type") === "true",
      tags: root.getAttribute("data-enable-tags") === "true",
    };
    var showCount = root.getAttribute("data-show-count") === "true";
    var maxTags = parseInt(root.getAttribute("data-max-tags") || "20", 10);
    var handle = root.getAttribute("data-collection-handle");

    var status = root.querySelector("[data-dcf-status]");
    var groups = root.querySelector("[data-dcf-groups]");
    var count = root.querySelector("[data-dcf-count]");
    var clearBtn = root.querySelector("[data-dcf-clear]");
    var emptyMsg = root.querySelector("[data-dcf-empty]");

    if (!handle) {
      status.textContent = "Filters could not be loaded for this collection.";
      return;
    }

    fetchAllProducts(handle)
      .then(function (raw) {
        var products = raw.map(normalize);
        var byHandle = indexProducts(raw);
        var cards = findCards(root);

        // Build facet groups.
        var groupEls = {};
        Object.keys(enabled).forEach(function (key) {
          var el = root.querySelector('[data-dcf-group="' + key + '"]');
          groupEls[key] = el;
          if (!el || !enabled[key]) return;
          if (key === "vendor" || key === "type" || key === "tags") {
            var facets = facetValues(products, key === "type" ? "type" : key);
            if (key === "tags" && maxTags > 0) facets = facets.slice(0, maxTags);
            if (!facets.length) return;
            buildOptions(
              el.querySelector('[data-dcf-options="' + key + '"]'),
              facets,
              key,
            );
          }
          el.hidden = false;
        });

        status.hidden = true;
        groups.hidden = false;

        function selected(group) {
          return Array.prototype.map.call(
            root.querySelectorAll(
              'input[data-dcf-filter="' + group + '"]:checked',
            ),
            function (i) {
              return i.value;
            },
          );
        }

        function apply() {
          var inStockOnly = enabled.availability
            ? root.querySelector("[data-dcf-availability]").checked
            : false;
          var onSaleOnly = enabled.sale
            ? root.querySelector("[data-dcf-sale]").checked
            : false;
          var minRaw = enabled.price
            ? root.querySelector("[data-dcf-price-min]").value
            : "";
          var maxRaw = enabled.price
            ? root.querySelector("[data-dcf-price-max]").value
            : "";
          var min = minRaw === "" ? null : parseFloat(minRaw);
          var max = maxRaw === "" ? null : parseFloat(maxRaw);
          var vendors = enabled.vendor ? selected("vendor") : [];
          var types = enabled.type ? selected("type") : [];
          var tags = enabled.tags ? selected("tags") : [];
          var anyActive =
            inStockOnly ||
            onSaleOnly ||
            min !== null ||
            max !== null ||
            vendors.length ||
            types.length ||
            tags.length;

          var visible = 0;
          cards.forEach(function (card) {
            var p = byHandle[card.handle];
            var show = true;
            if (p) {
              if (inStockOnly && !p.available) show = false;
              if (show && onSaleOnly && !p.onSale) show = false;
              if (show && min !== null && p.maxPrice < min) show = false;
              if (show && max !== null && p.minPrice > max) show = false;
              if (show && vendors.length && vendors.indexOf(p.vendor) === -1)
                show = false;
              if (show && types.length && types.indexOf(p.type) === -1)
                show = false;
              if (
                show &&
                tags.length &&
                !tags.some(function (t) {
                  return p.tags.indexOf(t) !== -1;
                })
              )
                show = false;
            }
            card.el.style.display = show ? "" : "none";
            if (show) visible += 1;
          });

          if (showCount) {
            count.textContent = visible + " / " + cards.length + " products";
          }
          clearBtn.hidden = !anyActive;
          emptyMsg.hidden = visible !== 0;
        }

        root.addEventListener("change", apply);
        root.addEventListener("input", function (e) {
          if (
            e.target.hasAttribute("data-dcf-price-min") ||
            e.target.hasAttribute("data-dcf-price-max")
          ) {
            apply();
          }
        });
        clearBtn.addEventListener("click", function () {
          root
            .querySelectorAll('input[type="checkbox"]')
            .forEach(function (i) {
              i.checked = false;
            });
          root.querySelectorAll("[data-dcf-price-min], [data-dcf-price-max]").forEach(function (i) {
            i.value = "";
          });
          apply();
        });

        apply();
      })
      .catch(function () {
        status.textContent = "Filters could not be loaded for this collection.";
      });
  }

  function boot() {
    document.querySelectorAll("[data-dynamic-filter]").forEach(init);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
  // Theme editors re-render sections without a full page load.
  document.addEventListener("shopify:section:load", boot);
})();
