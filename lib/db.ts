import "server-only";
import mongoose from "mongoose";
import { storageUri } from "./storage/config";

let pending: Promise<typeof mongoose> | undefined;
export async function connect() {
  if (mongoose.connection.readyState === 1) return;
  const uri = storageUri(process.env.MONGODB_URI);
  pending ??= mongoose.connect(uri, { serverSelectionTimeoutMS: 6000, maxPoolSize: 10 })
    .finally(() => { pending = undefined; });
  await pending;
}
