import { StorageConfigError } from "./config";

// Only return fixed categories. Driver errors can include credentials or user data.
export function storageFailure(error: unknown) {
  if (error instanceof StorageConfigError) return "configuration";
  if (!(error instanceof Error)) return "unknown";
  const code = "code" in error ? error.code : undefined;
  if (code === 18 || /authentication failed|bad auth/i.test(error.message)) return "authentication";
  if (code === 13) return "permissions";
  if (code === 73 || error.name === "MongoParseError") return "configuration";
  if (/querySrv|queryTxt|ENOTFOUND|EAI_AGAIN|ESERVFAIL/i.test(error.message)) return "dns";
  if (/SSL|TLS|certificate/i.test(error.message)) return "tls";
  if (/ServerSelection|Network|Timeout/.test(error.name)) return "connection";
  return "unknown";
}
