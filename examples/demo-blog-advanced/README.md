# AI Insights Blog – Advanced Demo (SPA with AMD-JSPlus & Builder)

This folder contains an advanced demo blog built using AMD JSPlus with a builder/compiler setup.  
It demonstrates a modern Single Page Application (SPA) architecture, supporting:

- Client-side routing (hash/history API)  
- Modular JavaScript (AMD + ESM/native modules)  
- Dynamic rendering of articles  
- Seamless switch between development (native modules) and production (bundled) mode  

---

## Folder Structure

```
examples/demo-blog-advanced/
├─ dist/                  # Generated output bundle (after build)
├─ src/                   # Source code
│  ├─ helpers/            # Utility modules for app
│  ├─ models/             # Data models
│  ├─ services/           # Service modules (API / data fetch)
│  ├─ utils/              # SPA router, renderer, mode detection
│  ├─ amd.min.js          # AMD-JSPlus loader
│  ├─ app.js              # Entry point (production / bundled)
│  ├─ app.native.js       # Entry point for native/ESM mode
│  ├─ app.css             # Global styles
│  └─ index.html          # Main HTML to load the SPA
├─ config.json            # Build configuration
├─ run.build.js           # Build script (bundles AMD modules)
├─ run.bundle.js          # Optional bundling script
├─ run.start.js           # Start local server for demo
├─ screenshot-on-desktop.png
└─ screenshot-on-mobile.png
```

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

## Getting Started

### 1. Development (Native/ESM Mode)
```bash
cd examples/demo-blog-advanced/src
# Open index.html using Live Server (VS Code recommended)
```

- Uses native ES modules (`app.native.js`) and dynamic CSS injection  
- No AMD bundling is required for development  
- SPA routing works in hash mode or history API based on your environment  

### 2. Production / Bundled Mode
```bash
cd examples/demo-blog-advanced
node run.build.js   # Generate bundle in dist/
node run.start.js   # Start local server
```

- Loads `amd.min.js` first, then `app.js` (bundled AMDJSPlus)  
- Default local server port: 4503 (http://localhost:4503)  

---

## Automatic Mode Detection

The HTML (`index.html`) automatically detects the environment:

- **Live Server (127.0.0.1:5500)** → loads `app.native.js` (native ESM modules)  
- **Production / Bundled** → loads `amd.min.js` first, then `app.js`  

```html
<script>
  (function () {
    window.isLiveServer = window.location.hostname === "127.0.0.1" && window.location.port === "5500";
    window.loadAppBundle = function () {
      var script = document.createElement("script");
      script.src = window.isLiveServer ? "./app.native.js" : "./app.js";
      script.type = "module";
      document.body.appendChild(script);
    };
  })();
</script>

<script>
  if (!window.isLiveServer) {
    var amdScript = document.createElement("script");
    amdScript.src = "./amd.min.js";
    amdScript.onload = window.loadAppBundle;
    document.head.appendChild(amdScript);
  } else {
    window.loadAppBundle();
  }
</script>
```

---

## How It Works

### `app.js` / `app.native.js`
- Entry point of the SPA  
- Loads CSS dynamically (via `importPlus` in native mode)  
- Sets up:
  - Global click listener for SPA navigation  
  - Router listener (hashchange or popstate)  
  - Initial route rendering  

### `utils/weapons.js`
- Main router logic  
- Exports:
  - `router()` → resolves current route  
  - `navigate(slug)` → SPA navigation without reload  

### `utils/renderer.js`
- DOM rendering for:
  - Home page (`renderHome()`)  
  - Article details (`renderDetail(slug)`)  
  - 404 fallback (`renderNotFound()`)  

### `utils/armors.js`
- Detects SPA mode (hash/history API)  
- Exports helpers:
  - `useHash` → boolean  
  - `makeUrl(slug)` → generates correct URL  
  - `onReady(fn)` → DOM ready listener  

---

## Features

- SPA routing with hash/history API fallback  
- Modular architecture (AMD + ESM)  
- Dynamic article rendering  
- Zero dependencies (pure JavaScript)  
- Automatic detection between development and production mode  
- Compatible with both `file://` and HTTP server environments  

---

## Screenshots

![Desktop Screenshot](screenshot-on-desktop.png)

---

## Recommended Workflow

**Development:**
```bash
cd examples/demo-blog-advanced/src
# Open index.html with Live Server
```

**Production:**
```bash
cd examples/demo-blog-advanced
node run.build.js
node run.start.js
# Visit http://localhost:4503
```

---

## License

MIT © dimaspandu
