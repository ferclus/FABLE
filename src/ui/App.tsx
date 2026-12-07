import { useState } from "react";

export default function App() {
  const [request, setRequest] = useState("");

  return (
    <main className="shell">
      <header className="topbar">
        <div className="brand-mark">F</div>
        <div>
          <h1>FABLE</h1>
          <p>Your web, understood.</p>
        </div>
        <span className="status">PREVIEW</span>
      </header>

      <section className="welcome">
        <span className="eyebrow">YOUR WEB ASSISTANT</span>
        <h2>What would you like to do?</h2>
        <p>Tell FABLE what you're looking for. We'll help you find your way.</p>
      </section>

      <section className="suggestions" aria-label="Example requests">
        <button onClick={() => setRequest("Where can I find my orders?")}>
          Find my orders <span>↗</span>
        </button>
        <button onClick={() => setRequest("Help me find the account settings.")}>
          Find account settings <span>↗</span>
        </button>
      </section>

      <form className="composer" onSubmit={(event) => event.preventDefault()}>
        <label htmlFor="request">YOUR REQUEST</label>
        <textarea
          id="request"
          value={request}
          onChange={(event) => setRequest(event.target.value)}
          placeholder="I want to find..."
          rows={3}
        />
        <button className="submit" type="submit" disabled={!request.trim()}>
          Continue <span>→</span>
        </button>
        <p className="note">FABLE will guide you. You stay in control.</p>
      </form>
    </main>
  );
}