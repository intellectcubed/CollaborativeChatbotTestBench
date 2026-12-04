import { useEffect, useState } from "react";
import { call } from "../api.js";
import Panel from "../components/Panel.jsx";

// The Admin tab: the admin questions raised by test messages, and an answer box. Read and answer only: test
// questions are kept in the test system, so an answer here never reaches the real admin group.
export default function AdminTab() {
  const [view, setView] = useState({ questions: [], replies: [] });
  const [error, setError] = useState("");
  const [ref, setRef] = useState("");
  const [option, setOption] = useState(1);
  const [note, setNote] = useState("");
  const [result, setResult] = useState("");

  const load = async () => {
    try {
      setView(await call("/api/admin"));
      setError("");
    } catch (e) {
      setError(e.message);
    }
  };
  useEffect(() => {
    load();
    const timer = setInterval(load, 3000);
    return () => clearInterval(timer);
  }, []);

  const open = view.questions.filter(q => q.status === "open");
  const answer = async () => {
    try {
      const r = await call("/api/admin/reply", "POST", { ref, option: Number(option), note });
      setResult(`sent: ${r.status}${r.trace_id ? ` · trace ${r.trace_id}` : ""}`);
      setNote("");
      await load();
    } catch (e) {
      setResult(e.message);
    }
  };

  return (
    <section className="admin">
      <p className="status">Test questions only. An answer here is a test reply and is never posted to the real admin group.</p>
      {error && <p className="err">{error}</p>}
      <Panel title="Answer an open question">
        <label>Question
          <select value={ref} onChange={e => setRef(e.target.value)}>
            <option value="">choose a question</option>
            {open.map(q => <option key={q.ref} value={q.ref}>{q.ref} · squad {q.squad}</option>)}
          </select>
        </label>
        <label>Option <input type="number" min="1" value={option} style={{ width: "4em" }}
          onChange={e => setOption(e.target.value)} /></label>
        <label>Note (recorded, not acted on) <input value={note} onChange={e => setNote(e.target.value)} /></label>
        <button onClick={answer} disabled={!ref}>Send answer</button>
        {result && <p className="status">{result}</p>}
      </Panel>
      <h4>Questions</h4>
      <table className="grid">
        <tbody>
          <tr><th>Ref</th><th>Squad</th><th>Status</th><th>Chosen</th><th>Asked</th><th>Question and options</th></tr>
          {view.questions.map(q => (
            <tr key={q.ref}>
              <td>{q.ref}</td><td>{q.squad}</td><td>{q.status}</td><td>{q.chosen ?? ""}</td><td>{q.created_at}</td>
              <td><pre className="posted">{q.question ?? "(question text not found)"}</pre>
                {q.options.map((o, i) => <div key={i}>{i + 1}. {o}</div>)}
                <div>{q.options.length + 1}. No action</div><div>{q.options.length + 2}. Other</div></td>
            </tr>
          ))}
        </tbody>
      </table>
      <h4>Replies</h4>
      <table className="grid">
        <tbody>
          <tr><th>Received</th><th>Status</th><th>Ref</th><th>Option</th><th>Note length</th><th>Trace</th></tr>
          {view.replies.map((r, i) => (
            <tr key={i}>
              <td>{r.received_at}</td><td>{r.status}</td><td>{r.ref ?? ""}</td><td>{r.option ?? ""}</td>
              <td>{r.note_length}</td><td>{r.trace_id ?? ""}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
