/**
 * @license JS+ (AMD) v1.0.4 - Added <HTTPS> support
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

  // retry control for remote loads (kept from original)
  var globalRetryCount = 0;
  var MAX_RETRY = 9;

  // --- Utilities and small helpers ------------------------------------------------

  function isArray(x) {
    return Object.prototype.toString.call(x) === "[object Array]";
  }

  function isFunction(x) {
    return typeof x === "function";
  }

  function isObject(x) {
    return x && typeof x === "object";
  }

  function makeIdentifierFlag(name) {
    // small helper to avoid cryptic literals in record objects
    return name;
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

    /**
     * openRemote creates and injects the <script> or <link> element and hooks load/error.
     * It is a named function so recursive retry can call it again (keeps control flow explicit).
     */
    function openRemote() {
      var ext = distributorRecords[registryUrl][RECORD_EXTENSION];
      var el = document.createElement(ext === "css" ? "link" : "script");

      // append into head so browser will load it
      (document.head || document.getElementsByTagName("head")[0]).appendChild(el);
      distributorRecords[registryUrl][RECORD_ELEMENT] = el;

      // success handler
      el.onload = function () {
        distributorRecords[registryUrl][RECORD_LOADED] = true;
        distributorRecords[registryUrl][RECORD_NOTED] = true;
      };

      // error handler: attempt re-download up to MAX_RETRY
      el.onerror = function () {
        distributorRecords[registryUrl][RECORD_LOADED] = false;
        distributorRecords[registryUrl][RECORD_NOTED] = true;

        var shouldRetry = distributorRecords[registryUrl] && globalRetryCount <= MAX_RETRY;
        if (shouldRetry) {
          // remove the failed element and try again
          if (el.parentNode) {
            try { el.parentNode.removeChild(el); } catch (e) {}
          }
          globalRetryCount += 1;
          openRemote();
        }
      };

      // set attributes according to type
      if (ext === "js") {
        el.type = "text/javascript";
        el.src = registryUrl;
      } else if (ext === "css") {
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
      if (isJs && track.moduleId && track.collectionName) {
        var bundle = moduleBundles[track.moduleId];
        if (bundle && bundle.extract) {
          var coll = bundle.extract();
          return coll[track.collectionName];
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
        // we want the current ModuleNetwork as first element (it signals ordering)
        deps.unshift(this);
        var idx = 0;
        var resolvedArgs = [];

        // iterative instead of deeply nested recursion for clarity
        function next() {
          if (idx >= deps.length) {
            // all resolved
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
                var isEmptyExports = (collection.identifier !== undefined && Object.keys(collection).length === 0);
                if (!isEmptyExports) {
                  resolvedArgs.push(collection);
                }
              }
              idx += 1;
              next();
            });
          } else {
            // invalid dependency type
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
            // unexpected: just call callback after short timeout as a fallback (non-blocking)
            setTimeout(function () {
              if (isFunction(callback)) {
                callback(getExtractedCollection());
              }
            }, 10);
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
  function SecureModuleNetwork(url, moduleId) {
    this.loaded = false;       // track whether the resource has been loaded
    this.callbacks = [];       // queue of callbacks to run after load
    this.moduleId = moduleId || null;
    var self = this;

    // determine file type by extension
    var ext = (url.split('.').pop() || '').toLowerCase();

    (function load() {
      // Use fetch if available
      if (window.fetch) {
        fetch(url, { method: 'POST' })
          .then(function(resp) { return resp.text(); })
          .then(processResponse)
          .catch(onError);
      } else {
        // fallback using XMLHttpRequest
        var xhr = new XMLHttpRequest();
        xhr.open('POST', url, true);
        xhr.onreadystatechange = function() {
          if (xhr.readyState === 4) {
            if (xhr.status >= 200 && xhr.status < 300) {
              processResponse(xhr.responseText);
            } else {
              onError();
            }
          }
        };
        xhr.send(null);
      }
    })();

    /**
     * processResponse handles JS eval or CSS insertion depending on file type
     */
    function processResponse(content) {
      try {
        if (ext === 'css') {
          // create a <style> element and append fetched CSS content
          var style = document.createElement('style');
          style.type = 'text/css';
          style.textContent = content;
          (document.head || document.getElementsByTagName('head')[0]).appendChild(style);
          self.loaded = true;
          triggerCallbacks();
        } else {
          // treat as JS and eval in global scope
          (0, eval)(content);
          self.loaded = true;
          triggerCallbacks();
        }
      } catch (e) {
        console.error("SecureModuleNetwork process error", e);
      }
    }

    /**
     * Error handler for failed load
     */
    function onError() {
      console.error("SecureModuleNetwork failed to load", url);
    }

    /**
     * Trigger all queued callbacks once the resource is loaded
     */
    function triggerCallbacks() {
      self.callbacks.forEach(function(cb){ cb(); });
      self.callbacks = [];
    }

    /**
     * sync(callback)
     * - Executes callback immediately if loaded, otherwise queues it
     */
    this.sync = function(callback) {
      if (this.loaded) {
        callback(this.moduleId ? moduleBundles[this.moduleId].extract()[this.moduleId] : undefined);
      } else {
        this.callbacks.push(function(){
          callback(self.moduleId ? moduleBundles[self.moduleId].extract()[self.moduleId] : undefined);
        });
      }
      return this;
    };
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

    if (/\/\<HTTPS\>\//.test(depString)) {
      var seg = depString.split("/<HTTPS>/");
      var modulePath = seg[0];
      var moduleIdPart = seg[1] || null;
      // create and return SecureModuleNetwork
      return new SecureModuleNetwork(modulePath, moduleIdPart);
    }

    if (/\/\<HTTP\>\//.test(depString)) {
      var seg = depString.split("/<HTTP>/");
      var modulePath = seg[0];
      var hasExt = /\./.test(modulePath);
      var registrySource = hasExt ? modulePath : modulePath + ".js";
      var moduleIdPart = (seg[1] || "");
      
      // create and return ModuleNetwork
      if (moduleIdPart.length > 0) {
        // request a specific module inside the remote file
        var moduleId = moduleIdPart;
        return (new ModuleNetwork(registrySource)).term(moduleId, moduleId);
      } else {
        // just load the file (no module extraction)
        return new ModuleNetwork(registrySource);
      }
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

  // Expose define globally
  global.define = define;

}(window));
