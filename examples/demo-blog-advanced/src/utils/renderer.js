import { makeUrl } from "./armors.js";

const rpc = import("../services/rpc.js");
const app = document.getElementById('app');

/**
 * Render homepage (article list)
 */
function renderHome() {
  app.innerHTML = `<div class="articles-grid"></div>`;
  const grid = app.querySelector('.articles-grid');

  // Fetch articles and render them into grid
  rpc.then(({ getArticles }) => {
    getArticles().forEach((article) => {
      const el = document.createElement('article');
      el.classList.add('card', 'fade-in');
      el.innerHTML = `
        <figure class="thumbnail-wrapper">
          <img src="${article.featuredImage}" alt="${article.title}" class="thumbnail" />
        </figure>
        <div class="card-content">
          <h2><a href="${makeUrl(article.slug)}" data-slug="${article.slug}">${article.title}</a></h2>
          <p class="excerpt">${article.content.substring(0, 100)}...</p>
          <a href="${makeUrl(article.slug)}" data-slug="${article.slug}" class="read-more">Read more →</a>
        </div>
      `;
      grid.appendChild(el);

      // Trigger fade-in effect
      setTimeout(() => el.classList.add('visible'), 50);
    });
  });

  document.title = 'AI Insights';
}

/**
 * Render article detail page
 */
function renderDetail(slug) {
  rpc.then(({ getArticles }) => {
    const article = getArticles().find((a) => a.slug === slug);

    app.innerHTML = '';

    if (article) {
      const el = document.createElement('article');
      el.classList.add('detail', 'fade-in');
      el.innerHTML = `
        <figure class="detail-thumbnail-wrapper">
          <img src="${article.featuredImage}" alt="${article.title}" class="detail-image" />
        </figure>
        <h2>${article.title}</h2>
        <p>${article.content}</p>
        <p><a href="${makeUrl('')}" id="back-link">← Back to home</a></p>
      `;
      app.appendChild(el);

      // Trigger fade-in effect
      setTimeout(() => el.classList.add('visible'), 50);

      document.title = `${article.title} | AI Insights`;
    } else {
      renderNotFound();
    }
  });
}

/**
 * Render 404 Not Found page
 */
function renderNotFound() {
  app.innerHTML = `
    <h2>404 - Page Not Found</h2>
    <p>Sorry, the page you are looking for doesn't exist.</p>
    <p><a href="${makeUrl('')}">← Back to home</a></p>
  `;

  document.title = '404 - AI Insights';
}

export {
  renderHome,
  renderDetail,
  renderNotFound
};
