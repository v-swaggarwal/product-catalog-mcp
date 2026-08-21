import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createProductCatalogServer } from "./create-server.js";

const server = createProductCatalogServer();
const transport = new StdioServerTransport();
await server.connect(transport);
