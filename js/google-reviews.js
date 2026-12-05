/*
  Live Google reviews (Places API (New) through the Maps JavaScript API).

  Google's rules, please keep them when editing:
  - do not save or copy reviews into the site
  - keep the "Google Maps" credit, author names and links, and the ordering notice
  - Google returns at most five reviews
*/
(function () {
  "use strict";

  var config = window.WEBINCODER_GOOGLE_REVIEWS || {};
  var root = document.querySelector("[data-google-reviews]");
  if (!root) return;

  var body = root.querySelector(".google-reviews__body");
  var fallback = body.innerHTML;
  var failed = false;

  // Setup help for the site owner: local preview only, never on the live domain.
  var isPreview = location.protocol === "file:" ||
    ["localhost", "127.0.0.1", "[::1]"].indexOf(location.hostname) !== -1;

  function setupNote(message) {
    if (!isPreview) return;
    var note = document.createElement("p");
    note.className = "google-reviews__setup";
    note.textContent = "Only you see this (local preview): " + message;
    body.insertBefore(note, body.firstChild);
  }

  var missing = [];
  if (!config.apiKey) missing.push("apiKey");
  if (!config.placeId) missing.push("placeId");
  if (missing.length) {
    setupNote("Google reviews are not connected yet. Add " + missing.join(" and ") + " in js/google-reviews-config.js.");
    return;
  }

  // Review text is written by the public, so it is only ever inserted as text.
  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function link(url, text, className) {
    if (!/^https:\/\//i.test(url || "")) return null;
    var a = el("a", className, text);
    a.href = url;
    a.target = "_blank";
    a.rel = "noopener";
    return a;
  }

  function add(parent, child) {
    if (child) parent.appendChild(child);
  }

  function credit() {
    var node = el("span", "google-reviews__credit", "Google Maps");
    node.setAttribute("translate", "no");
    return node;
  }

  function stars(value) {
    var node = el("span", "google-reviews__stars");
    var full = Math.round(value);
    node.setAttribute("role", "img");
    node.setAttribute("aria-label", value + " out of 5 stars");
    for (var i = 1; i <= 5; i++) node.appendChild(el("span", i <= full ? "is-full" : "", "★"));
    return node;
  }

  function refreshScroll() {
    if (window.ScrollTrigger) window.ScrollTrigger.refresh();
  }

  function card(review) {
    var item = el("article", "google-reviews__card");
    var head = el("div", "google-reviews__author");
    var author = review.authorAttribution || {};

    if (/^https:\/\//i.test(author.photoURI || "")) {
      var photo = el("img");
      photo.src = author.photoURI;
      photo.alt = "";
      photo.width = photo.height = 48;
      photo.referrerPolicy = "no-referrer";
      photo.onerror = function () { photo.remove(); };
      head.appendChild(photo);
    }
    var who = el("div");
    var name = author.displayName || "Google user";
    who.appendChild(link(author.uri, name, "google-reviews__name") || el("span", "google-reviews__name", name));
    if (review.relativePublishTimeDescription) {
      who.appendChild(el("span", "google-reviews__date", review.relativePublishTimeDescription));
    }
    head.appendChild(who);
    item.appendChild(head);

    if (typeof review.rating === "number") item.appendChild(stars(review.rating));

    if (review.text) {
      var text = el("p", "google-reviews__text", review.text);
      item.appendChild(text);
      if (review.text.length > 220) {
        text.classList.add("is-short");
        var more = el("button", "google-reviews__more", "Read more");
        more.type = "button";
        more.setAttribute("aria-expanded", "false");
        more.addEventListener("click", function () {
          var short = text.classList.toggle("is-short");
          more.textContent = short ? "Read more" : "Show less";
          more.setAttribute("aria-expanded", String(!short));
          refreshScroll();
        });
        item.appendChild(more);
      }
      if (review.originalTextLanguageCode && review.textLanguageCode &&
          review.originalTextLanguageCode !== review.textLanguageCode) {
        item.appendChild(el("span", "google-reviews__date", "Translated by Google"));
      }
    }

    var foot = el("div", "google-reviews__links");
    foot.appendChild(credit());
    add(foot, link(review.googleMapsURI, "View review"));
    add(foot, link(review.flagContentURI, "Report"));
    item.appendChild(foot);
    return item;
  }

  function render(place) {
    var reviews = place.reviews || [];
    var links = place.googleMapsLinks || {};
    body.textContent = "";

    var summary = el("div", "google-reviews__summary");
    if (place.displayName) summary.appendChild(el("strong", "", place.displayName));
    if (typeof place.rating === "number") {
      summary.appendChild(el("strong", "google-reviews__score", place.rating.toFixed(1)));
      summary.appendChild(stars(place.rating));
    }
    if (place.userRatingCount) {
      summary.appendChild(el("span", "", place.userRatingCount + (place.userRatingCount === 1 ? " rating" : " ratings")));
    }
    summary.appendChild(credit());
    body.appendChild(summary);

    if (reviews.length) {
      var list = el("div", "google-reviews__list");
      reviews.forEach(function (review) { list.appendChild(card(review)); });
      body.appendChild(list);
      body.appendChild(el("p", "google-reviews__notice",
        "Showing up to five reviews, ordered by Google by relevance and not filtered by rating. " +
        "Reviews aren't verified by Google, but Google checks for and removes fake content when it's identified."));
    } else {
      // Google can return a rating without any review text.
      body.appendChild(el("p", "google-reviews__notice", place.userRatingCount
        ? "Read what our clients say about us on Google."
        : "No reviews yet. Be the first to share your experience."));
    }

    (place.attributions || []).forEach(function (source) {
      if (!source.provider) return;
      var line = el("p", "google-reviews__notice");
      line.appendChild(link(source.providerURI, source.provider) || document.createTextNode(source.provider));
      body.appendChild(line);
    });

    var actions = el("div", "google-reviews__actions");
    add(actions, link(links.reviewsURI || place.googleMapsURI, "Read all reviews", "google-reviews__button"));
    add(actions, link(links.writeAReviewURI, "Write a review", "google-reviews__button is-outline"));
    body.appendChild(actions);

    refreshScroll();
  }

  function fail(reason) {
    failed = true;
    body.innerHTML = fallback; // static markup from our own page
    setupNote("Google did not return reviews. " + (reason && reason.message || reason) +
      " (A key restricted to your domain will not work in a local preview.)");
    console.warn("Google reviews could not be loaded:", reason);
    refreshScroll();
  }

  function loadGoogle() {
    return new Promise(function (resolve, reject) {
      if (window.google && google.maps && google.maps.importLibrary) return resolve();
      window.webincoderMapsReady = function () { resolve(); };
      window.gm_authFailure = function () {
        fail("Google rejected the API key");
        reject(new Error("Google rejected the API key"));
      };
      var script = document.createElement("script");
      script.src = "https://maps.googleapis.com/maps/api/js?" + new URLSearchParams({
        key: config.apiKey, v: "weekly", loading: "async", region: "IN", callback: "webincoderMapsReady"
      });
      script.onerror = function () { reject(new Error("Google Maps script did not load")); };
      document.head.appendChild(script);
    });
  }

  function start() {
    loadGoogle()
      .then(function () { return google.maps.importLibrary("places"); })
      .then(function (places) {
        var place = new places.Place({ id: config.placeId });
        return place.fetchFields({
          fields: ["displayName", "rating", "userRatingCount", "reviews", "googleMapsURI", "googleMapsLinks"]
        }).then(function () {
          if (!failed) render(place);
        });
      })
      .catch(fail);
  }

  // Each request counts towards the monthly quota, so only ask when a visitor gets near the section.
  if (!("IntersectionObserver" in window)) return start();
  var observer = new IntersectionObserver(function (entries) {
    if (entries.some(function (entry) { return entry.isIntersecting; })) {
      observer.disconnect();
      start();
    }
  }, { rootMargin: "400px 0px" });
  observer.observe(root);
})();
