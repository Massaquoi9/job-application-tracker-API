import express from "express";
import authRoutes from "./routes/auth.js";
import { requireAuth } from "./middleware/auth.js";
import { errorHandler } from "./middleware/error.js";
import cookieParser from "cookie-parser";
import applicationRoutes from "./routes/applications.js";


const app = express();
app.use(express.json());
app.use(cookieParser()); 

app.get("/health", (req,res)=> {
  res.json({
    Status: "OK"
  })
});

app.use("/api/auth", authRoutes);
app.use("/api/applications", requireAuth, applicationRoutes);

app.use(errorHandler);

export default app;