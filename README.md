# JS+ (AMD) – Minimal AMD Module Loader

A lightweight, zero-dependency AMD (Asynchronous Module Definition) implementation built for simplicity and flexibility.  
Runs directly in browsers (no ES6 module support required) and is designed for small projects that refuse to become an ecosystem of transitive dependencies.  

This is a legacy project that has been revived and improved.  
Originally built as a lightweight **AMD-style module loader**, it is still used in some of my personal projects.  
The new version now comes with a **builder/compiler/bundler engine** that uses AMDJSPlus at its core. 

Inspired by the AMD spec ([amdjs/AMD.md](https://github.com/amdjs/amdjs-api/blob/master/AMD.md)) and extended for hybrid usage with remote modules and assets — while keeping the implementation small and readable.

The goals are:  
- To inspire developers who still enjoy working with **vanillaJS**.    
- To be easily adopted or customized for project-specific needs.

> **Note:** This project has been modernized and extended with advanced demos:  
> - [The latest engine (amd/1.1.0)](./amd/1.1.0)  
> - [The builder/compiler/bundler machine](./builder)
> - [Demo Blog Advanced (SPA with Builder)](./examples/demo-blog-advanced)  
> - [Demo Microfrontends](./examples/demo-microfrontends)  
>   
> You can also try the live demos here:  
> - Blog: [https://amdblog.netlify.app/](https://amdblog.netlify.app/)  
> - Products Service: [https://amdmicrofrontendsproducts.netlify.app](https://amdmicrofrontendsproducts.netlify.app)  
> - Cart Service: [https://amdmicrofrontendscart.netlify.app](https://amdmicrofrontendscart.netlify.app)  
> - Recommendations Service: [https://amdmicrofrontendsrecommendations.netlify.app](https://amdmicrofrontendsrecommendations.netlify.app)  
> - Static Orchestration: [https://amdmicrofrontends.netlify.app/](https://amdmicrofrontends.netlify.app/) 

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

> **Note:**  
> `/<HTTP>/` in the `require()` string signals a remote file.  
> If a module name follows (e.g., `file.js/<HTTP>/moduleId`), the loader will wait for that module to be defined in the remote script.  
> If no moduleId is provided (e.g., `.../file.css/<HTTP>/`), the file is loaded for side effects only.

---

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

## Folder Navigation

- [amd/1.0.3](./amd/1.0.3)
- [amd/1.0.4](./amd/1.0.4)
- [amd/1.0.5](./amd/1.0.5)
- [amd/1.0.6](./amd/1.0.6)
- [amd/1.1.0](./amd/1.1.0)
- [examples/demo-blog](./examples/demo-blog)  
- [examples/demo-blog-advanced](./examples/demo-blog-advanced)  
- [examples/demo-microfrontends](./examples/demo-microfrontends)

---

## Live Demo (Blog)

You can access the live demo here: [https://amdblog.netlify.app/](https://amdblog.netlify.app/)

---

## Live Demos (Microfrontends)

- Products Service: [https://amdmicrofrontendsproducts.netlify.app](https://amdmicrofrontendsproducts.netlify.app)  
- Cart Service: [https://amdmicrofrontendscart.netlify.app](https://amdmicrofrontendscart.netlify.app)  
- Recommendations Service: [https://amdmicrofrontendsrecommendations.netlify.app](https://amdmicrofrontendsrecommendations.netlify.app)  
- Static Orchestration (client-side): [https://amdmicrofrontends.netlify.app/](https://amdmicrofrontends.netlify.app/)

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
