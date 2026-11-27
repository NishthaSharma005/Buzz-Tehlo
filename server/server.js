import "dotenv/config";
import app from "./app.js";
import connectDB from "./config/db.js";

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(
        `buzzTehlo server running in ${process.env.NODE_ENV || "development"} mode on http://localhost:${PORT}`
      );
    });
  } catch (error) {
    console.error("Failed to start buzzTehlo server:", error.message);
    process.exit(1);
  }
};

startServer();
