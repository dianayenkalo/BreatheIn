document.addEventListener("DOMContentLoaded", () => {
  if (typeof Swiper !== "function") {
    throw new Error("Не вдалося завантажити карусель галереї.");
  }
  if (typeof Fancybox === "undefined") {
    throw new Error("Не вдалося завантажити перегляд фотогалереї.");
  }

  new Swiper(".exercises-swiper", {
    loop: true,
    spaceBetween: 24,
    autoplay: {
      delay: 3500,
      disableOnInteraction: false,
      pauseOnMouseEnter: true,
    },
    pagination: {
      el: ".swiper-pagination",
      clickable: true,
      bulletElement: "button",
    },
    a11y: {
      enabled: true,
      paginationBulletMessage: "Перейти до слайда {{index}}",
    },
    navigation: {
      nextEl: ".swiper-button-next",
      prevEl: ".swiper-button-prev",
    },
    breakpoints: {
      320: { slidesPerView: 1 },
      768: { slidesPerView: 2 },
      1024: { slidesPerView: 3 },
    },
  });

  Fancybox.bind("[data-fancybox='calm-gallery']", {
    Carousel: { Transition: "fade" },
    Thumbs: { type: "classic" },
    Images: { Panzoom: { maxScale: 3 } },
  });

  document.addEventListener(
    "click",
    (event) => {
      if (!(event.target instanceof Element)) return;
      const container = event.target.closest(".fancybox__container");
      if (!container || event.target.closest("button")) return;

      const activeSlide = container.querySelector(".fancybox__slide.is-selected");
      const clickedImage = event.target.closest("img");
      if (activeSlide && clickedImage && activeSlide.contains(clickedImage)) {
        return;
      }

      const closeButton = container.querySelector("[data-fancybox-close]");
      if (!closeButton) {
        throw new Error("Не знайдено кнопку закриття перегляду фотографії.");
      }
      closeButton.click();
    },
    true,
  );

  document.querySelectorAll(".header details a").forEach((link) => {
    link.addEventListener("click", () => {
      link.closest("details").open = false;
    });
  });
});
