import { createApp } from "./app.js"; import { openStore } from "./store.js";
try { process.loadEnvFile?.(); } catch { /* no .env file, which is fine */ }
const port = Number(process.env.PORT) || 5000, store = await openStore(process.env.MONGO_URI), server = createApp({ store });
server.listen(port, () => console.log(`Coolie Booking is on http://localhost:${port}`));
const stop = async () => { server.close(); server.closeAllConnections(); await store.close(); process.exit(0); }; process.on("SIGTERM", stop); process.on("SIGINT", stop);
