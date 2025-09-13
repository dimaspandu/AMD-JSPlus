// This file demonstrates usage of the custom AMD loader with JS+ style syntax.
// It defines a simple renderer utility, local modules, and shows how to load
// remote modules (including CSS and JavaScript) over HTTP.

// Define a local renderer utility (normally would be its own file)
define("./renderer.js", function(require, exports, module) {
  exports.default = function renderer(selector, content) {
    const element = document.createElement(selector);
    element.innerHTML = content;
    document.body.appendChild(element);
  };
});

// Example: dynamically requiring resources
define(function(require) {
  const { host } = require("*"); // base path (resolved by AMD runtime)
  const testBasePath = host + "/test";
  const renderer = require("./renderer.js").default;

  // Load a remote CSS file (non-blocking, applied to document)
  require(`${testBasePath}/index.css/<HTTP>/`);

  // Load a remote JavaScript file that logs a message
  require("./test/remote/somewhere.js/<HTTP>/");

  // Load a remote service module from another domain and call its methods
  require("https://amdmicrofrontends.netlify.app/service.js/<HTTP>/").sync(({ GET, POST }) => {
    GET();
    POST("Agus Sepiroth");
  });
  
  // Attempt to load a remote module from the Node.js backend at port 7777.
  // Since the HTML file is served from Live Server (http://127.0.0.1:5500),
  // the first request will fail if the backend is not yet running.
  //
  // The loader will then retry once after 5000 ms (5 seconds).
  // When the backend is up (`node server.js`), the module is returned
  // and its exported "message" property is rendered into the DOM.

  require("http://localhost:7777/test/remote/actually-exists.js/<HTTP>/")
    .sync(function ({ message }) {
      // The callback receives the module exports as an object.
      // Destructure the "message" field and render it as a <p> element.
      renderer("p", message);
    })
    .retry(1, 5000); 
    // Retry once after 5 seconds if the first attempt fails.
  
  // Attempt to load a non-existing module to demonstrate retry/fallback
  let retryCount = 0;
  require(testBasePath + "/test/remote/never-exists.js/<HTTP>/")
    .sync(function (something) {
      renderer("p", something);
    })
    .retry(3)  // retry 3 times if it fails
    .fall(function () {
      retryCount++;
      if (retryCount === 3) {
        // After all retries fail, fallback is executed
        renderer("p", `[${host}/test/remote/never-exists.js]: Failed to load.`);
      }
    });
});

// Define a greetings module
define("./greetings.js", function(require, exports, module) {
  exports.message = "Hello, World!";
});

// Consume greetings module
define(function(require) {
  const { message } = require("./greetings.js");
  const renderer = require("./renderer.js").default;
  renderer("h2", message);
});

// Load remote greetings module over HTTP
define(function(require) {
  const renderer = require("./renderer.js").default;
  require("./test/remote/greetings.js/<HTTP>/").sync(({ message }) => {
    renderer("p", message);
  });
});

// Sequential loading: either Promise.all or AMD sync syntax
define(function(require) {
  const renderer = require("./renderer.js").default;
  const usePromise = true;

  if (usePromise) {
    // Load multiple resources in parallel with Promise.all
    Promise.all([
      require("./test/remote/sequential/first.js/<HTTP>/"),
      require("./test/remote/sequential/second.js/<HTTP>/"),
      require("./test/remote/sequential/second.css/<HTTP>/"),
      require("./test/remote/sequential/third.js/<HTTP>/"),
      require("./test/remote/sequential/fourth.js/<HTTP>/"),
      require("./test/remote/sequential/fourth-nothing.js/<HTTP>/"),
      require("./test/remote/sequential/fifth.js/<HTTP>/")
    ])
    .then(([
      { message: firstMessage },
      { message: secondMessage },
      , // skip CSS
      { message: thirdMessage },
      { message: fourthMessage },
      , // skip "nothing" module
      { message: fifthMessage }
    ]) => {
      // Render messages in order
      renderer("p", firstMessage);
      renderer("p", secondMessage);
      renderer("p", thirdMessage);
      renderer("p", fourthMessage);
      renderer("p", fifthMessage);
    })
    .catch(err => {
      console.error("Failed to load sequence:", err);
    });
  } else {
    // Older style: AMD sync chaining
    require("./test/remote/sequential/first.js/<HTTP>/").sync([
      require("./test/remote/sequential/second.js/<HTTP>/"),
      require("./test/remote/sequential/second.css/<HTTP>/"),
      require("./test/remote/sequential/third.js/<HTTP>/"),
      require("./test/remote/sequential/fourth.js/<HTTP>/"),
      require("./test/remote/sequential/fourth-nothing.js/<HTTP>/"),
      require("./test/remote/sequential/fifth.js/<HTTP>/"),
    ], (
      { message: firstMessage },
      { message: secondMessage },
      { message: thirdMessage },
      { message: fourthMessage },
      { message: fifthMessage }
    ) => {
      renderer("p", firstMessage);
      renderer("p", secondMessage);
      renderer("p", thirdMessage);
      renderer("p", fourthMessage);
      renderer("p", fifthMessage);
    });
  }
});
