import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { BIND_HOST, PORT } from "./config.js";
import { timeseriesPayload } from "./routes/api.js";
import { homePage } from "./routes/home.tsx";
import { projectsPage } from "./routes/projects.tsx";
import { sessionDetailPage } from "./routes/session-detail.tsx";
import { sessionsPage } from "./routes/sessions.tsx";

const app = new Hono();

app.get("/", (c) => c.html(homePage()));
app.get("/sessions", (c) => c.html(sessionsPage()));
app.get("/session/:id", (c) => c.html(sessionDetailPage(c.req.param("id"))));
app.get("/projects", (c) => c.html(projectsPage()));
app.get("/api/timeseries", (c) => c.json(timeseriesPayload()));

serve({ fetch: app.fetch, port: PORT, hostname: BIND_HOST }, (info) => {
  process.stdout.write(`claude_view → http://${info.address}:${info.port}\n`);
});
