# JS+ (AMD) – Minimal AMD Module Loader

A lightweight, zero-dependency AMD (Asynchronous Module Definition) implementation built for simplicity and flexibility.  
Runs directly in browsers (no ES6 module support required) and is designed for small projects that refuse to become an ecosystem of transitive dependencies.

Inspired by the AMD spec ([amdjs/AMD.md](https://github.com/amdjs/amdjs-api/blob/master/AMD.md)) and extended for hybrid usage with remote modules and assets — while keeping the implementation small and readable.

---

## Why JS+ Exists

Too many web projects become tangled in `node_modules`, build scripts, and dependency churn.  
**JS+** is a deliberate counterpoint: a single-file loader written in plain JavaScript that you can read, modify, and ship — no build pipeline, no package install, no surprise transitive dependency updates.

If you want something you can drop into an HTML file and understand in one sitting, this is it.

---

## Features

- `define()` and `require()` API with a small custom resolver
- `require()` must be invoked from inside a `define()` callback (scoped require)
- Load JavaScript or CSS from external URLs via a special `/<HTTP>/` marker
- Dependency chaining with `.sync([...], callback)` for ordered loading
- **NEW in 1.1.0** – support for `Promise.all()` with `require()` results
- Retry/fallback mechanism with `.retry(count, delay)` and `.fall(handler)`
- Tiny footprint, zero external dependencies, ES5-compatible
- Works in modern and legacy browsers

---

## What's New in 1.1.0

- Added support for using `Promise.all()` with `require()` calls — allows sequential/parallel resolution via standard promises.
- Improved handling of "side-effect only" modules (like CSS or JS with no exports).
- More robust `.retry()` and `.fall()` support for network resilience.
- Cleaner API consistency between `sync` chaining and Promise-based loading.

---

## Version Links

- [1.0.3](./amd/1.0.3/amd.js)
- [1.0.4](./amd/1.0.4/amd.js)
- [1.0.5](./amd/1.0.5/amd.js)
- [1.0.6](./amd/1.0.6/amd.js)
- [1.1.0](./amd/1.1.0/amd.js)

---

## Getting Started

### Option 1 — Use via CDN
```html
<script src="https://your-cdn.com/jsplus/module/amd.min.js"></script>
```

### Option 2 — Inline in HTML
```html
<script>
  // Paste the contents of amd.min.js here
</script>
```

---

## Usage Examples

> All `require()` examples must be inside a `define()` callback.

### 1. Define a simple module
```js
define("greetModule", function() {
  return "Hello from AMD!";
});
```

### 2. Define a module using `exports`
```js
define("mathLib", ["exports"], function(exports) {
  exports.add = function(a, b) { return a + b; };
  exports.sub = function(a, b) { return a - b; };
});
```

### 3. Require a local module (in the same file)
```js
define(function(require) {
  var greeting = require("greetModule");
  console.log(greeting); // -> "Hello from AMD!"
});
```

### 4. Load an external JS module with `<HTTP>` and `.sync()`
```js
define(function(require) {
  require("https://example.com/demo/cdn/script.js/<HTTP>/secretMessage")
    .sync(function(secretMessage) {
      alert(secretMessage); // e.g. "You alright, Mate?"
    });
});
```

### 5. Load an external CSS file (non-blocking)
```js
define(function(require) {
  require("https://example.com/demo/cdn/style.css/<HTTP>/");
});
```
> This just injects a `<link>` and does not block execution.

### 6. Sequential loading with **Promise.all** (new in 1.1.0)
```js
define(function(require) {
  const renderer = require("./renderer.js").default;

  Promise.all([
    require("./test/remote/sequential/first.js/<HTTP>/"),
    require("./test/remote/sequential/second.js/<HTTP>/"),
    require("./test/remote/sequential/third.js/<HTTP>/"),
    require("./test/remote/sequential/fourth.js/<HTTP>/"),
    require("./test/remote/sequential/fifth.js/<HTTP>/")
  ])
  .then(([first, second, third, fourth, fifth]) => {
    renderer("p", first.message);
    renderer("p", second.message);
    renderer("p", third.message);
    renderer("p", fourth.message);
    renderer("p", fifth.message);
  })
  .catch(err => console.error("Failed to load sequence:", err));
});
```

### 7. Retry and Fallback
```js
define(function(require) {
  const renderer = require("./renderer.js").default;
  let retryCount = 0;

  require("./test/remote/never-exists.js/<HTTP>/")
    .sync(function(module) {
      renderer("p", module.message);
    })
    .retry(3) // Retry up to 3 times
    .fall(function() {
      retryCount++;
      if (retryCount === 3) {
        renderer("p", "[never-exists.js]: Failed to load after 3 retries.");
      }
    });
});
```

---

## How It Works

### 1. Frontend (`test.html`)
- Uses `amd.js` to enable AMD-style `define()` and `require()` in the browser.
- Opened via **Live Server** (or any static file server, e.g. VSCode Live Server extension).

### 2. Backend (`server.js`)
- A simple Node.js HTTP server listening on port `7777`.
- Serves static files (`.html`, `.js`) via GET.
- Responds specifically to `/test/remote/actually-exists.js` with an AMD module.
- Validates the request origin (`http://127.0.0.1:5500`) using CORS headers.

### 3. Retry / Fallback Behavior

- If the server **is running** → the module (e.g., `actually-exists.js`) is fetched via **HTTP GET** and executed.

- If the server **is not running** or the request fails →  
  - The `.retry(count, delay)` mechanism will attempt to reload after the specified delay.  
  - If retries are exhausted, the `.fall(handler)` function (if provided) will be executed as a fallback.

This ensures that sequential dependencies do not completely block execution if one module fails to load.

### Expected Output

Once the page loads via **Live Server**:

- The browser will request `http://localhost:7777/test/remote/actually-exists.js`.  
- If the Node.js server is already running, the file will respond with a small AMD module.  
- The `message` export (`"Hello from (http://localhost:7777/test/remote/actually-exists.js) via GET!"`) will be rendered into the DOM.

### Security Features

- CORS validation only allows requests from `http://127.0.0.1:5500` (Live Server default origin).  
- Only that origin can request modules from the backend server.  
- Requests from other origins are blocked with a `403 Forbidden`.  
- Preflight `OPTIONS` requests are supported for CORS compliance.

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

## Running the Project

### 1. Start the Backend Server

Open terminal and run:

```bash
node server.js
```

You should see:

```bash
Server running at http://localhost:7777
```

### 2. Open test.html

Use Live Server (or any static file server) to open test.html.
Ensure it's served at:

```bash
http://127.0.0.1:5500
```

This is important to match the allowed CORS origin in server.js.

---

### Support

If you encounter issues or want to extend this setup, feel free to open an issue or contribute.

## Module Resolution Notes

- Local modules defined with `define(id, ...)` are cached and returned by `require(id)`.  
- Remote requests use a `ModuleDistributionNetwork` to inject `<script>` or `<link>` elements and to wait for module definitions.  
- A remote JS file may contain one or multiple modules.  
  - If only one module is defined, it can be required with either `require("url/<HTTP>/")` or `require("url/<HTTP>/moduleId")`.  
  - If multiple modules are defined, you must specify the exact `moduleId` using `require("url/<HTTP>/moduleId")`.  
- Loading a file without a module name (e.g., CSS) is non-blocking.  
- Circular dependencies are not fully handled — avoid or refactor such cases.  
- The loader attempts retries on failed network loads. 

---

## Guidelines for Contributors

- Keep the loader as a single file (`amd.js`) for portability and clarity.
- Use plain ES5 only in the source (avoid `let`, `const`, arrow functions).
- No build tools required; the library should be understandable and editable by hand.
- Add clear inline comments when changing behavior or public APIs.
- Preserve existing API semantics (the `define` signatures, `<HTTP>` handling, `.sync()` behavior).

---

## Advanced Notes (for implementers / hackers)

- The loader maintains two primary registries:  
  - **Distributor records map** for remote file state (`element`, `extension`, `loaded`, `noted`)  
  - **Module bundles map** for locally defined module collections (each bundle exposes `extract()`)
- Remote JS files are injected as `<script type="text/javascript" src="...">`.  
  CSS is injected using `<link rel="stylesheet" href="...">`.
- When a remote module is requested with a module name, the loader ties a network record to the module id and waits (via `.sync()`) for the remote `define()` to populate the module bundle.
- Built-ins available inside factory functions: `require` (scoped), `exports`, `module`.

---

## Contributing / Workflow

1. Fork the repository.
2. Edit `amd.js` and add tests or examples in the demo folder.
3. Keep the code ES5-friendly and documented.
4. Update `amd.min.js` (minified) for production releases.
5. Submit a pull request describing the change and why it’s safe.

---

## Distribution Files

| File       | Description                               |
| ---------- | ----------------------------------------- |
| amd.js     | Development version (with comments)       |
| amd.min.js | Minified production version (no comments) |

---

## License

MIT © [dimaspandu](https://github.com/dimaspandu)
