import "dotenv/config";
import express from "express";
import cors from "cors";
import { router as applicationsRouter } from "./routes/applications.js";
import { router as journalRouter } from "./routes/journal.js";
import { router as dashboardRouter } from "./routes/dashboard.js";
import { fromNodeHeaders, toNodeHandler } from "better-auth/node";
import { auth } from "./auth.js";

let frontendUrl = "http://localhost:5173";
if (process.env.FRONTEND_URL) {
  frontendUrl = process.env.FRONTEND_URL;
}
const app = express()

// credentials: true lets the browser send the login cookie. The origin can't be
// "any" once cookies are involved, so it names the frontend
app.use(cors({ origin: frontendUrl, credentials: true }));

// Better Auth reads the request body itself, so it comes before express.json()
app.all("/api/auth/*splat", toNodeHandler(auth));

app.use(express.json());

// A temporary check, to see who is signed in. Phase 3 replaces it.
app.get("/api/me", async (req, res) => {
  const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
  res.json(session);
});

app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok"
  })
})

app.use("/applications", applicationsRouter);
app.use("/applications", journalRouter);
app.use("/dashboard", dashboardRouter);

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`API running on http://localhost:${PORT}`)
})
