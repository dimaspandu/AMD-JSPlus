# Microfrontends Demo (AMDJSPlus + ESM)

This is a demo project showcasing **Microfrontends** using a hybrid approach:  
- **AMDJSPlus** as a minimal module loader and build orchestrator  
- **ESM (ECMAScript Modules)** for writing service code in a modern, modular style  

Each microfrontend (Products, Cart, Recommendations, and Shell) runs as an independent service with its own build and start configuration. The **Shell** orchestrates the integration.

---

## Live Demos

- Products Service: [https://amdmicrofrontendsproducts.netlify.app](https://amdmicrofrontendsproducts.netlify.app)  
- Cart Service: [https://amdmicrofrontendscart.netlify.app](https://amdmicrofrontendscart.netlify.app)  
- Recommendations Service: [https://amdmicrofrontendsrecommendations.netlify.app](https://amdmicrofrontendsrecommendations.netlify.app)  
- Static Orchestration (client-side): [https://amdmicrofrontends.netlify.app/](https://amdmicrofrontends.netlify.app/)

---

## Live Demos Usage

- Browse products on the homepage.
- Add products to the cart and proceed to checkout.
- To try the **recommendations service** live, open the **browser console** and run:
  ```js
  testDummyRecommendations()
  ```
- To try the **cart service** with dummy data, open the **browser console** and run:
  ```js
  addDummyData()
  ```

---

## Project Structure

```
examples/demo-microfrontends/
├── cart
│   ├── dist
│   └── src
│       ├── models
│       ├── resources
│       ├── utils
│       ├── amd.min.js
│       ├── app.css
│       ├── favicon.ico
│       ├── index.css
│       ├── index.html
│       └── cart-app.js
│   ├── config.json
│   ├── run.build.js
│   ├── run.bundle.js
│   └── run.start.js
├── products
│   ├── dist
│   └── src
│       ├── models
│       ├── resources
│       ├── utils
│       ├── amd.min.js
│       ├── app.css
│       ├── favicon.ico
│       ├── index.css
│       ├── index.html
│       └── products-app.js
│   ├── config.json
│   ├── run.build.js
│   ├── run.bundle.js
│   └── run.start.js
├── recommendations
│   ├── dist
│   └── src
│       ├── resources
│       ├── utils
│       └── recommendations-app.js
│   ├── config.json
│   ├── run.build.js
│   ├── run.bundle.js
│   └── run.start.js
├── shell
│   ├── dist
│   └── src
│       ├── resources
│       ├── utils
│       ├── index.html
│       └── shell-app.js
│   ├── config.json
│   ├── run.build.js
│   ├── run.bundle.js
│   └── run.start.js
└── README.md
```

### Notes
- Each service (`products`, `cart`, `recommendations`, `shell`) follows a similar structure:
  - `src/` → contains source code written in **ESM**  
  - `dist/` → build output (bundled files)  
  - `config.json` → service configuration (entry file, port, namespace, etc.)  
  - `run.build.js` → build/bundle script  
  - `run.start.js` → start dev server script  
  - `run.bundle.js` → optional, runs the bundle directly  
- The project uses a **boilerplate from AMDJSPlus**, but services are developed with modern **ESM** for better interoperability.  
- Each service can run standalone, but the **Shell** is responsible for orchestrating multiple microfrontends.  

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

### Build Mode
To build a service:

```bash
cd examples/demo-microfrontends/products
node run.build.js
```

The output will be placed in the `dist/` directory.

### Serve Mode
Navigate into any service folder and start it:

```bash
cd examples/demo-microfrontends/products
node run.start.js
```

Do the same for `cart`, `recommendations`, and `shell`.  
Each will start on a different port (as defined in `config.json`).

### Orchestrating with Shell
Once all services are running, open the **Shell** service in your browser.  
It will dynamically load the other microfrontends and render them inside the shell UI.

---

## Tech Stack
- **AMDJSPlus** – lightweight AMD-style module loader  
- **Custom Builder** – minimal bundler/compiler for AMDJSPlus  
- **ESM** – modern JavaScript module syntax  
- **Vanilla JS + CSS** – no frameworks, just modular frontend architecture  

---

## Service Communication

- Products exposes `getAllProducts` remotely via `rpc.js`.  
  Other services (for example, Cart and Recommendations) can call this procedure.  

- Cart exposes `addToCart` and also makes remote calls to:  
  - Products service (`getAllProducts`)  
  - Recommendations service (`updateRecommendations`)  

- Recommendations exposes two remote modules:  
  - `updateRecommendations` (updates recommendation list based on product added to Cart)  
  - `resetRecommendations` (resets the recommendation box)

---

## Example: Remote Calls

Products → Cart (Add to Cart):
```js
// --- Remote "Add to Cart" call ---
export default function $addToCart(product) {
  import("http://localhost:4002/resources/rpc.js")
    .namespace("&/cart-service/resources/rpc.js")
    .then(({ addToCart }) => {
      addToCart(product);
      showSnackbar(`Added "${product.name}" to cart!`, "success");
    })
    .catch(() => {
      showSnackbar(`Failed to add "${product.name}" to cart`, "error");
    });
}
```

Cart → Recommendations (Update Recommendations):
```js
// --- Remote "Update Recommendations" call ---
function $updateRecommendations(product) {
  import("http://localhost:4003/resources/rpc.js")
    .namespace("&/recommendations-service/resources/rpc.js")
    .then(({ updateRecommendations }) => updateRecommendations(product));
}
```

---

## Config Example

Each service contains a `config.json` file to define entry point, output directory, host, and port.

```json
{
  "copyDirs": [],
  "copyFiles": [
    "src/favicon.ico",
    "src/amd.min.js",
    "src/index.css",
    "src/index.html"
  ],
  "entryFile": "src/products-app.js",
  "outputDirectory": "dist",
  "namespace": "&/products-service",
  "port": 4001,
  "host": "http://localhost:4001"
}
```

---

## Shell Architecture

The **Shell** acts as a composition layer that integrates multiple micro frontends (Products, Cart, and Recommendations) into a single HTML page.  

### How it works

1. **HTML Template (`index.html`)**  
   The shell defines placeholders for each micro frontend:  

   ```html
   <main>
     <section id="products"><!--PRODUCTS--></section>
     <section id="cart"><!--CART--></section>
     <section id="recommendations"><!--RECOMMENDATIONS--></section>
   </main>
   ```

   These comments (`<!--PRODUCTS-->`, `<!--CART-->`, `<!--RECOMMENDATIONS-->`) act as markers where the server will inject content from remote services.

2. **Server Composition (`index.js`)**  
   The shell runs a Node.js server on **port 7778**.  
   - It fetches HTML fragments from the following services:  
     - `http://localhost:4001` → Products  
     - `http://localhost:4002` → Cart  
     - `http://localhost:4003` → Recommendations  
   - If a service is not available, a **fallback placeholder** is rendered instead:  
     ```html
     <div style="color:#b00;font-style:italic;">Cart service unavailable</div>
     ```
   - The fetched fragments are extracted from their `<body>` tags and injected into the placeholders in `index.html`.  
   - The final composed HTML is **minified** before being sent to the browser.

3. **Static Assets**  
   Other files (e.g. `index.css`, `app.js`) are served directly by the shell if requested.

4. **Flow Summary**  
   ```
   Browser Request → Shell (index.js) → Fetch from services → Compose → Inject into index.html → Response
   ```

### Live Testing

- Run the shell:
  ```bash
  cd examples/demo-microfrontends/shell
  node run.build.js && node run.start.js
  ```
- Open in browser:
  ```
  http://localhost:7779
  ```
- If all services are running, you will see products, cart, and recommendations embedded in the shell layout.
- If a service is down, a placeholder message will appear instead.

---

## Contributing

1. Fork this repository  
2. Create a feature branch (`git checkout -b feature/my-feature`)  
3. Commit your changes (`git commit -m 'Add some feature'`)  
4. Push to the branch (`git push origin feature/my-feature`)  
5. Open a Pull Request  

---

## License

MIT © [dimaspandu](https://github.com/dimaspandu)

