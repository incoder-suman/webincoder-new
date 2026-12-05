/* Client reviews carousel (uses the site's existing Swiper 8 library). */
(function () {
  "use strict";
  var el = document.querySelector(".client-reviews-slider");
  if (!el || typeof Swiper === "undefined") return;

  new Swiper(el, {
    slidesPerView: 1,
    spaceBetween: 20,
    loop: true,
    speed: 600,
    autoplay: { delay: 5000, disableOnInteraction: false, pauseOnMouseEnter: true },
    pagination: { el: ".client-reviews .swiper-pagination", clickable: true },
    navigation: { nextEl: ".client-reviews__next", prevEl: ".client-reviews__prev" },
    a11y: { enabled: true },
    breakpoints: {
      768: { slidesPerView: 2 },
      1200: { slidesPerView: 3 }
    }
  });
})();
