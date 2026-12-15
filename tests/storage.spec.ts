import { expect, test } from "@playwright/test";
import { storageUri } from "../lib/storage/config";
import { storageFailure } from "../lib/storage/diagnostics";

test("preserves Atlas credentials, explicit database and options", () => {
  const uri = "mongodb+srv://owner:p%40ss@cluster.example.com/orderx?retryWrites=true&w=majority";
  expect(storageUri("  " + uri + "\r\n")).toBe(uri);
  expect(storageUri("mongodb://localhost:27017")).toBe("mongodb://localhost:27017");
});

test("rejects a pasted assignment or line continuation without exposing the URI", () => {
  const uri = "mongodb+srv://cluster.example.com/orderx";
  for (const input of [undefined, "", "MONGODB_URI=" + uri, uri + "\\", uri + "\\\r\n\\"]) {
    const error = (() => {
      try { storageUri(input); } catch (error) { return error; }
    })();
    expect(storageFailure(error)).toBe("configuration");
    expect(String(error)).not.toContain("cluster.example.com");
  }
});

test("business read diagnostics return only fixed categories", () => {
  expect(storageFailure(new Error("bad auth: private details"))).toBe("authentication");
  expect(storageFailure(Object.assign(new Error(), { code: 13 }))).toBe("permissions");
  expect(storageFailure(Object.assign(new Error(), { code: 73 }))).toBe("configuration");
  expect(storageFailure(new Error("querySrv ENOTFOUND host"))).toBe("dns");
  expect(storageFailure(new Error("TLS failure"))).toBe("tls");
  expect(storageFailure(Object.assign(new Error(), { name: "MongooseServerSelectionError" }))).toBe("connection");
  expect(storageFailure(new Error("private details"))).toBe("unknown");
});
