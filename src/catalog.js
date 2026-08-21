import fs from "node:fs";
import path from "node:path";
import XLSX from "xlsx";

export const DATA_FILE = process.env.PRODUCT_CATALOG_FILE
  ? path.resolve(process.env.PRODUCT_CATALOG_FILE)
  : path.resolve("data", "products.xlsx");

const HEADERS = [
  "id",
  "name",
  "description",
  "price",
  "category",
  "sku",
  "stock",
  "status",
  "manufacturer",
  "updatedAt"
];

function normalizeText(value) {
  return String(value ?? "").trim();
}

function normalizeProduct(input, existing = {}) {
  const product = {
    ...existing,
    ...input,
    id: normalizeText(input.id ?? existing.id),
    name: normalizeText(input.name ?? existing.name),
    description: normalizeText(input.description ?? existing.description),
    price: Number(input.price ?? existing.price),
    category: normalizeText(input.category ?? existing.category),
    sku: normalizeText(input.sku ?? existing.sku),
    stock: Number(input.stock ?? existing.stock ?? 0),
    status: normalizeText(input.status ?? existing.status ?? "Active"),
    manufacturer: normalizeText(input.manufacturer ?? existing.manufacturer),
    updatedAt: new Date().toISOString()
  };

  if (!product.id) throw new Error("Product ID is required.");
  if (!product.name) throw new Error("Product name is required.");
  if (!Number.isFinite(product.price) || product.price < 0) {
    throw new Error("Price must be a non-negative number.");
  }
  if (!Number.isInteger(product.stock) || product.stock < 0) {
    throw new Error("Stock must be a non-negative integer.");
  }

  return product;
}

export function readProducts() {
  if (!fs.existsSync(DATA_FILE)) return [];
  const workbook = XLSX.readFile(DATA_FILE);
  const sheet = workbook.Sheets.Products ?? workbook.Sheets[workbook.SheetNames[0]];
  return sheet ? XLSX.utils.sheet_to_json(sheet, { defval: "" }) : [];
}

export function writeProducts(products) {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  const worksheet = XLSX.utils.json_to_sheet(products, { header: HEADERS });
  worksheet["!cols"] = HEADERS.map((header) => ({
    wch: Math.max(header.length + 2, header === "description" ? 42 : 16)
  }));
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Products");
  XLSX.writeFile(workbook, DATA_FILE);
}

export function listProducts() {
  return readProducts();
}

export function searchProducts(query) {
  const needle = normalizeText(query).toLowerCase();
  if (!needle) return readProducts();
  return readProducts().filter((product) =>
    Object.values(product).some((value) =>
      String(value).toLowerCase().includes(needle)
    )
  );
}

export function addProduct(input) {
  const products = readProducts();
  const product = normalizeProduct(input);
  const duplicate = products.some(
    (item) =>
      normalizeText(item.id).toLowerCase() === product.id.toLowerCase() ||
      normalizeText(item.name).toLowerCase() === product.name.toLowerCase()
  );
  if (duplicate) throw new Error("A product with that ID or name already exists.");
  products.push(product);
  writeProducts(products);
  return product;
}

function findIndex(products, identifier) {
  const needle = normalizeText(identifier).toLowerCase();
  return products.findIndex(
    (item) =>
      normalizeText(item.id).toLowerCase() === needle ||
      normalizeText(item.name).toLowerCase() === needle
  );
}

export function updateProduct(identifier, changes) {
  const products = readProducts();
  const index = findIndex(products, identifier);
  if (index < 0) throw new Error(`Product "${identifier}" was not found.`);
  const updated = normalizeProduct(changes, products[index]);
  const duplicate = products.some(
    (item, itemIndex) =>
      itemIndex !== index &&
      (normalizeText(item.id).toLowerCase() === updated.id.toLowerCase() ||
        normalizeText(item.name).toLowerCase() === updated.name.toLowerCase())
  );
  if (duplicate) throw new Error("Another product already uses that ID or name.");
  products[index] = updated;
  writeProducts(products);
  return updated;
}

export function deleteProduct(identifier) {
  const products = readProducts();
  const index = findIndex(products, identifier);
  if (index < 0) throw new Error(`Product "${identifier}" was not found.`);
  const [deleted] = products.splice(index, 1);
  writeProducts(products);
  return deleted;
}
