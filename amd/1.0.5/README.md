# AMD Module Test with Secure Loader (via POST)

This project demonstrates how to use an AMD-style module system (`amd.js`) to dynamically and securely load JavaScript modules via a POST request using a custom server.

## Project Structure

1.0.5/


├── amd.js # AMD module loader (JSPlus-style)


├── server.js # Custom Node.js server to serve module via POST


└── test.html # HTML file for testing AMD secure module loading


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