/**
 * @license JS+ (AMD) v1.0.5 - Added <HTTPS> support
 * Refactored for readability
 *
 * Features:
 * - Supports local define(...) modules
 * - Supports remote <HTTP> loading using <script>/<link> injection
 * - Supports remote <HTTPS> loading using POST + eval (secure execution)
 * - .sync([...], callback) provides ordered loading of dependencies
 */

(function (global) {
  "use strict";

  /**
   * Storage for remote resource records and local module instances.
   * distributorRecords: keyed by registrySource (URL), value => { element, extension, loaded, noted }
   * moduleBundles: keyed by moduleId (string), value => Bundler instance (has extract())
   */
  var distributorRecords = {};
  var moduleBundles = {};

  // --- Utilities and small helpers ------------------------------------------------

  var toString = Object.prototype.toString;

  function isArray(x) {
    return toString.call(x) === "[object Array]";
  }

  function isFunction(x) {
    return typeof x === "function";
  }

  function isObject(x) {
    return x != null && typeof x === "object";
  }

  function makeIdentifierFlag(name) {
    // small helper to avoid cryptic literals in record objects
    return name;
  }

  function appendToHead(el) {
    (document.head || document.getElementsByTagName("head")[0]).appendChild(el);
  }

  function resolveNetwork(depString) {
    // detect whether it's HTTP or HTTPS marker
    var markerMatch = depString.match(/\/<(HTTP|HTTPS)>\/(.*)/);
    if (!markerMatch) {
      return null;
    }

    var protocol = markerMatch[1];           // "HTTP" or "HTTPS"
    var moduleIdPart = markerMatch[2] || ""; // part after the marker
    var seg = depString.split("/<" + protocol + ">/");
    var modulePath = seg[0];

    // ensure .js extension if not already present
    var registrySource = /\./.test(modulePath) ? modulePath : (modulePath + ".js");

    // choose constructor depending on protocol
    var network;
    if (protocol === "HTTPS") {
      network = new SecureModuleNetwork(registrySource);
    } else {
      network = new ModuleNetwork(registrySource);
    }

    // return either file or specific module
    if (moduleIdPart.length > 0) {
      return network.term(moduleIdPart, moduleIdPart);
    } else {
      return network;
    }
  }

  var RECORD_ELEMENT = makeIdentifierFlag("element");
  var RECORD_EXTENSION = makeIdentifierFlag("extension");
  var RECORD_LOADED = makeIdentifierFlag("loaded");
  var RECORD_NOTED = makeIdentifierFlag("noted");

  // --- Remote loader for standard <HTTP> files -------------------------------

  /**
   * ModuleNetwork handles loading a remote JS or CSS file via <script>/<link>.
   * Supports optional extraction of a module ID from a loaded JS file.
   *
   * @param {string} registryUrl  the URL to load (with extension .js or .css)
   */
  function ModuleNetwork(registryUrl) {
    this.identifier = "ModuleNetwork";

    // track which module id and collection name to extract from the loaded file
    var track = {
      moduleId: null,
      collectionName: null
    };

    // If we haven't recorded this remote URL before, create a record and start loading
    if (!distributorRecords[registryUrl]) {
      var extension = (registryUrl.split(".").pop() || "").toLowerCase();
      distributorRecords[registryUrl] = {};
      distributorRecords[registryUrl][RECORD_ELEMENT] = null;
      distributorRecords[registryUrl][RECORD_EXTENSION] = extension;
      distributorRecords[registryUrl][RECORD_LOADED] = false;
      distributorRecords[registryUrl][RECORD_NOTED] = false;

      // start loading the resource immediately
      openRemote();
    }

    // PATCHED: store fallback handler and retry count
    var fallbackHandler = null;
    var fallbackExtract = null;
    var maxRetries = 0;
    var retryTimeout = 0;
    var retryCount = 0;

    // Configure retry mechanism
    this.retry = function(max, timeout) {
      maxRetries = (typeof max === "number" && max > 0) ? max : 1;
      retryTimeout = (typeof timeout === "number" && timeout > 0) ? timeout : 0;
      return this;
    };

    /**
     * Provide a fallback function to run on failure.
     * The function will be called before each retry attempt.
     * @param {Function} fn
     */
    this.fall = function(fn) {
      if (isFunction(fn)) {
        fallbackHandler = fn;
      }
      return this;
    };

    /**
     * Load remote resource via <script> or <link> element.
     * Handles retry logic on failure.
     */
    function openRemote() {
      var ext = distributorRecords[registryUrl][RECORD_EXTENSION];
      var el = document.createElement(ext === "css" ? "link" : "script");

      // append into head so browser will load it
      appendToHead(el);
      distributorRecords[registryUrl][RECORD_ELEMENT] = el;

      // success handler
      el.onload = function () {
        distributorRecords[registryUrl][RECORD_LOADED] = true;
        distributorRecords[registryUrl][RECORD_NOTED] = true;
      };

      // PATCHED: custom error handling instead of retry loop
      el.onerror = function () {
        distributorRecords[registryUrl][RECORD_LOADED] = false;
        distributorRecords[registryUrl][RECORD_NOTED] = true;

        // Call custom fallback handler if provided
        if (isFunction(fallbackHandler)) {
          fallbackExtract = fallbackHandler(function skip() {
            distributorRecords[registryUrl][RECORD_LOADED] = true;
            distributorRecords[registryUrl][RECORD_NOTED] = true;
          });
        } else {
          console.error("ModuleNetwork failed to load:", registryUrl);
        }

        // Retry if still within limit
        if (retryCount < maxRetries) {
          retryCount += 1;

          setTimeout(function () {
            // Clean up the failed element
            if (el.parentNode) {
              try { el.parentNode.removeChild(el); } catch (e) {}
            }

            openRemote(); // Retry the request
          }, retryTimeout);
        } else {
          console.warn("Max retries reached (" + maxRetries + "). Giving up:", registryUrl);
        }
      };

      // set attributes according to type
      if (ext === "css") {
        el.rel = "stylesheet";
        el.type = "text/css";
        el.href = registryUrl;
      } else {
        // unknown extension - still try as script
        el.type = "text/javascript";
        el.src = registryUrl;
      }
    }

    /**
     * getExtractedCollection: if remote file is JS and we have a tracked module,
     * return the requested module object from moduleBundles.
     */
    function getExtractedCollection() {
      var isJs = distributorRecords[registryUrl][RECORD_EXTENSION] === "js";
      if (isJs) {
        if (track.moduleId && track.collectionName) {
          var bundle = moduleBundles[track.moduleId];
          if (bundle && bundle.extract) {
            var coll = bundle.extract();
            return coll[track.collectionName];
          }
        }
      }
      return undefined;
    }

    /**
     * term(moduleId, collectionName)
     * - store which module id and which property in the module bundle to extract
     */
    this.term = function (moduleId, collectionName) {
      track.moduleId = moduleId;
      track.collectionName = collectionName;
      return this;
    };

    /**
     * sync(dependencies, callback) OR sync(callback)
     *
     * Two modes:
     *  - If dependencies array is provided, ensure each dependency (which can be
     *    ModuleNetwork instances or local modules) resolves in order, then call callback.
     *  - If no dependencies and callback is function: call callback when this remote resource
     *    is ready (or immediately if already loaded).
     */
    this.sync = function (maybeDeps, maybeCb) {
      var deps = isArray(maybeDeps) ? maybeDeps : [];
      var callback = (deps.length === 0 && isFunction(maybeDeps)) ? maybeDeps : maybeCb;

      // If there are dependencies to resolve, do them in order.
      if (deps.length > 0) {
        // ensure current ModuleNetwork is first dependency
        // we want the current ModuleNetwork as first element (it signals ordering)
        deps.unshift(this);
        var idx = 0;
        var resolvedArgs = [];

        // iterative instead of deeply nested recursion for clarity
        function next() {
          if (idx >= deps.length) {
            // all dependencies resolved
            if (isFunction(callback)) {
              callback.apply(null, resolvedArgs);
            }
            return;
          }
          var current = deps[idx];
          var isNetworkObject = isObject(current) && isFunction(current.sync);
          if (isNetworkObject) {
            // ask the ModuleNetwork to resolve itself
            current.sync(function (collection) {
              if (collection !== undefined) {
                // collection might be an object with an 'identifier' field meaning default exports
                var isEmptyExports = (
                  collection.identifier === "exports" && 
                  Object.keys(collection).length === 1
                );
                if (!isEmptyExports) {
                  resolvedArgs.push(collection);
                }
              }
              idx += 1;
              next();
            });
          } else {
            // invalid dependency type → treated as error
            console.warn("Uncaught ArgumentsTypeError: Unsync - expected ModuleNetwork");
            idx += 1;
            next();
          }
        }

        // start resolving
        next();
      } else {
        // No sub-dependencies: just make sure the remote resource is loaded, then run callback with extracted collection (if any)
        var loaded = distributorRecords[registryUrl][RECORD_LOADED];
        var noted = distributorRecords[registryUrl][RECORD_NOTED];

        if (loaded && noted) {
          if (isFunction(callback)) {
            callback(getExtractedCollection());
          }
        } else {
          // add event listener to element so we can call callback once loaded
          var el = distributorRecords[registryUrl][RECORD_ELEMENT];
          if (el && el.addEventListener) {
            el.addEventListener("load", function () {
              if (isFunction(callback)) {
                callback(getExtractedCollection());
              }
            });
          } else {
            // Unexpected state: wait asynchronously until noted is available.
            // Use a safe polling mechanism with small delay to avoid busy-loop.
            var awaiting;
            var check = function() {
              if (distributorRecords[registryUrl][RECORD_NOTED]) {
                if (awaiting) {
                  clearTimeout(awaiting);
                }
                if (isFunction(callback)) {
                  var collection = getExtractedCollection();
                  if (collection) {
                    callback(collection);
                  } else if (fallbackExtract) {
                    callback(fallbackExtract);
                  }
                }
              } else {
                // retry after small delay
                awaiting = setTimeout(check, 10);
              }
            };
            // initial call
            awaiting = setTimeout(check, 10);
          }
        }
      }

      return this;
    };

    // freeze the instance to communicate immutability intent
    try { Object.freeze(this); } catch(e) {}
  }

  // --- Secure loader for <HTTPS> files using POST + eval ---------------------

  /**
   * SecureModuleNetwork loads JS or CSS securely via POST.
   * - JS files are evaluated using eval().
   * - CSS files are inserted into a <style> element with fetched content.
   * - Supports optional extraction of a module ID for JS modules.
   */
  function SecureModuleNetwork(registryUrl) {
    this.identifier = "SecureModuleNetwork";

    // Track information about the requested module
    var track = {
      moduleId: null,
      collectionName: null
    };

    // Get file extension from the URL (e.g., "js" or "css")
    var ext = (registryUrl.split(".").pop() || "").toLowerCase();

    // Retry & fallback settings
    var fallbackHandler = null;
    var fallbackExtract = null;
    var maxRetries = 0;
    var retryTimeout = 0;
    var retryCount = 0;

    // Configure retry mechanism
    this.retry = function(max, timeout) {
      maxRetries = (typeof max === "number" && max > 0) ? max : 1;
      retryTimeout = (typeof timeout === "number" && timeout > 0) ? timeout : 0;
      return this;
    };

    // Configure fallback handler (called when loading fails)
    this.fall = function(fn) {
      if (isFunction(fn)) {
        fallbackHandler = fn;
      }
      return this;
    };

    // Initialize distributor record for the given URL if not already cached
    if (!distributorRecords[registryUrl]) {
      distributorRecords[registryUrl] = {};
      distributorRecords[registryUrl][RECORD_ELEMENT] = null;
      distributorRecords[registryUrl][RECORD_EXTENSION] = ext;
      distributorRecords[registryUrl][RECORD_LOADED] = false;
      distributorRecords[registryUrl][RECORD_NOTED] = false;

      // Start remote loading
      openRemote();
    }

    function openRemote() {
      // If fetch API is available, use it; otherwise fallback to XHR / ActiveX
      if (typeof window.fetch === "function") {
        distributorRecords[registryUrl][RECORD_ELEMENT] = {
          type: "fetch",
          loader: window.fetch(registryUrl, { method: "POST" })
        };
        distributorRecords[registryUrl][RECORD_ELEMENT].loader
          .then(function(r) { return r.text(); })
          .then(processResponse)
          .catch(onError);
      } else {
        // Legacy fallback: XMLHttpRequest or ActiveX (for IE)
        var xhr = null;
        try { xhr = new XMLHttpRequest(); } catch(e) {
          try { xhr = new ActiveXObject("Microsoft.XMLHTTP"); } catch(e2) {}
        }
        if (!xhr) {
          onError();
          return;
        }

        distributorRecords[registryUrl][RECORD_ELEMENT] = { type: "xhr", loader: xhr };
        xhr.open("POST", registryUrl, true);
        xhr.onreadystatechange = function() {
          if (xhr.readyState === 4) {
            if (xhr.status >= 200 && xhr.status < 300) {
              processResponse(xhr.responseText);
            } else {
              onError();
            }
          }
        };
        try { xhr.send(null); } catch (ex) { onError(); }
      }
    }

    function processResponse(content) {
      // Mark the module as loaded & noted
      distributorRecords[registryUrl][RECORD_LOADED] = true;
      distributorRecords[registryUrl][RECORD_NOTED] = true;

      if (ext === "css") {
        // Inject CSS into DOM (supporting both modern browsers and old IE)
        var style = document.createElement("style");
        if (style.styleSheet) {
          style.styleSheet.cssText = content; // IE8/IE9
        } else {
          style.appendChild(document.createTextNode(content));
        }
        appendToHead(style);
      } else {
        // Execute JS globally
        (0, eval)(content);
      }
    }

    function onError() {
      distributorRecords[registryUrl][RECORD_LOADED] = false;
      distributorRecords[registryUrl][RECORD_NOTED] = true;

      // Call custom fallback handler if provided
      if (isFunction(fallbackHandler)) {
        fallbackExtract = fallbackHandler(function skip() {
          distributorRecords[registryUrl][RECORD_LOADED] = true;
          distributorRecords[registryUrl][RECORD_NOTED] = true;
        });
      } else {
        console.error("SecureModuleNetwork failed to load:", registryUrl);
      }

      // Retry logic if retries are available
      if (retryCount < maxRetries) {
        retryCount++;
        setTimeout(openRemote, retryTimeout);
      } else {
        console.warn("Max retries reached (" + maxRetries + "). Giving up:", registryUrl);
      }
    }

    // Extract a collection from a JS module bundle if configured
    function getExtractedCollection() {
      var isJs = distributorRecords[registryUrl][RECORD_EXTENSION] === "js";
      if (isJs) {
        if (track.moduleId && track.collectionName) {
          var bundle = moduleBundles[track.moduleId];
          if (bundle && bundle.extract) {
            var coll = bundle.extract();
            return coll[track.collectionName];
          }
        }
      }
      return undefined;
    }

    // Configure extraction target (moduleId + collectionName)
    this.term = function(moduleId, collectionName) {
      track.moduleId = moduleId;
      track.collectionName = collectionName;
      return this;
    };

    // Synchronize module loading with optional dependencies
    this.sync = function(maybeDeps, maybeCb) {
      var deps = isArray(maybeDeps) ? maybeDeps : [];
      var callback = (deps.length === 0 && isFunction(maybeDeps)) ? maybeDeps : maybeCb;

      if (deps.length > 0) {
        // Handle dependencies sequentially
        deps.unshift(this);
        var idx = 0;
        var resolvedArgs = [];

        function next() {
          if (idx >= deps.length) {
            if (isFunction(callback)) {
              callback.apply(null, resolvedArgs);
            }
            return;
          }
          var current = deps[idx];
          var isNetworkObject = isObject(current) && isFunction(current.sync);
          if (isNetworkObject) {
            // Resolve dependency
            current.sync(function(collection) {
              if (collection !== undefined) {
                var isEmptyExports = (
                  collection.identifier === "exports" && 
                  Object.keys(collection).length === 1
                );
                if (!isEmptyExports) {
                  resolvedArgs.push(collection);
                }
              }
              idx++;
              next();
            });
          } else {
            console.warn("Uncaught ArgumentsTypeError: Unsync - expected SecureModuleNetwork");
            idx++;
            next();
          }
        }
        next();
      } else {
        // If no dependencies, check current module load state
        var loaded = distributorRecords[registryUrl][RECORD_LOADED];
        var noted = distributorRecords[registryUrl][RECORD_NOTED];

        if (loaded && noted) {
          if (isFunction(callback)) {
            callback(getExtractedCollection());
          }
        } else {
          // Unexpected state: wait asynchronously until noted is available.
          // Use a safe polling mechanism with small delay to avoid busy-loop.
          var awaiting;
          var check = function() {
            if (distributorRecords[registryUrl][RECORD_NOTED]) {
              if (awaiting) {
                clearTimeout(awaiting);
              }
              if (isFunction(callback)) {
                var collection = getExtractedCollection();
                if (collection) {
                  callback(collection);
                } else if (fallbackExtract) {
                  callback(fallbackExtract);
                }
              }
            } else {
              // retry after small delay
              awaiting = setTimeout(check, 10);
            }
          };
          // initial call
          awaiting = setTimeout(check, 10);
        }
      }
      return this;
    };

    // Freeze the instance to prevent modifications (immutability intent)
    try { Object.freeze(this); } catch(e) {}
  }

  // --- define() implementation and dependency resolution ------------------------

  /**
   * Bundler holds a module collection and exposes extract()
   */
  function Bundler(collection) {
    // closure holds private collection object
    var store = collection || {};
    this.extract = function () {
      return store;
    };
  }

  /**
   * Helper constructors for CommonJS-like defaults used inside factory functions.
   * Exports: object with identifier flag
   * Module: object with .exports property pointing to Exports instance.
   */
  function ExportsConstructor() {
    this.identifier = "exports";
  }

  function ModuleConstructor() {
    this.exports = new ExportsConstructor();
    this.identifier = "module";
  }

  /**
   * distribution(depString)
   * - if depString contains "/<HTTP>/" we create/return a ModuleNetwork (remote loader)
   * - otherwise try to return a registered module from local collection or moduleBundles
   */
  function distribution(depString) {
    if (typeof depString !== "string") {
      return undefined;
    }

    if ((/\/\<HTTPS\>\//.test(depString)) || (/\/\<HTTP\>\//.test(depString))) {
      return resolveNetwork(depString);
    }

    // local module lookup
    // 'collections' are local collections defined inside the same file (closure 'collection' below)
    // but at top-level define we keep a per-define() 'collection' object.
    // If not found in the local collection, check already-registered moduleBundles.
    if (currentLocalCollection && currentLocalCollection[depString] !== undefined) {
      return currentLocalCollection[depString];
    } else if (moduleBundles[depString] !== undefined) {
      return moduleBundles[depString].extract()[depString];
    } else {
      console.warn("Uncaught TrackError: Unrequired at [" + depString + "]");
      return undefined;
    }
  }

  // We need to allow distribution() to access the "current" local collection inside each define() call.
  // We'll set currentLocalCollection just before the inner define logic and reset it afterwards.
  var currentLocalCollection = null;

  /**
   * generateFactoryOutput(factoryReturn)
   * - if factory returned a ModuleConstructor instance, return its .exports
   * - otherwise return factoryReturn directly
   */
  function generateFactoryOutput(val) {
    if (val && val.identifier === "module") {
      return val.exports;
    }
    return val;
  }

  /**
   * defaultDependencies(moduleInstance)
   * - return an object containing standard dependencies injected into factory:
   *   { require, exports, module }
   */
  function defaultDependencies(moduleInstance) {
    return {
      require: distribution,
      exports: moduleInstance.exports,
      module: moduleInstance
    };
  }

  /**
   * parseDefineArgs(args)
   * Helpers to decide ID, dependencies array, and factory from the various forms:
   * - define(factory)
   * - define(depsArray, factory)
   * - define(id, factory)
   * - define(id, depsArray, factory)
   */
  function parseDefineArgs(args) {
    var ID = null;
    var deps = null;
    var factory = null;

    if (args.length === 1) {
      factory = args[0];
    } else if (args.length === 2) {
      if (isArray(args[0])) {
        deps = args[0];
        factory = args[1];
      } else if (typeof args[0] === "string") {
        ID = args[0];
        factory = args[1];
      } else {
        factory = args[1];
      }
    } else if (args.length === 3) {
      ID = args[0];
      deps = args[1];
      factory = args[2];
    }

    return { ID: ID, deps: deps, factory: factory };
  }

  /**
   * The public define() function conforms to AMD-style signature variations.
   * It creates a per-define local 'collection' object where named exports are stored.
   */
  function define() {
    var args = Array.prototype.slice.call(arguments);
    var parsed = parseDefineArgs(args);
    var ID = parsed.ID !== null ? parsed.ID : null;
    var dependencies = parsed.deps;
    var factory = parsed.factory;

    // local collection for this define() scope
    var collection = {};

    // expose Bundler if ID provided so external ModuleNetwork can extract it when remote loads request it
    if (ID !== null) {
      // Already registered
      if (Boolean(moduleBundles[ID])) {
        return moduleBundles[ID];
      }
      moduleBundles[ID] = new Bundler(collection);
    }

    // set currentLocalCollection so distribution() can find local modules in this define scope
    currentLocalCollection = collection;

    // If factory is a function, we need to resolve its dependencies and execute it
    if (isFunction(factory)) {
      if (isArray(dependencies) && dependencies.length > 0) {
        // Has dependencies declared explicitly
        var usesModuleNetworkOnly = true;
        var resolvedArgs = [];
        var defaultModuleInterface = defaultDependencies(new ModuleConstructor());
        var moduleInterface = defaultModuleInterface.module;

        // iterate over declared dependencies and prepare arguments for the factory
        for (var i = 0; i < dependencies.length; i += 1) {
          var depName = dependencies[i];
          if (defaultModuleInterface[depName] !== undefined) {
            // default dependency (require, exports, module)
            usesModuleNetworkOnly = false;
            if (depName === "module") {
              resolvedArgs.push(moduleInterface);
            } else if (depName === "exports") {
              resolvedArgs.push(moduleInterface.exports);
            } else {
              resolvedArgs.push(defaultModuleInterface[depName]);
            }
          } else {
            // a "regular" dependency - could be local collection or remote ModuleNetwork
            var distributed = distribution(depName);

            // detect if the distributed object is a "default-style" export with identifier property and empty keys
            var noExportedMembers = (distributed && distributed.identifier !== undefined && Object.keys(distributed).length === 0);
            var isRemoteDep = /\/<HTTP>\//.test(depName);

            if (!noExportedMembers) {
              if (isRemoteDep) {
                // remote file. Only push the network object if it actually addresses a module ID inside the file.
                var hasModulePart = (depName.split("/<HTTP>/")[1] || "").length > 0;
                if (hasModulePart) {
                  resolvedArgs.push(distributed);
                } else {
                  // remote file without module -> it's fire-and-forget; keep as placeholder to be ignored
                }
              } else {
                // local dependency -> push the resolved module/object
                usesModuleNetworkOnly = false;
                resolvedArgs.push(distributed);
              }
            } else {
              // If distributed is "empty exports" but remote, we consider this a remote-only flow
              usesModuleNetworkOnly = usesModuleNetworkOnly && isRemoteDep;
            }
          }
        }

        // If all dependencies are ModuleNetwork-like (remote) then we will call .sync()
        if (usesModuleNetworkOnly) {
          // We need to copy resolvedArgs (they are networks), shift out the leading item then call sync.
          // First element of resolvedArgs is expected to be the leading network used for ordering (original code did this).
          var copy = [];
          for (var v = 0; v < resolvedArgs.length; v += 1) {
            copy[v] = resolvedArgs[v];
          }
          // shift off the first network (it is the primary order anchor)
          var firstNetwork = copy.shift();
          var tail = copy; // may be empty array
          // tail remains an array of ModuleNetwork objects to be resolved
          firstNetwork.sync(tail, factory);
        } else {
          // Mix of local modules / default dependencies -> call factory synchronously with resolvedArgs
          var factoryOutput = factory.apply(null, resolvedArgs);
          if (factoryOutput !== undefined) {
            if (ID !== null) {
              collection[ID] = generateFactoryOutput(factoryOutput);
            }
          } else {
            // If factory didn't return, but used module/exports, derive the exports object from args
            for (var k in resolvedArgs) {
              if (resolvedArgs.hasOwnProperty(k) && resolvedArgs[k] && resolvedArgs[k].identifier) {
                collection[ID] = generateFactoryOutput(resolvedArgs[k]);
              }
            }
          }
        }
      } else {
        // No explicit dependencies array - call factory with default dependencies (require, exports, module)
        var localModule = new ModuleConstructor();
        var out = factory(distribution, localModule.exports, localModule);
        if (out !== undefined) {
          if (ID !== null) {
            collection[ID] = generateFactoryOutput(out);
          }
        } else {
          // factory used exports/module - save the exports object
          if (ID !== null) {
            collection[ID] = generateFactoryOutput(localModule.exports);
          }
        }
      }
    } else {
      // factory is a plain value (object/string/function) -> store directly in collection if ID provided
      if (ID !== null) {
        collection[ID] = factory;
      }
    }

    // reset currentLocalCollection for safety
    currentLocalCollection = null;
  }

  // Provide AMD metadata for tooling/consumers
  define.prototype.amd = {
    author: { nickname: "dimaspandu" },
    multiversion: true,
    reference: "https://github.com/amdjs/amdjs-api/blob/master/AMD.md",
    customized: true
  };

  // Root module
  define("*", ["exports"], function(exports) {
    // Lock key for demo purposes
    exports.lock = "qvZbt*gXLtae5mqb";

    // Determine the host base URL dynamically
    exports.host = (function() {
      if (typeof window !== "undefined" && window.location) {
        const location = window.location;
        const pageDirPath = location.pathname.replace(/\/[^/]*$/, "/");

        let result = "";

        if (location.protocol === "file:") {
          result = "file://" + pageDirPath;
        } else if (location.protocol === "http:" || location.protocol === "https:") {
          result = location.origin + pageDirPath;
        } else if (location.origin && location.origin !== "null") {
          result = location.origin;
        } else {
          // Fallback if origin is unavailable
          result = location.protocol + "//" + location.hostname;
          if (location.port) {
            result += ":" + location.port;
          }
        }

        // Remove trailing slash if it's not the root (just "http://localhost" or "file:///")
        if (result.length > 8 && result.endsWith("/")) {
          result = result.slice(0, -1);
        }

        return result;
      }

      return "http://localhost"; // Default fallback
    })();
  });

  // Expose define globally
  global.define = define;
  global.$d = define;

}(this));
