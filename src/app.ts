// src/app.ts
import "dotenv/config";
import express, { type Express } from "express";
import cors from "cors";
import authRoutes from "./routes/authRoutes.ts";
import serviceRoutes from "./routes/serviceRoutes.ts";
import orderRoutes from "./routes/orderRoutes.ts";
import userRoutes from "./routes/userRoutes.ts";

const app: Express = express();
const port = process.env.PORT || 2112;

app.use(cors());
app.use(express.json());


app.use(authRoutes);
app.use(serviceRoutes);
app.use(orderRoutes);
app.use(userRoutes);

// error handler (mis. file terlalu besar / bukan gambar) -> tetap JSON
app.use((err: any, req: any, res: any, next: any) => {
  res.status(err.http_code || 400).json({
    success: false,
    message: err.code === "LIMIT_FILE_SIZE" ? "Ukuran gambar maksimal 2MB!" : err.message,
  });
});

export default app;
app.listen(port, () => {
  console.log(`Shoeclean Backend berjalan di port ${port}`);
});