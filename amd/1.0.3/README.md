# JS+ AMD Test Project

This is a small test project demonstrating **JS+ AMD module system** using `amd.js`.\
It includes examples of local modules, dynamic remote module loading, module caching, and sequential execution.

---

## Project Structure

```
/project-root
│
├─ index.html        # Main test HTML file
├─ amd.js            # JS+ AMD library
├─ /test/
│   ├─ remote.js     # Simulated remote module(s)
│   ├─ literally-remote.js
│   ├─ any.js        # Side-effect module
│   ├─ script.js     # Module with exports and side effects
│   └─ style.css     # Optional CSS file for testing
```

---

## Modules in `index.html`

### 1. `&/config`

- Exports configuration values (`lock` and `host`).
- Dynamically detects `host` based on current URL.
- Used by remote modules for constructing URLs.

### 2. `hello`

- Simple function returning `"Hello World"`.

### 3. `greeter`

- Depends on `"hello"`.
- Logs `"Hello World, <name>!"` to the console.

### 4. `greetui`

- Depends on `"hello"`.
- Exports a function `tweakTheMessage()` that updates the `<h1>` text with `"Hello World!"`.

### 5. `jss`

- Adds inline CSS styles.
- Demonstrates multiple definitions of the same module ID; JS+ AMD returns the first defined instance.

### 6. `&/test/remote.js` and `&/test/literally-remote.js`

- Simulated remote modules with a `called` flag and `render()` function.
- Highlights **module ID vs file path**: same file, different IDs → separate module instances.

### 7. Sequential module loading

```js
loadCSS.sync([loadAny, loadScript], callback)
```

- Demonstrates running modules in sequence.
- `loadAny` logs a simple message.
- `loadScript` executes a function (`burden()`) and exports a secret message.

### 8. External remote module

```js
require("https://amdmicrofrontends.netlify.app/service.js/<HTTP>/&/service")
  .sync(({ GET }) => GET());
```

- Loads a module from a completely different domain.
- Executes callback using its exported functions.

---

## How to Run

You can run this project locally using **Live Server** or any local HTTP server.

### Option 1: Using Live Server in VSCode

1. Install [Live Server extension](https://marketplace.visualstudio.com/items?itemName=ritwickdey.LiveServer).
2. Open the project folder in VSCode.
3. Right-click `index.html` → `Open with Live Server`.
4. The project will open in your default browser.
5. Open the browser console (`F12`) to see logs and module execution.

### Option 2: Using Python HTTP Server

1. Open a terminal in your project root.
2. Run:
   - Python 3.x:
     ```bash
     python -m http.server 5500
     ```
3. Open browser and navigate to `http://localhost:5500/index.html`.
4. Check console logs for module outputs.

---

## Key Concepts Demonstrated

1. **AMD module definition** (`define`).
2. **Module dependencies** and automatic injection.
3. **Side effects vs exports**.
4. **Dynamic remote loading** with `sync()` callback.
5. **Module caching by module ID**, even when pointing to the same file.
6. **Sequential execution of modules** using `sync([deps], callback)`.

---

## Notes

- `called` flag in remote modules is manually updated in HTML after `require()`.
- Multiple modules can define the same ID (`jss` example); JS+ AMD will return the first one by default.
- Remote modules can be loaded via HTTP or absolute URLs.
- This project is designed for testing and demonstration; no production-sensitive code.

---

## License

MIT License

