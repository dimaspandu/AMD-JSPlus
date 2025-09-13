// Fuzzy-style inference for recommendations
export default function getRecommendations(product) {
  const rules = [];

  // --- Rule base (like decision tree branches) ---
  if (product.type === "laptop") {
    if (/gaming/i.test(product.name) || product.price > 1200) {
      rules.push({ name: "Gaming Mouse", score: 0.9 });
      rules.push({ name: "Mechanical Keyboard", score: 0.8 });
      rules.push({ name: "RGB Cooling Pad", score: 0.7 });
    } else if (/workstation/i.test(product.name)) {
      rules.push({ name: "External Monitor", score: 0.85 });
      rules.push({ name: "Docking Station", score: 0.8 });
    } else if (/ultrabook/i.test(product.name) || product.price < 600) {
      rules.push({ name: "Slim Laptop Sleeve", score: 0.9 });
      rules.push({ name: "Portable SSD", score: 0.75 });
    } else {
      rules.push({ name: "Wireless Mouse", score: 0.8 });
      rules.push({ name: "USB-C Hub", score: 0.7 });
    }
  }

  if (product.type === "phone") {
    if (/gaming/i.test(product.name) || product.price > 1500) {
      rules.push({ name: "Gamepad Controller", score: 0.9 });
      rules.push({ name: "Cooling Clip", score: 0.8 });
    } else if (/feature/i.test(product.name)) {
      rules.push({ name: "Extra Battery Pack", score: 0.85 });
    } else {
      rules.push({ name: "Phone Case", score: 0.9 });
      rules.push({ name: "Fast Charger", score: 0.8 });
    }
  }

  if (product.type === "headphone" || product.type === "earbud") {
    if (product.price > 500) {
      rules.push({ name: "Hi-Fi DAC", score: 0.85 });
      rules.push({ name: "Premium Carrying Case", score: 0.8 });
    } else {
      rules.push({ name: "Silicone Tips", score: 0.75 });
      rules.push({ name: "Headphone Stand", score: 0.7 });
    }
  }

  if (product.type === "camera") {
    if (product.price > 1000) {
      rules.push({ name: "Professional Tripod", score: 0.9 });
      rules.push({ name: "Lighting Kit", score: 0.85 });
    } else {
      rules.push({ name: "Memory Card", score: 0.9 });
      rules.push({ name: "Camera Bag", score: 0.8 });
    }
  }

  if (product.type === "keyboard") {
    if (product.price > 1000) {
      rules.push({ name: "Ergonomic Wrist Rest", score: 0.9 });
      rules.push({ name: "Custom Keycaps", score: 0.8 });
    } else {
      rules.push({ name: "Desk Mat", score: 0.75 });
      rules.push({ name: "Keycap Set", score: 0.7 });
    }
  }

  if (product.type === "other") {
    rules.push({ name: "Bundle Accessories", score: 0.6 });
  }

  // --- Sort by fuzzy score ---
  rules.sort((a, b) => b.score - a.score);

  // --- Return clean list ---
  return rules.map(r => ({ name: r.name, score: r.score, type: product.type }));
}