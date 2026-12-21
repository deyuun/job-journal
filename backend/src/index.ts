import "dotenv/config";
import express from "express";
import cors from "cors";
import { router as applicationsRouter } from "./routes/applications.js";
import { router as journalRouter } from "./routes/journal.js";
import { router as dashboardRouter } from "./routes/dashboard.js";

const app = express()

app.use(cors());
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
