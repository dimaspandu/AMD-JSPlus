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
- Tiny footprint, zero external dependencies, ES5-compatible
- Works in modern and legacy browsers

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
> The remote file must call `define("secretMessage", ...)` inside itself so the loader can extract it.

### 5. Load an external CSS file (non-blocking)
```js
define(function(require) {
  require("https://example.com/demo/cdn/style.css/<HTTP>/");
});
// This just injects a <link> and does not block execution
```

> **Note:**  
> `/<HTTP>/` in the `require()` string signals a remote file.  
> If a module name follows (e.g., `file.js/<HTTP>/moduleId`), the loader will wait for that module to be defined in the remote script.  
> If no moduleId is provided (e.g., `.../file.css/<HTTP>/`), the file is loaded for side effects only.

---

## How It Works

### 1. Frontend (`test.html`)
- Uses `amd.js` to enable AMD-style `define()` and `require()` in the browser.
- Loads a secure module from `http://localhost:7777/remote/secure-module.js` using a POST-based require call.
- After loading, it displays the module’s `secretMessage` in the DOM.

### 2. Backend (`server.js`)
- A simple Node.js HTTP server listening on port `7777`.
- Serves static files (`.html`, `.js`) via GET.
- Responds to POST requests at `/remote/secure-module.js` with AMD module code.
- Validates the request origin (`http://127.0.0.1:5500`) using CORS headers.

## Prerequisites

- Node.js installed
- Live Server (or equivalent) extension in VS Code or any static server to serve `test.html`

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

### 3. Fallback Behavior

- If server is running → The module is fetched via POST and executed.

- If server is NOT running or request fails →

- The .fall(handler) function is executed.

- If the handler returns an object, it replaces the failed module.

- If the handler returns nothing, it just runs as a side effect, and the system may retry.

This ensures that sequential dependencies do not block execution if one module fails.

### Expected Output

Once the page loads:

- The secure-module.js will be fetched via POST from port 7777.

- The secretMessage will be rendered inside the div with an id is `output`.

### Security Features

- CORS validation only allows origin from http://127.0.0.1:5500.

- The module is only served via POST (not GET).

- Supports preflight requests via OPTIONS.

### Support

If you encounter issues or want to extend this setup, feel free to open an issue or contribute.

## Module Resolution Notes

- Local modules defined with `define(id, ...)` are cached and returned by `require(id)`.
- Remote requests use a `ModuleDistributionNetwork` to inject `<script>` or `<link>` elements and to wait for module definitions.
- A remote JS file must contain `define("moduleId", ...)` to be extractable via `require("url/<HTTP>/moduleId")`.
- Loading a file without a module name (e.g., CSS) is non-blocking.
- Circular dependencies are not fully handled — avoid or refactor such cases.
- The loader attempts retries on failed network loads (config: up to 99 retries).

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
- Retry mechanism (`redownloadPhase`) is used for resilience on flaky networks.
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
