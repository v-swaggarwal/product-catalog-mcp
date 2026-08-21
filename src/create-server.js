import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import {
  addProduct,
  deleteProduct,
  listProducts,
  searchProducts,
  updateProduct
} from "./catalog.js";

const productFields = {
  id: z.string().min(1).describe("Unique product ID"),
  name: z.string().min(1).describe("Unique product name"),
  description: z.string().default(""),
  price: z.number().nonnegative(),
  category: z.string().default(""),
  sku: z.string().default(""),
  stock: z.number().int().nonnegative().default(0),
  status: z.string().default("Active"),
  manufacturer: z.string().default("")
};

function result(value) {
  return {
    content: [{ type: "text", text: JSON.stringify(value, null, 2) }],
    structuredContent: value
  };
}

export function createProductCatalogServer() {
  const server = new McpServer({
    name: "product-catalog",
    version: "1.0.0"
  });

  function registerTool(name, description, schema, handler) {
    server.tool(name, description, schema, async (args) => {
      try {
        return result(await handler(args));
      } catch (error) {
        return {
          isError: true,
          content: [{ type: "text", text: error.message }]
        };
      }
    });
  }

  registerTool("list_products", "List every product in the Excel catalog.", {}, () => ({
    products: listProducts()
  }));

  registerTool(
    "search_products",
    "Search products by ID, name, description, category, SKU, manufacturer, or status.",
    { query: z.string().describe("Text to search for") },
    ({ query }) => ({ products: searchProducts(query) })
  );

  registerTool(
    "add_product",
    "Add a product to the Excel catalog.",
    productFields,
    (product) => ({ product: addProduct(product) })
  );

  registerTool(
    "update_product",
    "Update a product selected by its current ID or exact name.",
    {
      identifier: z.string().min(1).describe("Current product ID or exact name"),
      ...Object.fromEntries(
        Object.entries(productFields).map(([key, schema]) => [key, schema.optional()])
      )
    },
    ({ identifier, ...changes }) => ({
      product: updateProduct(identifier, changes)
    })
  );

  registerTool(
    "delete_product",
    "Delete a product selected by ID or exact name.",
    { identifier: z.string().min(1).describe("Product ID or exact name") },
    ({ identifier }) => ({ product: deleteProduct(identifier) })
  );

  return server;
}
