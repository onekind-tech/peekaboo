import { Hono } from "hono";
import { basicAuth } from "hono/basic-auth";
import { bodyLimit } from "hono/body-limit";
import { csrf } from "hono/csrf";
import { timingSafeEqual } from "hono/utils/buffer";
import { recordHit } from "./hit.ts";
import { addSite, removeSite } from "./sites.ts";
import { getStats } from "./stats.ts";

export type Env = {
  DB: D1Database;
  ASSETS: Fetcher;
  DASH_PASSWORD?: string;
};

const app = new Hono<{ Bindings: Env }>();

// Public: called by t.js on tracked sites.
app.post("/api/hit", bodyLimit({ maxSize: 8192 }), recordHit);

// Everything below needs the dashboard password (any username).
// Fails closed when no password is configured.
app.use(
  basicAuth({
    realm: "Peekaboo",
    verifyUser: async (_user, password, c) =>
      !!c.env.DASH_PASSWORD && (await timingSafeEqual(password, c.env.DASH_PASSWORD)),
  }),
);
app.get("/api/stats", getStats);
// csrf: browsers attach Basic credentials to cross-site form posts too. Cross-site
// DELETE and JSON requests need a CORS preflight, which this API never grants.
app.post("/api/sites", csrf(), addSite);
app.delete("/api/sites/:site", removeSite);
app.get("/", (c) => c.env.ASSETS.fetch(c.req.raw));

export default app;
