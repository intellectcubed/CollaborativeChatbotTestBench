import Panel from "./Panel.jsx";
import { count, duration, money } from "./usageFormat.js";

// The top banner: the title, the global Live Calendar checkbox, and model use since the last Reset.
// Line one is the chatbot's models (Batch rows and Bot tab messages): tokens, cost, and time waiting on the model.
// Line two is the bot's own tester and judge models, and the budget (all money the bot has spent, never reset).
export default function Banner({ live, setLiveSetting, liveError, usage, chatTokens, resetUsage, usageError, blocked, theme, toggleTheme }) {
  const t = chatTokens;
  return (
    <header className="banner">
      <div className="title">
        <h1>Chatbot Testing Workbench</h1>
        <button type="button" className="theme" onClick={toggleTheme}>{theme === "light" ? "Dark theme" : "Light theme"}</button>
        <label className="live">
          <input type="checkbox" checked={live} disabled={blocked}
            onChange={e => setLiveSetting(e.target.checked)} />
          Live Calendar
          <span className="status">{live ? "changes apply to the test calendar" : "off: calendar is only previewed"}</span>
        </label>
      </div>
      <Panel title="Model usage">
        <div className="usage">
          <span title="The chatbot's model calls (Batch rows and Bot tab messages), added up from each message's trace">
            Chatbot tokens in <b>{count(t.input)}</b></span>
          <span>out <b>{count(t.output)}</b></span>
          <span title={t.unpriced ? `${t.unpriced} call(s) had no price in the chatbot and add nothing to the cost`
            : "The chatbot's own cost for each call"}>
            cost <b>{money(t.cost)}</b>{t.unpriced ? <span className="err"> +{t.unpriced} unpriced</span> : null}
          </span>
          <span title="Time spent waiting on the model, summed over every call">model time <b>{duration(t.ms)}</b></span>
          <span className="status">
            {count(t.calls)} call{t.calls === 1 ? "" : "s"} · {t.messages} message{t.messages === 1 ? "" : "s"} since reset
          </span>
          <button onClick={resetUsage}>Reset</button>
        </div>
        <div className="usage">
          {usage && usage.key_set === false ? (
            <span className="status">Bot models: no API key set, the bot is off.</span>
          ) : (
            <>
              <span title="The bot's own tester and judge models">Bot tokens in <b>{count(usage?.tokens_in)}</b></span>
              <span>out <b>{count(usage?.tokens_out)}</b></span>
              <span>cost <b>{money(usage?.usd)}</b></span>
              <span>model time <b>{duration(usage?.ms)}</b></span>
              <span title="All money the bot has spent: Reset does not clear it">
                Budget <b>{money(usage?.spent_usd)}</b> of {money(usage?.cap_usd)}</span>
            </>
          )}
        </div>
        {(liveError || usageError) && <p className="err">{liveError || usageError}</p>}
      </Panel>
    </header>
  );
}
