// Where bookings are kept between restarts: MongoDB when MONGO_URI is set, otherwise nowhere.
export async function openStore(uri, log = console.log) {
  if (!uri) { log("MONGO_URI isn't set, so bookings are kept in memory and a restart clears them."); return { rows: [], keep() {}, async close() {} }; }
  const { MongoClient } = await import("mongodb"), client = new MongoClient(uri, { serverSelectionTimeoutMS: 8000 });
  try {
    await client.connect(); const c = client.db().collection("porter_bookings"); await c.createIndex({ gone: 1 }, { expireAfterSeconds: 0 }); // MongoDB deletes old bookings by itself
    const rows = (await c.find({ gone: { $gt: new Date() } }).toArray()).map(({ _id, gone, ...b }) => b); log(`MongoDB is connected. ${rows.length} bookings loaded.`); let last = Promise.resolve();
    // One write at a time, so a slow early write can never land on top of a later one.
    const keep = (b, id) => { last = last.then(() => (b ? c.replaceOne({ _id: id }, { ...b, gone: new Date(b.arrives + 30 * 60_000) }, { upsert: true }) : c.deleteOne({ _id: id }))).catch((e) => log(`MongoDB didn't save booking ${id}: ${e.message}`)); };
    return { rows, keep, async close() { await last; await client.close(); } };
  } catch (e) { log(`MongoDB didn't answer (${e.message}). Bookings are kept in memory until the next start.`); await client.close().catch(() => {}); return { rows: [], keep() {}, async close() {} }; }
}
