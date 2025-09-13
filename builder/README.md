# AMD JSPlus – Builder / Compiler / Bundler

This folder contains the **builder/compiler/bundler** for AMD JSPlus, designed to process, bundle, and serve AMD modules for both basic and advanced use cases.

The builder allows you to:

* Compile AMD JSPlus modules into a single bundle.
* Serve modules via a development/live server (ESM/native modules supported).
* Run small demos or advanced boilerplate projects with minimal setup.

---

## Folder Structure

```
builder/
├─ test/
│  ├─ basic/                  # Basic test/demo using AMDJSPlus
│  │  ├─ dist/                # Generated output bundle
│  │  ├─ src/                 # Source code for basic test
│     │  └─ index.js          # Live Server loader
│     │  └─ ...               # The rest of the files
│  │  ├─ amd.min.js           # AMD loader
│  │  ├─ run.bundle.js        # Build script for basic test
│  │  └─ test.html            # Test HTML to load the bundle
│  └─ boilerplate/            # Advanced boilerplate demo
│     ├─ dist/                # Generated bundle
│     ├─ src/                 # Source code (ESM/native modules supported)
│     │  └─ amd.min.js        # AMD loader
│     │  └─ index.html        # Index HTML to load the bundle
│     │  └─ index.js          # Production loader
│     │  └─ index.native.js   # Live Server loader
│     │  └─ ...               # The rest of the files
│     ├─ config.json          # Build configuration
│     ├─ run.build.js         # Build script
│     ├─ run.bundle.js        # Optional bundling script
│     └─ run.start.js         # Start local server for demo
├─ utils/                     # Utility scripts for the builder
└─ index.js                   # Entry point / main builder logic
```

---

## Getting Started

### 1. Basic Test

This is a minimal example to verify that the builder works:

```bash
cd builder/test/basic
node run.bundle.js
```

* This generates `dist/index.js`.
* Open `test.html` using a live server (e.g., VSCode Live Server at [http://127.0.0.1:5500/builder/test/basic/test.html](http://127.0.0.1:5500/builder/test/basic/test.html)).
* The bundle automatically runs, so your entry code executes immediately.

**Example HTML (test.html)**

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>AMD-JSPlus Builder Basic Demo</title>
  <script src="./amd.min.js"></script>
</head>
<body>
  <figure id="logo"></figure>
  <h1>AMD-JSPlus Builder Basic Demo</h1>
  <p>Open the browser console to see the output of the Built code.</p>

  <!-- Main bundle script -->
  <script src="./dist/index.js"></script>

  <script>
    // Example: if your entry.js exports something
    // you can call it like this:
    // const app = require(0);
    // console.log(app);

    // Since the bundler automatically runs require(0),
    // all your entry code should execute automatically
    console.log("Built index.js loaded successfully!");
  </script>
</body>
</html>
```

---

### 2. Boilerplate Demo (Advanced)

This demo supports ES modules and more advanced setups.

#### Option A: Native/ESM Mode

```bash
cd builder/test/boilerplate/src
# Run live server directly on index.html
```

* Uses native browser ESM support (`index.native.js`).
* No AMD bundling required in development mode.

#### Option B: Bundled/Production Mode

```bash
cd builder/test/boilerplate
node run.build.js
node run.start.js
```

or directly from the root:

```bash
node builder/test/boilerplate/run.build.js
node builder/test/boilerplate/run.start.js
```

* Loads AMD loader (`amd.min.js`) first, then `index.js` bundle.
* Served on [http://localhost:4502/](http://localhost:4502/) by default.

**Automatic detection**:
The builder detects whether it's running under Live Server (`127.0.0.1:5500`).

* `Live Server → index.native.js`
* `Production → index.js` (bundled AMDJSPlus)

**Example HTML (index.html) for Boilerplate:**

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>AMD-JSPlus Builder Boilerplate Demo</title>

  <!-- Script to detect mode and load appropriate bundle -->
  <script>
    (function () {
      window.isLiveServer = window.location.hostname === "127.0.0.1" && window.location.port === "5500";
      window.loadAppBundle = function () {
        var script = document.createElement("script");
        script.src = window.isLiveServer ? "./index.native.js" : "./index.js";
        script.type = "module";
        document.body.appendChild(script);
      };
    })();
  </script>

  <!-- Load AMD loader first if not in Live Server mode -->
  <script>
    (function () {
      if (!window.isLiveServer) {
        var amdScript = document.createElement("script");
        amdScript.src = "./amd.min.js";
        amdScript.onload = window.loadAppBundle;
        document.head.appendChild(amdScript);
      }
    })();
  </script>
</head>
<body>
  <figure id="logo"></figure>
  <h1>AMD-JSPlus Builder Boilerplate Demo</h1>
  <p>Open the browser console to see the output of the built code.</p>

  <script>
    (function () {
      if (window.isLiveServer) window.loadAppBundle();
    })();
  </script>
</body>
</html>
```

**Explanation:**

* The HTML detects whether it is served under Live Server (`127.0.0.1:5500`).
* In Live Server mode, it loads `index.native.js` which uses native ES modules.
* In production mode, it first loads `amd.min.js` (AMD loader) and then the bundled `index.js`.
* This allows seamless switching between development and production environments.

---

## Notes

* The builder is zero-dependency and works on plain Node.js.
* `run.bundle.js` and `run.build.js` scripts generate bundled output into `dist/`.
* The boilerplate supports ES module imports while maintaining AMDJSPlus compatibility.
* Use `run.start.js` to serve the built bundle locally for testing.

---

## Recommended Workflow

**Basic Test**

```bash
cd builder/test/basic
node run.bundle.js
# Open test.html with Live Server
```

**Boilerplate**

* Development (ESM/native modules):

```bash
cd builder/test/boilerplate/src
# Open index.html with Live Server
```

* Production (bundled AMDJSPlus):

```bash
cd builder/test/boilerplate
node run.build.js
node run.start.js
```

This setup allows you to quickly switch between development (native ESM) and production (AMDJSPlus bundle) modes.

---

## License

MIT © [dimaspandu](https://github.com/dimaspandu)
