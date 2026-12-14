
document.addEventListener("DOMContentLoaded", () => {
  initializePostsPagination();
});


function initializePostsPagination() {

  const containers = document.querySelectorAll(
    "[data-posts-pagination]"
  );

  containers.forEach((container) => {

    const postsList = container.querySelector(
      ".posts-list-custom"
    );

    if (!postsList) {
      return;
    }

    const postsItems = Array.from(
      postsList.querySelectorAll(".posts-item")
    );

    const itemsPerPage =
      Number(container.dataset.perPage) || 5;

    const totalPages = Math.ceil(
      postsItems.length / itemsPerPage
    );

    if (totalPages <= 1) {
      return;
    }

    let currentPage = 1;


    /* Pagination container */

    const pagination =
  container.querySelector(".news-pagination") ||
  document.createElement("nav");

    pagination.className = "news-pagination";

    pagination.setAttribute(
      "aria-label",
      "Posts pages"
    );


    /* Previous button */

    const previousButton = document.createElement("button");

    previousButton.type = "button";
    previousButton.className = "news-pagination-arrow";
    previousButton.textContent = "‹";

    previousButton.setAttribute(
      "aria-label",
      "Previous posts page"
    );

    pagination.appendChild(previousButton);


    /* Page number buttons */

    const pageButtons = [];

    for (let page = 1; page <= totalPages; page++) {

      const button = document.createElement("button");

      button.type = "button";
      button.className = "news-pagination-number";
      button.dataset.page = page;
      button.textContent = page;

      button.setAttribute(
        "aria-label",
        `Posts page ${page}`
      );

      pagination.appendChild(button);
      pageButtons.push(button);
    }


    /* Next button */

    const nextButton = document.createElement("button");

    nextButton.type = "button";
    nextButton.className = "news-pagination-arrow";
    nextButton.textContent = "›";

    nextButton.setAttribute(
      "aria-label",
      "Next posts page"
    );

    pagination.appendChild(nextButton);

    container.appendChild(pagination);


    /* Render page */

    function renderPage(page, shouldScroll = false) {

      currentPage = page;

      const start = (currentPage - 1) * itemsPerPage;
      const end = start + itemsPerPage;

      postsItems.forEach((item, index) => {

        const visible =
          index >= start && index < end;

        item.hidden = !visible;
        item.style.display = visible ? "" : "none";

      });


      /* Current page styling */

      pageButtons.forEach((button) => {

        const active =
          Number(button.dataset.page) === currentPage;

        button.classList.toggle("active", active);

        if (active) {
          button.setAttribute("aria-current", "page");
        } else {
          button.removeAttribute("aria-current");
        }

      });


      /* Arrow state */

      previousButton.disabled = currentPage === 1;
      nextButton.disabled = currentPage === totalPages;


      /* Scroll to top */

      if (shouldScroll) {

        container.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });

      }
    }


    /* Page number events */

    pageButtons.forEach((button) => {

      button.addEventListener("click", () => {

        renderPage(
          Number(button.dataset.page),
          true
        );

      });

    });


    /* Previous page */

    previousButton.addEventListener("click", () => {

      if (currentPage > 1) {
        renderPage(currentPage - 1, true);
      }

    });


    /* Next page */

    nextButton.addEventListener("click", () => {

      if (currentPage < totalPages) {
        renderPage(currentPage + 1, true);
      }

    });


    /* Initial page */

    renderPage(1);

  });
}
