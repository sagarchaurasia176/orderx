export class StorageConfigError extends Error {}

export function storageUri(value: string | undefined) {
  const uri = value?.trim();
  if (!uri || !/^mongodb(?:\+srv)?:\/\//i.test(uri)) {
    throw new StorageConfigError("Expected a MongoDB connection string.");
  }
  // A pasted line continuation can become part of the database name.
  // Reject malformed paths instead of silently picking a different database.
  const path = uri.split("?", 1)[0].slice(uri.indexOf("://") + 3);
  const slash = path.indexOf("/");
  if (/[\r\n]/.test(uri) || (slash >= 0 && path.slice(slash).includes("\\"))) {
    throw new StorageConfigError("Invalid MongoDB connection string.");
  }
  return uri;
}
