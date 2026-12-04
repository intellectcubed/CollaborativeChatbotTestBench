import Panel from "../../components/Panel.jsx";

// Run Selected sends the highlighted (blue) row. Run All Checked starts at it and runs each checked row below it.
export default function RunPanel({ runSelected, runAllChecked, selectedDisabled, allDisabled,
                                  adminMode, setAdminMode, adminWait, setAdminWait }) {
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
    </Panel>
  );
}
