define("&/renderer.utils", ["require", "module", "*"], function(require, module, { host }) {

  const arm = require(host + "/utils/armors.js/<HTTP>/&/armors.utils");
  const rpc = require(host + "/resources/articles.js/<HTTP>/&/rpc.resources");
  const app = document.getElementById('app');

  /**
   * Render homepage (article list)
   */
  function renderHome() {
    app.innerHTML = `<div class="articles-grid"></div>`;
    const grid = app.querySelector('.articles-grid');

    // Fetch articles and render them into grid
    rpc.sync([arm], ({ getArticles }, { makeUrl }) => {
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
    rpc.sync([arm], ({ getArticles }, { makeUrl }) => {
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
    arm.sync(({ makeUrl }) => {
      app.innerHTML = `
        <h2>404 - Page Not Found</h2>
        <p>Sorry, the page you are looking for doesn't exist.</p>
        <p><a href="${makeUrl('')}">← Back to home</a></p>
      `;
    });

    document.title = '404 - AI Insights';
  }

  module.exports = {
    renderHome,
    renderDetail,
    renderNotFound
  };
});
