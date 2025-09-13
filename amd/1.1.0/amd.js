/**
 * @license JS+ (AMD) v1.1.0 - Added <HTTPS> support
 * Refactored for readability, removed redundant sync duplication
 *
 * Features:
 * - Supports local define(...) modules
 * - Supports remote <HTTP> or <HTTPS> loading using <script>/<link> injection
 * - .sync([...], callback) provides ordered loading of dependencies
 *
 * Compatibility goal: avoid ES6-only features; prefer var/function so it works across
 * older browsers while remaining readable for modern environments.
 */

(function (global) {
  "use strict";

  // --- Polyfills for old browsers (IE8 and below) ------------------------------

  // Polyfill for Object.keys
  if (!Object.keys) {
    Object.keys = function (obj) {
      if (obj !== Object(obj)) {
        throw new TypeError("Object.keys called on a non-object");
      }
      var result = [];
      for (var prop in obj) {
        if (Object.prototype.hasOwnProperty.call(obj, prop)) {
          result.push(prop);
        }
      }
      // Fix for IE < 9 "DontEnum" bug
      var dontEnums = [
        "toString",
        "toLocaleString",
        "valueOf",
        "hasOwnProperty",
        "isPrototypeOf",
        "propertyIsEnumerable",
        "constructor"
      ];
      var dontEnumsLength = dontEnums.length;
      for (var i = 0; i < dontEnumsLength; i++) {
        if (Object.prototype.hasOwnProperty.call(obj, dontEnums[i])) {
          result.push(dontEnums[i]);
        }
      }
      return result;
    };
  }

  // Polyfill for Array.prototype.forEach
  if (!Array.prototype.forEach) {
    Array.prototype.forEach = function (callback, thisArg) {
      if (this == null) {
        throw new TypeError("Array.prototype.forEach called on null or undefined");
      }
      if (typeof callback !== "function") {
        throw new TypeError(callback + " is not a function");
      }
      var O = Object(this);
      var len = O.length >>> 0;
      var T = thisArg || undefined;
      for (var i = 0; i < len; i++) {
        if (i in O) {
          callback.call(T, O[i], i, O);
        }
      }
    };
  }

  /**
   * Storage for remote resource records and local module instances.
   * distributorRecords: keyed by registryUrl (string) => { element, extension, loaded, noted, ... }
   * moduleBundles: keyed by moduleId (string) => Bundler instance (extract())
   */
  var distributorRecords = {};
  var moduleBundles = {};

  // --- Utilities and small helpers ----------------------------------------------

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
    // Intentional small helper to avoid mysterious literals — returns given name.
    return name;
  }

  function appendToHead(el) {
    (document.head || document.getElementsByTagName("head")[0]).appendChild(el);
  }

  // Resolve remote network descriptor strings like "url/<HTTP>/moduleId" or "url/<HTTPS>/"
  function resolveNetwork(depString) {
    var markerMatch = String(depString).match(/\/<(HTTP|HTTPS)>\/(.*)/);
    if (!markerMatch) {
      return null;
    }

    var protocol = markerMatch[1];           // "HTTP" or "HTTPS"
    var moduleIdPart = markerMatch[2] || ""; // part after the marker
    var seg = String(depString).split("/<" + protocol + ">/");
    var modulePath = seg[0];
    var extension = (String(modulePath).split(".").pop() || "").toLowerCase();

    // ensure .js extension if not already present
    var registryUrl = /\./.test(modulePath) ? modulePath : (modulePath + ".js");

    var network = new ModuleNetwork(registryUrl);

    // return either entire file network object or specific module term
    if (moduleIdPart.length > 0) {
      return network.term(moduleIdPart, moduleIdPart);
    } else {
      if (extension === "js") {
        return network.term(modulePath, modulePath);
      }
      return network;
    }
  }

  var RECORD_ELEMENT = makeIdentifierFlag("element");
  var RECORD_EXTENSION = makeIdentifierFlag("extension");
  var RECORD_LOADED = makeIdentifierFlag("loaded");
  var RECORD_NOTED = makeIdentifierFlag("noted");

  // --- Shared status helpers ----------------------------------------------------

  function markModuleAsDistributed(registryUrl) {
    var rec = distributorRecords[registryUrl];
    if (rec) {
      rec[RECORD_LOADED] = true;
      rec[RECORD_NOTED] = true;
    }
  }

  function unmarkModuleDistribution(registryUrl) {
    var rec = distributorRecords[registryUrl];
    if (rec) {
      rec[RECORD_LOADED] = false;
      rec[RECORD_NOTED] = false;
    }
  }

  function markModuleAsNoted(registryUrl) {
    var rec = distributorRecords[registryUrl];
    if (rec) {
      rec[RECORD_LOADED] = false;
      rec[RECORD_NOTED] = true;
    }
  }

  // --- createSyncFunction ------------------------------------------------------
  /**
   * createSyncFunction(self, registryUrl, extractFn, fallbackFn)
   *
   * Factory that produces the `.sync()` function for a ModuleNetwork instance.
   * The returned function can be used in two forms:
   *
   *   1) .sync(callback)
   *        - Waits until the current module is distributed
   *        - Calls callback with the extracted module result
   *
   *   2) .sync([deps...], callback)
   *        - First ensures all dependencies are resolved in sequence
   *        - Then executes callback with results of all deps + current module
   *
   * It essentially mimics "require([...], fn)" behavior found in AMD loaders.
   *
   * Parameters:
   * - self        : ModuleNetwork instance
   * - registryUrl : The URL of the module being tracked
   * - extractFn   : Function to extract exports from loaded bundle
   * - fallbackFn  : Function returning fallback extract (if any)
   */
  function createSyncFunction(self, registryUrl, getExtractedCollection, getFallbackExtract) {
    return function (maybeDeps, maybeCb) {
      var deps = isArray(maybeDeps) ? maybeDeps : [];
      var callback = (deps.length === 0 && isFunction(maybeDeps)) ? maybeDeps : maybeCb;

      // When dependencies provided → resolve sequentially ensuring ordering
      if (deps.length > 0) {
        // Put current network as first dependency ordering anchor
        deps.unshift(self);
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
            // Ask network object to resolve (this may be ModuleNetwork or SecureModuleNetwork)
            try {
              current.sync(function (collection) {
                if (collection !== undefined) {
                  // Detect "empty exports" default marker (exports object with only identifier)
                  var isEmptyExports = (
                    collection && collection.identifier === "exports" &&
                    Object.keys(collection).length === 1
                  );
                  if (!isEmptyExports) {
                    resolvedArgs.push(collection);
                  }
                }
                idx += 1;
                next();
              });
            } catch (e) {
              // If the dependency's sync throws/unavailable, skip it but log
              try { console.warn("Dependency sync failed:", e && e.message || e); } catch (noop) {}
              idx += 1;
              next();
            }
          } else {
            // Unexpected dependency type — warn and continue
            try { console.warn("Uncaught ArgumentsTypeError: Unsync - expected network-like object"); } catch (noop) {}
            idx += 1;
            next();
          }
        }

        // start
        next();

      } else {
        // No sub-dependencies: ensure current resource has been loaded/noted before calling callback
        var rec = distributorRecords[registryUrl] || {};
        var loaded = !!rec[RECORD_LOADED];
        var noted = !!rec[RECORD_NOTED];

        if (loaded && noted) {
          if (isFunction(callback)) {
            callback(getExtractedCollection());
          }
        } else {
          // If element supports standard load events, attach; otherwise poll the 'noted' flag
          var el = rec[RECORD_ELEMENT];

          // using addEventListener where available — older IE won't support it; fallback to polling below.
          if (el && el.addEventListener) {
            // attach once
            var onceHandler = function () {
              try {
                el.removeEventListener("load", onceHandler, false);
              } catch (noop) {}
              if (isFunction(callback)) {
                callback(getExtractedCollection());
              }
            };
            try { el.addEventListener("load", onceHandler, false); } catch (e) {
              // if addEventListener fails, fallback to polling
              pollForNoted();
            }
          } else {
            // poll for noted flag (safe small-delay polling)
            pollForNoted();
          }

          function pollForNoted() {
            var awaiting = null;
            var check = function () {
              var rec2 = distributorRecords[registryUrl];
              if (rec2 && rec2[RECORD_NOTED]) {
                if (awaiting) {
                  try { clearTimeout(awaiting); } catch (noop) {}
                }
                if (isFunction(callback)) {
                  var coll = getExtractedCollection();
                  if (coll !== undefined) {
                    callback(coll);
                  } else {
                    var fb = getFallbackExtract && getFallbackExtract();
                    if (fb !== undefined) {
                      callback(fb);
                    } else {
                      callback(undefined);
                    }
                  }
                }
              } else {
                awaiting = setTimeout(check, 10);
              }
            };
            awaiting = setTimeout(check, 10);
          }
        }
      }

      return self;
    };
  }

  // --- ModuleNetwork (HTTP loader using script/link injection) -----------------

  /**
   * ModuleNetwork(registryUrl)
   *
   * Core abstraction for loading external JavaScript or CSS resources
   * using DOM injection (<script> or <link>).
   *
   * Features:
   * - Tracks load status via distributorRecords
   * - Supports retries with configurable max + timeout
   * - Supports a fallback handler if network load fails
   * - Exposes .sync() / .then() for AMD-like dependency chaining
   */
  function ModuleNetwork(registryUrl) {
    this.identifier = "ModuleNetwork";

    var track = { moduleId: null, collectionName: null };

    // Initialize record if not already tracked
    if (!distributorRecords[registryUrl]) {
      var extension = (String(registryUrl).split(".").pop() || "").toLowerCase();
      distributorRecords[registryUrl] = {};
      distributorRecords[registryUrl][RECORD_ELEMENT] = null;
      distributorRecords[registryUrl][RECORD_EXTENSION] = extension;

      // Mark as not yet loaded/noted
      unmarkModuleDistribution(registryUrl);

      // Begin loading remote file immediately
      openRemote();
    }

    // Fallback and retry state
    var fallbackHandler = null;  // user-provided function if load fails
    var fallbackExtract = null;  // cached result from fallback
    var maxRetries = 0;          // max retry attempts
    var retryTimeout = 0;        // delay between retries
    var retryCount = 0;          // counter of performed retries

    /**
     * retry(max, timeout)
     * Configure maximum retry attempts and delay in ms.
     * Returns this instance for chaining.
     */
    this.retry = function (max, timeout) {
      maxRetries = (typeof max === "number" && max > 0) ? max : 1;
      retryTimeout = (typeof timeout === "number" && timeout > 0) ? timeout : 0;
      return this;
    };

    /**
     * fall(fn) / catch(fn)
     * Register a fallback handler to execute if the network load fails.
     * The handler can optionally return an alternate module extract.
     */
    this.fall = function (fn) {
      if (isFunction(fn)) {
        fallbackHandler = fn;
      }
      return this;
    };
    this.catch = this.fall;

    /**
     * openRemote()
     * Internal loader that injects <script> or <link> to begin download.
     * Handles success, error, and retry logic.
     */
    function openRemote() {
      var ext = distributorRecords[registryUrl][RECORD_EXTENSION];
      var el = document.createElement(ext === "css" ? "link" : "script");

      // Insert element into <head> so browser initiates request
      appendToHead(el);
      distributorRecords[registryUrl][RECORD_ELEMENT] = el;

      // Success → mark as fully distributed
      el.onload = function () {
        markModuleAsDistributed(registryUrl);
      };

      // Error → try fallback or retry
      el.onerror = function () {
        markModuleAsNoted(registryUrl);

        if (isFunction(fallbackHandler)) {
          try {
            fallbackExtract = fallbackHandler(function skip() {
              // "skip" allows forcing distribution state to true
              markModuleAsDistributed(registryUrl);
            });
          } catch (e) {
            try { console.error("Fallback handler threw:", e && e.message || e); } catch (noop) {}
          }
        } else {
          try { console.error("ModuleNetwork failed to load:", registryUrl); } catch (noop) {}
        }

        // Retry logic
        if (retryCount < maxRetries) {
          retryCount += 1;
          setTimeout(function () {
            // Remove broken element
            try {
              if (el.parentNode) { el.parentNode.removeChild(el); }
            } catch (noop) {}

            // Try again
            openRemote();
          }, retryTimeout);
        } else {
          try { console.warn("Max retries reached (" + maxRetries + "). Giving up:", registryUrl); } catch (noop) {}
        }
      };

      // Attribute setup based on file type
      if (ext === "css") {
        try { el.rel = "stylesheet"; } catch (noop) {}
        try { el.type = "text/css"; } catch (noop) {}
        try { el.href = registryUrl; } catch (noop) {}
      } else {
        try { el.type = "text/javascript"; } catch (noop) {}
        try { el.src = registryUrl; } catch (noop) {}
      }
    }

    /**
     * getExtractedCollection()
     * Resolve actual exported module from a bundle
     * if this network was tied to a particular moduleId.
     */
    function getExtractedCollection() {
      var rec = distributorRecords[registryUrl];
      var isJs = rec && rec[RECORD_EXTENSION] === "js";
      if (isJs && track.moduleId && track.collectionName) {
        var bundle = moduleBundles[track.moduleId];
        if (bundle && bundle.extract) {
          var coll = bundle.extract();
          return coll && coll[track.collectionName];
        }
      }
      return undefined;
    }

    /**
     * term(moduleId, collectionName)
     * Attach additional identifiers so .sync() knows
     * which part of the bundle to resolve when done.
     */
    this.term = function (moduleId, collectionName) {
      track.moduleId = moduleId;
      track.collectionName = collectionName;
      return this;
    };

    /**
     * sync(deps?, callback)
     * Wait until resource is ready, then call callback with extracted module.
     * Exposed as both .sync and .then for familiarity.
     */
    this.sync = createSyncFunction(this, registryUrl, getExtractedCollection, function () { return fallbackExtract; });
    this.then = this.sync;

    // Lock instance from modification (best effort)
    try { Object.freeze(this); } catch (e) {}
  }

  // --- Bundler and CommonJS-like helpers ---------------------------------------

  function Bundler(collection) {
    var store = collection || {};
    this.extract = function () {
      return store;
    };
  }

  function ExportsConstructor() {
    this.identifier = "exports";
  }

  function ModuleConstructor() {
    this.exports = new ExportsConstructor();
    this.identifier = "module";
  }

  // --- distribution() and supporting currentLocalCollection --------------------

  function distribution(depString) {
    if (typeof depString !== "string") {
      return undefined;
    }

    if ((/\/\<HTTPS\>\//).test(depString) || (/\/\<HTTP\>\//).test(depString)) {
      return resolveNetwork(depString);
    }

    // local collection lookup (set in define())
    if (currentLocalCollection && currentLocalCollection[depString] !== undefined) {
      return currentLocalCollection[depString];
    } else if (moduleBundles[depString] !== undefined) {
      return moduleBundles[depString].extract()[depString];
    } else {
      try { console.warn("Uncaught TrackError: Unrequired at [" + depString + "]"); } catch (noop) {}
      return undefined;
    }
  }

  var currentLocalCollection = null;

  function generateFactoryOutput(val, moduleId) {
    if (typeof val !== "object" || val === null || isArray(val)) {
      return val;
    }

    if (val && val.identifier === "module") {
      var exportsObj = val.exports || {};
      exportsObj.identifier = "module.exports";
      if (typeof moduleId !== "undefined") {
        exportsObj.moduleId = moduleId;
      }
      return exportsObj;
    }

    if (typeof moduleId !== "undefined" && val) {
      val.moduleId = moduleId;
    }

    return val;
  }

  function defaultDependencies(moduleInstance) {
    return {
      require: distribution,
      exports: moduleInstance.exports,
      module: moduleInstance
    };
  }

  // --- parseDefineArgs helper --------------------------------------------------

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

  // --- define() implementation -------------------------------------------------

  function define() {
    var args = Array.prototype.slice.call(arguments);
    var parsed = parseDefineArgs(args);
    var ID = parsed.ID !== null ? parsed.ID : null;
    var dependencies = parsed.deps;
    var factory = parsed.factory;

    // local collection for this define scope
    var collection = {};

    // if ID provided, expose a Bundler for remote extractors
    if (ID !== null) {
      if (Boolean(moduleBundles[ID])) {
        return moduleBundles[ID];
      }
      moduleBundles[ID] = new Bundler(collection);
    }

    // make local collection visible to distribution() while resolving factory
    currentLocalCollection = collection;

    if (isFunction(factory)) {
      if (isArray(dependencies) && dependencies.length > 0) {
        var usesModuleNetworkOnly = true;
        var resolvedArgs = [];
        var defaultModuleInterface = defaultDependencies(new ModuleConstructor());
        var moduleInterface = defaultModuleInterface.module;

        for (var i = 0; i < dependencies.length; i += 1) {
          var depName = dependencies[i];
          if (defaultModuleInterface[depName] !== undefined) {
            // default dependency
            usesModuleNetworkOnly = false;
            if (depName === "module") {
              resolvedArgs.push(moduleInterface);
            } else if (depName === "exports") {
              resolvedArgs.push(moduleInterface.exports);
            } else {
              resolvedArgs.push(defaultModuleInterface[depName]);
            }
          } else {
            var distributed = distribution(depName);

            var noExportedMembers = (distributed && distributed.identifier !== undefined && Object.keys(distributed).length === 0);
            var isRemoteDep = /\/<HTTP>\//.test(depName) || /\/<HTTPS>\//.test(depName);

            if (!noExportedMembers) {
              if (isRemoteDep) {
                // remote file; only include network object when it refers to specific moduleId part
                var hasModulePart = (String(depName).split("/<HTTP>/")[1] || String(depName).split("/<HTTPS>/")[1] || "").length > 0;
                if (hasModulePart) {
                  resolvedArgs.push(distributed);
                } else {
                  // fire-and-forget remote resource; ignore in args
                }
              } else {
                // local dependency resolved synchronously
                usesModuleNetworkOnly = false;
                resolvedArgs.push(distributed);
              }
            } else {
              // empty exports + remote implies remote-only flow remains true
              usesModuleNetworkOnly = usesModuleNetworkOnly && isRemoteDep;
            }
          }
        }

        if (usesModuleNetworkOnly) {
          // copy resolvedArgs (network objects), shift first as anchor, call sync
          var copy = [];
          for (var v = 0; v < resolvedArgs.length; v += 1) { copy[v] = resolvedArgs[v]; }
          var firstNetwork = copy.shift();
          var tail = copy;
          firstNetwork.sync(tail, factory);
        } else {
          // synchronous factory invocation for mixed/local flows
          var factoryOutput = factory.apply(null, resolvedArgs);
          if (factoryOutput !== undefined) {
            if (ID !== null) {
              collection[ID] = generateFactoryOutput(factoryOutput, ID);
            }
          } else {
            // if factory didn't return, but used module/exports, detect those in resolvedArgs
            for (var k in resolvedArgs) {
              if (resolvedArgs.hasOwnProperty(k) && resolvedArgs[k] && resolvedArgs[k].identifier) {
                if (ID !== null) {
                  if (!collection.hasOwnProperty(ID)) {
                    collection[ID] = generateFactoryOutput(resolvedArgs[k], ID);
                  } else {
                    if (collection[ID].moduleId === resolvedArgs[k].moduleId) {
                      Object.keys(resolvedArgs[k]).forEach(function(key) {
                        if (!(key === "moduleId" || key === "identifier")) {
                          collection[ID][key] = resolvedArgs[k][key];
                        }
                      });
                    }
                  }
                }
              }
            }
          }
        }
      } else {
        // no explicit deps — provide default require/exports/module
        var localModule = new ModuleConstructor();
        var out = factory(distribution, localModule.exports, localModule);
        if (out !== undefined) {
          if (ID !== null) {
            collection[ID] = generateFactoryOutput(out, ID);
          }
        } else {
          if (ID !== null) {
            collection[ID] = generateFactoryOutput(localModule.exports, ID);
          }
        }
      }
    } else {
      // factory is a value — store directly
      if (ID !== null) {
        collection[ID] = factory;
      }
    }

    // cleanup
    currentLocalCollection = null;
  }

  // AMD metadata
  try {
    define.prototype.amd = {
      author: { nickname: "dimaspandu" },
      multiversion: true,
      reference: "https://github.com/amdjs/amdjs-api/blob/master/AMD.md",
      customized: true
    };
  } catch (noop) {}

  // --- Root module that exports host info -------------------------------------

  define("*", ["exports"], function (exports) {
    exports.lock = "qvZbt*gXLtae5mqb";

    // Determine host base URL dynamically (avoid const/let for compatibility)
    exports.host = (function () {
      if (typeof global !== "undefined" && global.location) {
        var location = global.location;
        var pageDirPath = String(location.pathname).replace(/\/[^/]*$/, "/");

        var result = "";

        if (location.protocol === "file:") {
          result = "file://" + pageDirPath;
        } else if (location.protocol === "http:" || location.protocol === "https:") {
          // location.origin may be undefined in very old browsers; build safely
          if (location.origin && location.origin !== "null") {
            result = location.origin + pageDirPath;
          } else {
            result = location.protocol + "//" + location.hostname;
            if (location.port) {
              result += ":" + location.port;
            }
            result += pageDirPath;
          }
        } else if (location.origin && location.origin !== "null") {
          result = location.origin;
        } else {
          result = location.protocol + "//" + location.hostname;
          if (location.port) {
            result += ":" + location.port;
          }
        }

        // Remove trailing slash if not root. Avoid endsWith() to keep older compatibility.
        if (result && result.length > 8 && result.charAt(result.length - 1) === "/") {
          result = result.slice(0, -1);
        }

        return result;
      }

      return "http://localhost";
    })();
  });

  // Expose define globally
  try {
    global.define = define;
    global.$d = define;
  } catch (e) {
    // ignore if cannot set global
  }

}(this));
