import { useState } from "react";

// Replace this with Vadivel's live Render URL once deployed:
// e.g. "https://briefready-backend.onrender.com/analyze"
const API_URL = "https://briefready-nexra.onrender.com/analyze";

const SAMPLE_MESSAGE =
  "Hi, I need a modern website for my bakery ASAP. Should look clean and have a menu page and contact form.";

export default function App() {
  const [message, setMessage] = useState(SAMPLE_MESSAGE);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [activeTab, setActiveTab] = useState("whatsapp");
  const [copied, setCopied] = useState(false);
  const [deliverables, setDeliverables] = useState([]);

  const handleAnalyze = async () => {
    if (!message.trim()) {
      setError("Please paste a client message first.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      });
      if (!res.ok) throw new Error(`Server error (${res.status})`);
      const data = await res.json();
      setResult(data);
      setDeliverables(data.deliverables || []);
    } catch (err) {
      setError(err.message || "Could not connect to backend API.");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const updateDeliverable = (index, value) => {
    const updated = [...deliverables];
    updated[index] = value;
    setDeliverables(updated);
  };

  const getRiskColor = (score) => {
    if (score >= 70) return "bg-red-500 text-red-700";
    if (score >= 40) return "bg-amber-500 text-amber-700";
    return "bg-emerald-500 text-emerald-700";
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <header className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">BriefReady</h1>
            <p className="text-sm text-slate-500">
              Turn vague client messages into verified project briefs — Team NEXRA
            </p>
          </div>
          {result && (
            <div className="bg-white border border-slate-200 rounded-xl px-4 py-2 shadow-sm flex items-center gap-3">
              <span className="text-xs font-medium text-slate-500 uppercase">
                Scope Risk Score
              </span>
              <span
                className={`text-lg font-bold ${
                  result.risk_score >= 70
                    ? "text-red-600"
                    : result.risk_score >= 40
                    ? "text-amber-600"
                    : "text-emerald-600"
                }`}
              >
                {result.risk_score}/100
              </span>
            </div>
          )}
        </header>

        {/* Main 2-column workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* LEFT: Input */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col">
            <label className="text-sm font-semibold text-slate-700 mb-2">
              Paste Client Request (WhatsApp, Email, DM)
            </label>
            <textarea
              className="w-full h-52 p-3 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Paste the messy client message here..."
            />
            <div className="mt-4 flex items-center justify-between">
              <button
                onClick={handleAnalyze}
                disabled={loading}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-sm px-5 py-2.5 rounded-xl transition disabled:opacity-50"
              >
                {loading ? "Analyzing..." : "Analyze Brief"}
              </button>
              <button
                onClick={() => setMessage(SAMPLE_MESSAGE)}
                className="text-xs text-slate-500 hover:text-indigo-600 underline"
              >
                Load sample
              </button>
            </div>
            {error && (
              <p className="mt-3 text-sm text-red-600 bg-red-50 p-2 rounded-lg">
                {error}
              </p>
            )}

            {/* Risk bar */}
            {result && (
              <div className="mt-6 pt-4 border-t border-slate-100">
                <div className="flex justify-between text-xs font-medium text-slate-600 mb-1">
                  <span>Clarity &amp; Risk Level</span>
                  <span>{result.risk_score}% Risk</span>
                </div>
                <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      getRiskColor(result.risk_score).split(" ")[0]
                    }`}
                    style={{ width: `${result.risk_score}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* RIGHT: Output */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
            {!result ? (
              <div className="h-full flex items-center justify-center text-slate-400 text-sm py-20">
                Paste a message and click &ldquo;Analyze Brief&rdquo; to see the draft brief.
              </div>
            ) : (
              <div className="space-y-5">
                {/* Confirmed */}
                <section>
                  <h2 className="text-sm font-semibold text-emerald-700 mb-2">
                    Confirmed Requirements ({result.confirmed?.length || 0})
                  </h2>
                  <div className="space-y-2">
                    {result.confirmed?.map((c, idx) => (
                      <div
                        key={idx}
                        className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-sm"
                      >
                        <p className="font-medium text-slate-800">{c.item}</p>
                        {c.quote && (
                          <p className="text-xs text-emerald-800 mt-1 italic">
                            &ldquo;{c.quote}&rdquo;
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </section>

                {/* Unclear */}
                <section>
                  <h2 className="text-sm font-semibold text-amber-700 mb-2">
                    Unclear Wording ({result.unclear?.length || 0})
                  </h2>
                  <div className="space-y-2">
                    {result.unclear?.map((u, idx) => (
                      <div
                        key={idx}
                        className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-sm"
                      >
                        <span className="font-semibold text-amber-900">
                          &ldquo;{u.word}&rdquo;
                        </span>
                        <span className="text-slate-600"> — {u.reason}</span>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Missing */}
                <section>
                  <h2 className="text-sm font-semibold text-red-700 mb-2">
                    Missing Decisions ({result.missing?.length || 0})
                  </h2>
                  <ul className="list-disc list-inside text-sm text-slate-700 space-y-1">
                    {result.missing?.map((m, idx) => (
                      <li key={idx}>{m}</li>
                    ))}
                  </ul>
                </section>

                {/* Editable Deliverables Checklist */}
                <section>
                  <h2 className="text-sm font-semibold text-slate-800 mb-2">
                    Deliverables Checklist (Editable)
                  </h2>
                  <div className="space-y-2">
                    {deliverables.map((d, idx) => (
                      <input
                        key={idx}
                        type="text"
                        value={d}
                        onChange={(e) => updateDeliverable(idx, e.target.value)}
                        className="w-full p-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    ))}
                  </div>
                </section>

                {/* Client Questions + Copy */}
                <section className="pt-3 border-t border-slate-100">
                  <div className="flex items-center justify-between mb-2">
                    <h2 className="text-sm font-semibold text-slate-800">
                      Questions for Client
                    </h2>
                    <div className="flex gap-1 bg-slate-100 p-1 rounded-lg">
                      {["whatsapp", "email", "checklist"].map((tab) => (
                        <button
                          key={tab}
                          onClick={() => setActiveTab(tab)}
                          className={`px-2.5 py-1 text-xs rounded-md capitalize font-medium transition ${
                            activeTab === tab
                              ? "bg-white text-indigo-700 shadow-sm"
                              : "text-slate-600"
                          }`}
                        >
                          {tab}
                        </button>
                      ))}
                    </div>
                  </div>
                  <pre className="whitespace-pre-wrap bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-700 font-sans">
                    {result.questions?.[activeTab] || ""}
                  </pre>
                  <button
                    onClick={() =>
                      handleCopy(result.questions?.[activeTab] || "")
                    }
                    className="mt-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium px-4 py-2 rounded-lg transition"
                  >
                    {copied ? "Copied!" : `Copy ${activeTab} questions`}
                  </button>
                </section>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
