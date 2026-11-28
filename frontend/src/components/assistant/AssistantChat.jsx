import { useEffect, useState } from "react";
import Card from "../common/Card.jsx";
import { MessageSquareIcon, SendIcon } from "../common/Icons.jsx";
import StateNotice from "../common/StateNotice.jsx";
import StatusBadge from "../common/StatusBadge.jsx";
import { CHAT_STARTER_PROMPTS } from "../../data/airQualityGuidance.js";
import {
  fetchAssistantStatus,
  sendAssistantMessage,
} from "../../services/apiClient.js";

export default function AssistantChat({
  selectedLocation,
  airQualityData,
  profile,
  recommendations,
  isOnline,
  apiStatus,
}) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [errorState, setErrorState] = useState(null);
  const [lastFailedPrompt, setLastFailedPrompt] = useState("");
  const [aiStatus, setAiStatus] = useState({
    checked: false,
    configured: true,
    model: null,
  });

  const isOffline = !isOnline || apiStatus === "offline";

  useEffect(() => {
    if (isOffline) return;
    const controller = new AbortController();

    fetchAssistantStatus(controller.signal)
      .then((res) => {
        setAiStatus({
          checked: true,
          configured: Boolean(res?.configured),
          model: res?.model || null,
        });
      })
      .catch(() => {
        // Ignore abort/transient errors; chat submission handles errors directly
      });

    return () => controller.abort();
  }, [isOffline]);

  const submitPrompt = async (promptText, { isRetry = false } = {}) => {
    const trimmed = promptText.trim();
    if (trimmed.length < 2 || isSending) return;

    const priorHistory = messages.slice(-6).map((msg) => ({
      role: msg.role,
      text: msg.text,
    }));

    if (!isRetry) {
      setMessages((prev) => [
        ...prev,
        {
          id: `user-${Date.now()}`,
          role: "user",
          text: trimmed,
        },
      ]);
      setInput("");
    }

    setErrorState(null);
    setLastFailedPrompt("");

    if (isOffline) {
      setLastFailedPrompt(trimmed);
      setErrorState({
        variant: "offline",
        title: "Gemini AI unavailable offline",
        message:
          "You are offline or the backend server is unreachable. Your deterministic action plan, indoor air, and commute recommendations above remain available.",
      });
      return;
    }

    setIsSending(true);
    try {
      const response = await sendAssistantMessage({
        message: trimmed,
        history: priorHistory,
        location: selectedLocation,
        airQuality: airQualityData,
        profile,
        recommendations,
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-${Date.now()}`,
          role: "assistant",
          text: response.reply,
          meta: {
            model: response.model,
            dataStatus: response.dataStatus,
          },
        },
      ]);
    } catch (error) {
      setLastFailedPrompt(trimmed);
      if (error.code === "AI_NOT_CONFIGURED" || error.status === 503) {
        setAiStatus((prev) => ({ ...prev, checked: true, configured: false }));
        setErrorState({
          variant: "unavailable",
          title: "Gemini AI key not configured on server",
          message:
            "Add GEMINI_API_KEY in backend/.env to enable live Gemini replies. The deterministic recommendation engine above continues working normally.",
        });
      } else {
        setErrorState({
          variant: "error",
          title: "Unable to get Gemini AI response",
          message: `${error.message || "AI service unavailable right now."} Deterministic recommendations above remain available.`,
        });
      }
    } finally {
      setIsSending(false);
    }
  };

  const handleFormSubmit = (event) => {
    event.preventDefault();
    submitPrompt(input);
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      submitPrompt(input);
    }
  };

  const badgeProps = isOffline
    ? { status: "offline", label: "Offline" }
    : aiStatus.checked && !aiStatus.configured
      ? { status: "neutral", label: "Key Required" }
      : { status: "online", label: aiStatus.model || "Gemini Ready" };

  return (
    <Card
      id="assistant-chat-heading"
      title="SmogSathi AI Assistant"
      subtitle={`Powered by Gemini · Context: ${selectedLocation.label}`}
      icon={MessageSquareIcon}
      headerAction={
        <div className="flex items-center gap-2">
          <StatusBadge status={badgeProps.status} label={badgeProps.label} />
          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setMessages([]);
                setErrorState(null);
                setLastFailedPrompt("");
              }}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Clear
            </button>
          )}
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        {aiStatus.checked && !aiStatus.configured && !isOffline && (
          <StateNotice
            variant="unavailable"
            title="Gemini API key not configured in backend/.env"
            message="Set GEMINI_API_KEY on the backend server to activate conversational replies. Your deterministic action plan, indoor air, and commute recommendations remain active."
          />
        )}

        {!airQualityData && (
          <p className="rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs text-amber-950">
            Live Open-Meteo data is not loaded yet—the assistant will clearly
            note missing live readings when answering.
          </p>
        )}

        <div
          aria-live="polite"
          aria-label="Assistant conversation history"
          className="max-h-80 min-h-48 space-y-3 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-4"
        >
          {messages.length === 0 ? (
            <div className="space-y-3">
              <p className="text-xs font-medium text-slate-600">
                Ask Gemini about your local air quality, daily routines, indoor
                air hacks, or sustainable travel alternatives:
              </p>
              <div className="flex flex-col gap-2">
                {CHAT_STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => submitPrompt(prompt)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-left text-xs font-medium text-slate-800 transition-colors hover:border-teal-300 hover:bg-teal-50/40"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${
                  msg.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === "user"
                      ? "bg-teal-700 text-white"
                      : "border border-slate-200 bg-white text-slate-900"
                  }`}
                >
                  <p>{msg.text}</p>
                  {msg.meta?.model && (
                    <p className="mt-2 border-t border-slate-100 pt-1 text-[10px] font-medium text-slate-500">
                      {msg.meta.model} · Context AQI: {msg.meta.dataStatus}
                    </p>
                  )}
                </div>
              </div>
            ))
          )}

          {isSending && (
            <div className="flex justify-start">
              <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-600">
                Generating tailored guidance with Gemini...
              </div>
            </div>
          )}
        </div>

        {errorState && (
          <StateNotice
            variant={errorState.variant}
            title={errorState.title}
            message={errorState.message}
            actionLabel={lastFailedPrompt ? "Retry Question" : undefined}
            onAction={
              lastFailedPrompt
                ? () => submitPrompt(lastFailedPrompt, { isRetry: true })
                : undefined
            }
          />
        )}

        <form onSubmit={handleFormSubmit} className="space-y-2">
          <label htmlFor="assistant-chat-input" className="sr-only">
            Ask SmogSathi AI a question
          </label>
          <textarea
            id="assistant-chat-input"
            rows={2}
            maxLength={1000}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about local smog conditions, indoor hacks, or commute impact..."
            className="w-full resize-none rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
          />
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-slate-500">
              Enter to send · Shift+Enter for new line
            </span>
            <button
              type="submit"
              disabled={input.trim().length < 2 || isSending}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <SendIcon className="h-3.5 w-3.5" />
              <span>{isSending ? "Sending..." : "Send"}</span>
            </button>
          </div>
        </form>
      </div>
    </Card>
  );
}
