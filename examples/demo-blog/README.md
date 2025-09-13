# AI Insights Blog (Demo SPA with AMD-JSPlus)

This is a simple **Single Page Application (SPA)** demo blog built using a custom AMD-style module loader (`amd.min.js`).  
It demonstrates client-side routing, modular JavaScript architecture, and dynamic rendering of articles.

---

## Prerequisites

- Node.js installed
- Live Server (or equivalent) extension in VS Code or any static server to serve `test.html`

Make sure you are using **Node.js v22.9.0** or at least **v20.0.0+**.

You can check your Node.js version by running:

```bash
node -v
```

If your version is lower, please upgrade Node.js:

- [Download Node.js](https://nodejs.org/)
- Or use **nvm** (Node Version Manager):

```bash
nvm install 22.9.0
nvm use 22.9.0
```

---

## How to Run

### 1. Navigate to the demo directory
```bash
cd examples/demo-blog
```

### 2. Run with Live Server (recommended for frontend-only demo)
If you are using VS Code or another IDE:
- Right click `index.html`
- Select **"Open with Live Server"**

### 3. Run with Node.js backend
The project also includes a simple Node.js static server.

```bash
node server.js
```

Or directly:
```bash
node examples/demo-blog/server.js
```

Then open in browser:  
[http://localhost:5600](http://localhost:5600)

---

## Project Structure

```
examples/demo-blog/
│── index.html        # Main entry HTML
│── app.js            # App entry (bootstraps routing & navigation)
│── app.css           # Global styles
│── server.js         # Simple static Node.js server
│── amd.min.js        # AMD-JSPlus loader
│
├── resources/
│   └── articles.js   # Article dataset & RPC (getArticles)
│
└── utils/
    ├── armors.js     # Mode detection (hash/history) & URL helper
    ├── renderer.js   # Rendering logic (home, detail, 404)
    └── weapons.js    # Router + navigation logic
```

---

## How It Works

### **index.html**
Minimal HTML structure:
- Loads `amd.min.js` (AMD module loader)
- Loads `app.js` as entry point
- Provides a container `<main id="app"></main>` for dynamic rendering

```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>AI Insights</title>
    <script src="./amd.min.js"></script>
  </head>
  <body>
    <header>
      <h1>AI Insights</h1>
    </header>

    <main id="app"></main>

    <footer>
      <p>&copy; 2025 AI Insights</p>
    </footer>

    <script src="./app.js"></script>
  </body>
</html>
```

---

### **app.js**
- Entry point of the application
- Loads CSS and initializes the SPA
- Sets up:
  - `click` listener for link interception
  - `router` listener (`hashchange` or `popstate`)
  - Initial route rendering

---

### **utils/weapons.js**
- Main router controller
- Reads current URL → decides whether to render homepage or detail
- Exports:
  - `router()` → resolve current route
  - `navigate(slug)` → change URL & re-render without page reload

---

### **utils/renderer.js**
- Handles DOM rendering
- Functions:
  - `renderHome()` → list of articles
  - `renderDetail(slug)` → detail page for selected article
  - `renderNotFound()` → fallback 404 page

---

### **utils/armors.js**
- Detects SPA mode:
  - Hash-based (`#/slug`) when using `file://` or `.html`
  - History API-based (`/slug`) when served from server
- Provides helper `makeUrl(slug)` to generate correct URLs

---

### **resources/articles.js**
- Static dataset of articles (title, content, image, slug)
- Exports `getArticles()` function via RPC-style module

---

## Features
- SPA routing (hash mode or history API)
- Dynamic rendering of articles from dataset
- Graceful fallback to **404 page**
- Works with both **local file (`file://`)** and **web server**
- Minimal dependencies (pure JavaScript)

---

## Screenshots

![Desktop Screenshot](screenshot-on-desktop.png)

---

## Live Demo
You can access the live demo here: [https://amdblog.netlify.app/](https://amdblog.netlify.app/)

---

## License

MIT © dimaspandu
