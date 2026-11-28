import http from "node:http";
import { PassThrough } from "node:stream";
import { describe, expect, it, vi } from "vitest";
import express from "express";
import { errorHandler } from "../src/middleware/errorHandler.js";
import { createRateLimiter } from "../src/middleware/rateLimiter.js";
import { createAssistantRouter } from "../src/routes/assistant.routes.js";
import {
  SYSTEM_INSTRUCTION,
  generateAssistantReply,
  validateChatRequest,
} from "../src/services/geminiService.js";

function invokeJsonRoute(app, { method = "POST", url, body }) {
  return new Promise((resolve, reject) => {
    const socket = new PassThrough();
    const req = new http.IncomingMessage(socket);
    const rawBody = body === undefined ? "" : JSON.stringify(body);

    req.method = method;
    req.url = url;
    req.headers = {
      host: "localhost",
      "content-type": "application/json",
      "content-length": String(Buffer.byteLength(rawBody)),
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
      const text = Buffer.concat(chunks).toString("utf8");
      let parsed = text;
      try {
        parsed = text ? JSON.parse(text) : null;
      } catch {
        // Leave raw text
      }
      if (typeof encoding === "function") encoding();
      if (typeof cb === "function") cb();
      resolve({ status: res.statusCode, body: parsed });
      return res;
    };

    if (rawBody) req.push(rawBody);
    req.push(null);
    app.handle(req, res, reject);
  });
}

describe("geminiService", () => {
  it("rejects missing or empty user messages", () => {
    expect(() => validateChatRequest({})).toThrow();
    expect(() => validateChatRequest({ message: " " })).toThrow();
    expect(() =>
      validateChatRequest({ message: "x".repeat(1001) })
    ).toThrow();
  });

  it("returns 503 AI_NOT_CONFIGURED when GEMINI_API_KEY is missing or placeholder", async () => {
    await expect(
      generateAssistantReply(
        { message: "Should we go for a run?" },
        { apiKey: "your_gemini_api_key_here" }
      )
    ).rejects.toMatchObject({
      statusCode: 503,
      code: "AI_NOT_CONFIGURED",
    });
  });

  it("sends structured context, system_instruction, and x-goog-api-key header to Gemini", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: "Current US AQI is 238 (Very Unhealthy). Move workouts indoors.",
                },
              ],
            },
          },
        ],
      }),
    });

    const result = await generateAssistantReply(
      {
        message: "Is it safe for my kids to play outside?",
        location: { label: "New Delhi (NCR)", latitude: 28.61, longitude: 77.21 },
        airQuality: {
          retrievedAt: new Date().toISOString(),
          current: {
            time: "2026-11-28T01:00",
            indices: { usAqi: { value: 238 }, europeanAqi: { value: 146 } },
            pollutants: { pm2_5: { value: 210 }, pm10: { value: 240 } },
          },
        },
        profile: {
          isConfigured: true,
          householdSize: 4,
          sensitiveGroups: ["children"],
          commuteMode: "car",
        },
        recommendations: [
          {
            categoryLabel: "Outdoor Activity & Routine",
            priority: "critical",
            title: "Move exercise indoors",
            action: "Replace outdoor sports with indoor movement.",
            expectedBenefit: "Reduces fine particulate inhalation.",
            benefitType: "qualitative",
          },
        ],
      },
      {
        fetchImpl: fetchMock,
        apiKey: "test-secret-key",
        model: "gemini-3.8-flash",
      }
    );

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toContain("gemini-3.8-flash:generateContent");
    expect(url).not.toContain("test-secret-key");
    expect(options.headers["x-goog-api-key"]).toBe("test-secret-key");

    const sentBody = JSON.parse(options.body);
    expect(sentBody.system_instruction.parts[0].text).toBe(SYSTEM_INSTRUCTION);
    expect(sentBody.contents).toHaveLength(1);
    expect(sentBody.contents[0].role).toBe("user");
    expect(sentBody.generationConfig).not.toHaveProperty("temperature");
    expect(sentBody.contents[0].parts[0].text).toContain("New Delhi (NCR)");
    expect(sentBody.contents[0].parts[0].text).toContain("238");
    expect(sentBody.contents[0].parts[0].text).toContain("Move exercise indoors");
    expect(result.reply).toContain("238");
    expect(result.dataStatus).toBe("available");
  });

  it("maps upstream timeout errors to 504 AI_TIMEOUT", async () => {
    const timeoutErr = new Error("Timed out");
    timeoutErr.name = "TimeoutError";
    const fetchMock = vi.fn().mockRejectedValue(timeoutErr);

    await expect(
      generateAssistantReply(
        { message: "Explain today's smog" },
        { fetchImpl: fetchMock, apiKey: "test-secret-key" }
      )
    ).rejects.toMatchObject({
      statusCode: 504,
      code: "AI_TIMEOUT",
    });
  });
});

describe("POST /api/v1/assistant/chat route", () => {
  it("enforces rate limiting and returns 429 after maxRequests", async () => {
    const testApp = express();
    testApp.use(express.json({ limit: "32kb" }));
    const limiter = createRateLimiter({ windowMs: 60000, maxRequests: 2 });
    const mockReply = vi.fn().mockResolvedValue({
      reply: "Test response",
      model: "gemini-3.8-flash",
      generatedAt: new Date().toISOString(),
      dataStatus: "unavailable",
    });

    testApp.use(
      "/api/v1/assistant",
      createAssistantRouter({ rateLimiter: limiter, generateReply: mockReply })
    );
    testApp.use(errorHandler);

    const r1 = await invokeJsonRoute(testApp, {
      url: "/api/v1/assistant/chat",
      body: { message: "First question" },
    });
    const r2 = await invokeJsonRoute(testApp, {
      url: "/api/v1/assistant/chat",
      body: { message: "Second question" },
    });
    const r3 = await invokeJsonRoute(testApp, {
      url: "/api/v1/assistant/chat",
      body: { message: "Third question" },
    });

    expect(r1.status).toBe(200);
    expect(r2.status).toBe(200);
    expect(r3.status).toBe(429);
    expect(r3.body.error.code).toBe("RATE_LIMIT_EXCEEDED");
  });

  it("returns 400 validation error for invalid message without hitting Gemini", async () => {
    const testApp = express();
    testApp.use(express.json({ limit: "32kb" }));
    testApp.use("/api/v1/assistant", createAssistantRouter());
    testApp.use(errorHandler);

    const res = await invokeJsonRoute(testApp, {
      url: "/api/v1/assistant/chat",
      body: { message: "" },
    });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("INVALID_MESSAGE");
  });
});
