import path from "node:path";
import { Router } from "express";
import swaggerUi from "swagger-ui-express";

const OPENAPI_FILE = path.join(import.meta.dirname, "../../docs/openapi.yaml");
const OPENAPI_URL = "/docs/openapi.yaml";

// The Swagger UI page loads these files by relative paths. Any other file of
// the swagger-ui-dist package falls through to the 404 handler.
const ASSETS = [
  "/swagger-ui.css",
  "/swagger-ui-bundle.js",
  "/swagger-ui-standalone-preset.js",
  "/swagger-ui-init.js",
  "/favicon-16x16.png",
  "/favicon-32x32.png",
];

const page = swaggerUi.setup(null, {
  swaggerUrl: OPENAPI_URL,
  customSiteTitle: "Mediateka API",
});

export const docsRouter = Router();

docsRouter.get("/", (req, res, next) => {
  // The page refers to its files by relative paths, which resolve under
  // /docs/ only with the trailing slash.
  if (!req.originalUrl.split("?")[0]?.endsWith("/")) {
    res.redirect(301, "/docs/");
    return;
  }
  page(req, res, next);
});

docsRouter.get("/openapi.yaml", (_req, res) => {
  res.type("yaml").sendFile(OPENAPI_FILE);
});

docsRouter.get(ASSETS, swaggerUi.serve);
