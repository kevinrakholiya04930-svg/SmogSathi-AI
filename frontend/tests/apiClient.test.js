import { afterEach, describe, expect, it, vi } from "vitest";
import { sendAssistantMessage } from "../src/services/apiClient.js";

describe("apiClient assistant communication", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("posts structured context to /api/v1/assistant/chat", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        reply: "Move vigorous exercise indoors.",
        model: "gemini-2.5-flash",
      }),
    });
    globalThis.fetch = fetchMock;

    const payload = {
      message: "What should we do today?",
      history: [{ role: "user", text: "Hi" }],
      location: { label: "New Delhi (NCR)", latitude: 28.61, longitude: 77.21 },
      airQuality: { current: { indices: { usAqi: { value: 220 } } } },
      profile: { isConfigured: true, householdSize: 4 },
      recommendations: [{ title: "Move exercise indoors" }],
    };

    const res = await sendAssistantMessage(payload);

    expect(res.reply).toBe("Move vigorous exercise indoors.");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/v1/assistant/chat");
    expect(options.method).toBe("POST");
    expect(JSON.parse(options.body)).toMatchObject(payload);
  });

  it("propagates backend error status and code when AI is unavailable", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 503,
      json: async () => ({
        error: {
          code: "AI_NOT_CONFIGURED",
          message: "Gemini AI service is not configured.",
        },
      }),
    });

    await expect(
      sendAssistantMessage({ message: "Hello" })
    ).rejects.toMatchObject({
      status: 503,
      code: "AI_NOT_CONFIGURED",
    });
  });
});
