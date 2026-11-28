export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-4 text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>SmogSathi AI — PromptWars Virtual Challenge 6</p>
        <p>
          Preferences are stored locally in your browser. Live AQI and Gemini responses require backend integration.
        </p>
      </div>
    </footer>
  );
}
