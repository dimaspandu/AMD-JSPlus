function loadMicrofrontend(url, targetId, callback) {
  const target = document.getElementById(targetId);

  function parseAndInject(html) {
    // Parse the HTML string safely
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, "text/html");

    // Grab <body> content or fallback to raw HTML
    let content = doc.body ? doc.body.innerHTML : html;

    // Inject sanitized content
    target.innerHTML = content.trim();
    target.querySelectorAll("script").forEach(s => s.remove());
  }

  return new Promise((resolve, reject) => {
    if (window.fetch) {
      // Modern browsers
      fetch(url)
        .then(res => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.text();
        })
        .then(html => {
          parseAndInject(html);
          if (callback) callback();
          resolve(target);
        })
        .catch(err => {
          target.innerHTML = `<div style="color:#b00;font-style:italic;"><strong style="text-transform:capitalize;">${targetId}</strong> service unavailable</div>`;
          reject(err);
        });
    } else {
      // Legacy fallback: XMLHttpRequest
      const xhr = new XMLHttpRequest();
      xhr.open("GET", url, true);
      xhr.onreadystatechange = () => {
        if (xhr.readyState === 4) {
          if (xhr.status >= 200 && xhr.status < 300) {
            try {
              parseAndInject(xhr.responseText);
              if (callback) callback();
              resolve(target);
            } catch (err) {
              reject(err);
            }
          } else {
            target.innerHTML = `<p style="color:red;">Failed to load ${url}: ${xhr.status}</p>`;
            reject(new Error(`XHR failed with status ${xhr.status}`));
          }
        }
      };
      xhr.send();
    }
  });
}

function runApp() {
  const BottomBar = document.getElementById("bottom-bar");
  const sections = ["cart", "recommendations"];

  function closeAll() {
    sections.forEach(id => {
      const sec = document.getElementById(id);
      sec.classList.remove("fullscreen");
      const btn = sec.querySelector(".close-btn");
      if (btn) {
        btn.remove();
      }
    });
  }

  function openSection(id) {
    closeAll();
    const sec = document.getElementById(id);
    sec.classList.add("fullscreen");

    // add close button with SVG
    const btn = document.createElement("button");
    btn.className = "close-btn";
    btn.innerHTML = `
      <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
        <path d="M20.7457 3.32851C20.3552 2.93798 19.722 2.93798 19.3315 3.32851L12.0371 10.6229L4.74275 3.32851C4.35223 2.93798 3.71906 2.93798 3.32854 3.32851C2.93801 3.71903 2.93801 4.3522 3.32854 4.74272L10.6229 12.0371L3.32856 19.3314C2.93803 19.722 2.93803 20.3551 3.32856 20.7457C3.71908 21.1362 4.35225 21.1362 4.74277 20.7457L12.0371 13.4513L19.3315 20.7457C19.722 21.1362 20.3552 21.1362 20.7457 20.7457C21.1362 20.3551 21.1362 19.722 20.7457 19.3315L13.4513 12.0371L20.7457 4.74272C21.1362 4.3522 21.1362 3.71903 20.7457 3.32851Z"/>
      </svg>
    `;
    btn.onclick = () => closeAll();
    sec.appendChild(btn);
  }

  // build bottom bar buttons
  const ButtonCart = document.createElement("button");
  ButtonCart.innerText = "Cart";
  ButtonCart.onclick = () => openSection("cart");

  const ButtonRecommendations = document.createElement("button");
  ButtonRecommendations.innerText = "Recs";
  ButtonRecommendations.onclick = () => openSection("recommendations");

  BottomBar.appendChild(ButtonCart);
  BottomBar.appendChild(ButtonRecommendations);
}

export {
  loadMicrofrontend,
  runApp
};