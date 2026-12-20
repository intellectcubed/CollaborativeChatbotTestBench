import Panel from "../../components/Panel.jsx";

const EFFORTS = {
  anthropic: ["", "low", "medium", "high", "max"],
  openrouter: ["", "none", "minimal", "low", "medium", "high", "xhigh"],
};

// Run Selected sends the highlighted (blue) row. Run All Checked starts at it and runs each checked row below it.
// The model box picks one model for every call of every message in the run. Blank: config/llm.toml, as before.
export default function RunPanel({ runSelected, runAllChecked, selectedDisabled, allDisabled,
                                  adminMode, setAdminMode, adminWait, setAdminWait,
                                  llmSource, setLlmSource, llmModel, setLlmModel, llmEffort, setLlmEffort, llmModels }) {
  const chosen = llmModel.trim();
  return (
    <Panel title="Run">
      <button onClick={runSelected} disabled={selectedDisabled}>Run Selected</button>
      <button onClick={runAllChecked} disabled={allDisabled}>Run All Checked</button>
      <label>Admin questions
        <select value={adminMode} onChange={e => setAdminMode(e.target.value)}>
          <option value="regression">Regression: record and continue</option>
          <option value="human">Human: wait for the admin's answer</option>
        </select>
      </label>
      {adminMode === "human" && (
        <label>wait up to <input type="number" min="1" value={adminWait} style={{ width: "4em" }}
          onChange={e => setAdminWait(e.target.value)} /> min</label>
      )}
      <label>Model for the run
        <select value={llmSource} onChange={e => { setLlmSource(e.target.value); setLlmEffort(""); }}>
          <option value="anthropic">anthropic</option>
          <option value="openrouter">openrouter</option>
        </select>
      </label>
      <label>model
        <input list="run-models" value={llmModel} placeholder="config/llm.toml" style={{ width: "16em" }}
          onChange={e => setLlmModel(e.target.value)} />
        <datalist id="run-models">
          {(llmModels[llmSource] || []).map(m => <option key={m} value={m} />)}
        </datalist>
      </label>
      <label>effort
        <select value={llmEffort} onChange={e => setLlmEffort(e.target.value)}>
          {(EFFORTS[llmSource] || EFFORTS.anthropic).map(e => <option key={e} value={e}>{e || "(none)"}</option>)}
        </select>
      </label>
      <span className="muted">
        {chosen ? `every call in the run uses ${llmSource} ${chosen}` : "each call uses config/llm.toml"}
        {llmModels.errors?.length ? ` · model list: ${llmModels.errors.join("; ")}` : ""}
      </span>
    </Panel>
  );
}
