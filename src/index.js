import app from "./app.js";
import { env } from "./config/env.js";
import { checkConnection, prisma } from "./db/client.js";

async function startServer() {
  try {
    await checkConnection();
    console.log("Connected to MySQL");

    const server = app.listen(env.PORT, () => {
      console.log(`Job Tracker running on http://localhost:${env.PORT}`);
    });

    const shutdown = () => {
      server.close(async () => {
        await prisma.$disconnect();
        process.exit(0);
      });
    };
    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);
  } catch (error) {
    console.error(`Startup failed: ${error.message}`);
    process.exit(1);
  }
}

startServer();