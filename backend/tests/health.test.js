import http from "node:http";
import { PassThrough } from "node:stream";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";

function invokeApp(app, { method = "GET", url = "/", headers = {}, body } = {}) {
  return new Promise((resolve, reject) => {
    const socket = new PassThrough();
    const req = new http.IncomingMessage(socket);
    const rawBody =
      body === undefined ? "" : typeof body === "string" ? body : JSON.stringify(body);
    req.method = method;
    req.url = url;
    req.headers = {
      host: "localhost",
      ...(rawBody
        ? {
            "content-type": "application/json",
            "content-length": String(Buffer.byteLength(rawBody)),
          }
        : {}),
      ...headers,
    };

    const res = new http.ServerResponse(req);
    const chunks = [];

    res.write = (chunk, encoding, cb) => {
      if (chunk) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, encoding));
      }
      if (typeof encoding === "function") encoding();
      if (typeof cb === "function") cb();
      return true;
    };

    res.end = (chunk, encoding, cb) => {
      if (chunk) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, encoding));
      }
      const rawBody = Buffer.concat(chunks).toString("utf8");
      let body = rawBody;
      try {
        body = rawBody ? JSON.parse(rawBody) : null;
      } catch {
        // Keep raw string when response is not JSON
      }

      if (typeof encoding === "function") encoding();
      if (typeof cb === "function") cb();

      resolve({
        status: res.statusCode,
        headers: res.getHeaders(),
        body,
      });
      return res;
    };

    if (rawBody) req.push(rawBody);
    req.push(null);
    app.handle(req, res, reject);
  });
}

describe("GET /api/v1/health", () => {
  const app = createApp();

  it("returns 200 OK with service metadata and no secrets", async () => {
    const response = await invokeApp(app, { url: "/api/v1/health" });

    expect(response.status).toBe(200);
    expect(response.body.status).toBe("ok");
    expect(response.body.service).toBe("smogsathi-backend");
    expect(typeof response.body.timestamp).toBe("string");
    expect(typeof response.body.uptimeSeconds).toBe("number");
    expect(response.body).not.toHaveProperty("geminiApiKey");
  });

  it("returns 404 JSON for unknown routes", async () => {
    const response = await invokeApp(app, { url: "/api/v1/nonexistent" });

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("NOT_FOUND");
  });

  it("rejects malformed coordinate input at the air-quality route", async () => {
    const response = await invokeApp(app, {
      url: "/api/v1/air-quality?latitude=28.6north&longitude=77.2",
    });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("INVALID_COORDINATES");
  });

  it("returns client errors for malformed and oversized JSON requests", async () => {
    const malformed = await invokeApp(app, {
      method: "POST",
      url: "/api/v1/assistant/chat",
      body: "{invalid",
    });
    const oversized = await invokeApp(app, {
      method: "POST",
      url: "/api/v1/assistant/chat",
      body: { message: "x".repeat(40 * 1024) },
    });

    expect(malformed.status).toBe(400);
    expect(malformed.body.error.code).toBe("INVALID_JSON");
    expect(oversized.status).toBe(413);
    expect(oversized.body.error.code).toBe("REQUEST_TOO_LARGE");
  });

  it("validates the location search route before calling upstream services", async () => {
    const response = await invokeApp(app, {
      url: "/api/v1/locations/search?q=x",
    });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("INVALID_LOCATION_QUERY");
  });
});
