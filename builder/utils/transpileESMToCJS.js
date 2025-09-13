/**
 * Simple ESM → CJS transpiler
 * Handles:
 * - Default + named imports
 * - Named imports only
 * - Default only imports
 * - Side-effect imports
 * - Dynamic imports (http/https + fallback)
 * - Named & default exports
 * - Re-exports (with or without alias)
 * - Named exports list-style (with or without alias)
 * - Preserves quote style
 * - Maintains export order according to code
 */
export function transpileESMToCJS(esmCode) {
  let code = esmCode;

  // ------------------------
  // Imports
  // ------------------------

  // Default + named imports
  code = code.replace(
    /import\s+([a-zA-Z0-9_$]+)\s*,\s*{([^}]+)}\s*from\s*(['"].+?['"]);?/g,
    (_, def, named, mod) => {
      const imports = named
        .split(",")
        .map(s => s.trim())
        .map(s => {
          if (s.includes(" as ")) {
            const [orig, alias] = s.split(" as ").map(x => x.trim());
            return `const ${alias} = require(${mod}).${orig};`;
          }
          return `const ${s} = require(${mod}).${s};`;
        })
        .join("\n");
      return `const ${def} = require(${mod}).default;\n${imports}`;
    }
  );

  // Named imports only
  code = code.replace(
    /import\s*{([^}]+)}\s*from\s*(['"].+?['"]);?/g,
    (_, named, mod) => {
      return named
        .split(",")
        .map(s => {
          s = s.trim();
          if (s.includes(" as ")) {
            const [orig, alias] = s.split(" as ").map(x => x.trim());
            return `const ${alias} = require(${mod}).${orig};`;
          }
          return `const ${s} = require(${mod}).${s};`;
        })
        .join("\n");
    }
  );

  // Default only
  code = code.replace(
    /import\s+([a-zA-Z0-9_$]+)\s+from\s*(['"].+?['"]);?/g,
    (_, def, mod) => `const ${def} = require(${mod}).default;`
  );

  // Side-effect only imports
  code = code.replace(
    /import\s+(['"][^'"]+['"]);?/g,
    (_, mod) => `require(${mod});`
  );

  // Dynamic import (supports full chain like .http(...).then(...))
  // Replaces import("x")...  -> require("x")...
  code = code.replace(
    /import\s*\(\s*(['"][^'"]+['"])\s*\)((?:\.\s*[A-Za-z_$][\w$]*\s*\([^)]*\))*)/g,
    (_, mod, calls) => {
      // calls may be undefined or "" when no chaining follows import()
      const callsStr = calls || "";

      // 1) normalize spacing like ".  then (" -> ".then("
      let fixedCalls = callsStr.replace(/\.\s*([A-Za-z_$][\w$]*)\s*\(/g, (m, name) => `.${name}(`);

      // 2) convert `.namespace(` → `.http(` (only for actual method call)
      fixedCalls = fixedCalls.replace(/\.namespace(?=\s*\()/g, ".http");

      // 3) if there is no call at all, fallback to .http()
      if (!fixedCalls) {
        return `require(${mod}).http()`;
      }

      // 4) inspect the first method name in the chain (e.g. ".then(", ".http(", etc.)
      const mFirst = fixedCalls.match(/^\.\s*([A-Za-z_$][\w$]*)/);
      const first = mFirst ? mFirst[1] : null;

      // 5) if first is NOT one of http/https/namespace, prepend .http()
      if (first && !/^(http|https|namespace)$/i.test(first)) {
        return `require(${mod}).http()${fixedCalls}`;
      }

      // otherwise keep as-is (e.g. starts with .http(...)/.https(...)/.namespace(...))
      return `require(${mod})${fixedCalls}`;
    }
  );

  // ------------------------
  // Re-exports
  // ------------------------
  code = code.replace(
    /export\s*{([^}]+)}\s*from\s*(['"].+?['"]);?/g,
    (_, names, mod) => {
      return names
        .split(",")
        .map(s => {
          s = s.trim();
          if (s.includes(" as ")) {
            const [orig, alias] = s.split(" as ").map(x => x.trim());
            return `exports.${alias} = require(${mod}).${orig};`;
          }
          return `exports.${s} = require(${mod}).${s};`;
        })
        .join("\n");
    }
  );

  // ------------------------
  // Exports
  // ------------------------
  const allExports = [];

  // export default function foo() {}
  code = code.replace(/export\s+default\s+function\s+([a-zA-Z0-9_$]+)\s*\(/g,
    (_, fnName, offset) => {
      allExports.push({ name: fnName, isDefault: true, index: offset });
      return `function ${fnName}(`;
    }
  );

  // export function foo() {}
  code = code.replace(/export\s+function\s+([a-zA-Z0-9_$]+)\s*\(/g,
    (_, fnName, offset) => {
      allExports.push({ name: fnName, isDefault: false, index: offset });
      return `function ${fnName}(`;
    }
  );

  // export const foo = ...
  code = code.replace(/export\s+(const|let|var)\s+([a-zA-Z0-9_$]+)\s*=/g,
    (_, type, name, offset) => {
      allExports.push({ name, isDefault: false, index: offset });
      return `${type} ${name} =`;
    }
  );

  // export { foo, bar as baz }
  code = code.replace(/export\s*{\s*([^}]+)\s*};?/g,
    (_, names, offset) => {
      names.split(',').forEach(s => {
        s = s.trim();
        if (s.includes(' as ')) {
          const [orig, alias] = s.split(' as ').map(x => x.trim());
          allExports.push({ name: alias, original: orig, isDefault: false, index: offset });
        } else {
          allExports.push({ name: s, isDefault: false, index: offset });
        }
      });
      return '';
    }
  );

  // --- Default exports (4 flavors) ---

  // Case: export default foo = <expr>;
  code = code.replace(/export\s+default\s+([a-zA-Z0-9_$]+)\s*=\s*([^;]+);?/g,
    (_, name, rhs, offset) => {
      allExports.push({ name, isDefault: true, index: offset });
      return `const ${name} = ${rhs};`;
    }
  );

  // Case: export default foo;
  code = code.replace(/export\s+default\s+([a-zA-Z0-9_$]+);?/g,
    (_, name, offset) => {
      allExports.push({ name, isDefault: true, index: offset });
      return '';
    }
  );

  // Case: export default function() { ... }
  code = code.replace(/export\s+default\s+function\s*\([^)]*\)\s*{[\s\S]*?}/g,
    (match, offset) => {
      allExports.push({ expr: match.replace(/^export\s+default\s+/, ''), isDefault: true, index: offset });
      return '';
    }
  );

  // Case: export default class { ... }
  code = code.replace(/export\s+default\s+class\s*{[\s\S]*?}/g,
    (match, offset) => {
      allExports.push({ expr: match.replace(/^export\s+default\s+/, ''), isDefault: true, index: offset });
      return '';
    }
  );

  // Case: export default <expression>;
  code = code.replace(/export\s+default\s+([^;]+);?/g,
    (_, expr, offset) => {
      allExports.push({ expr: expr.trim(), isDefault: true, index: offset });
      return '';
    }
  );

  // ------------------------
  // Build exports block
  // ------------------------
  allExports.sort((a, b) => a.index - b.index);

  const exportsBlock = allExports.map(e => {
    if (e.original) return `exports.${e.name} = ${e.original};`;
    if (e.expr) return `exports.default = ${e.expr};`;
    return e.isDefault
      ? `exports.default = ${e.name};`
      : `exports.${e.name} = ${e.name};`;
  }).join("\n");

  if (exportsBlock) {
    code = code.replace(/\s*$/, "") + "\n\n" + exportsBlock + "\n";
  }

  return code.replace(/\r\n/g, "\n");
}