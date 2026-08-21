import { writeProducts } from "../src/catalog.js";

writeProducts([
  {
    id: "P-1001",
    name: "Ergonomic Wireless Mouse",
    description: "Rechargeable six-button mouse with adjustable DPI.",
    price: 39.99,
    category: "Accessories",
    sku: "ACC-MOU-1001",
    stock: 125,
    status: "Active",
    manufacturer: "Contoso",
    updatedAt: new Date().toISOString()
  },
  {
    id: "P-1002",
    name: "USB-C Docking Station",
    description: "Dual-display dock with Ethernet and 100W power delivery.",
    price: 149.5,
    category: "Connectivity",
    sku: "CON-DOCK-1002",
    stock: 48,
    status: "Active",
    manufacturer: "Fabrikam",
    updatedAt: new Date().toISOString()
  },
  {
    id: "P-1003",
    name: "Noise-Canceling Headset",
    description: "Wireless headset optimized for calls and focused work.",
    price: 89,
    category: "Audio",
    sku: "AUD-HS-1003",
    stock: 72,
    status: "Active",
    manufacturer: "Adventure Works",
    updatedAt: new Date().toISOString()
  }
]);

console.log("Created data/products.xlsx with sample products.");
