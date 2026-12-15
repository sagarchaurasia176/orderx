import "server-only";
import mongoose from "mongoose";

let pending: Promise<typeof mongoose> | undefined;
export async function connect() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("Storage is not configured.");
  if (mongoose.connection.readyState === 1) return;
  pending ??= mongoose.connect(uri, { serverSelectionTimeoutMS: 6000, maxPoolSize: 10 })
    .finally(() => { pending = undefined; });
  await pending;
}
