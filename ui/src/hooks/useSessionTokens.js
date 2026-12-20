import { useCallback, useRef, useState } from "react";

const ZERO = { input: 0, output: 0, cost: 0, ms: 0, unpriced: 0, calls: 0, messages: 0 };

// The chatbot's model use for this page session, added up from the totals the status answers carry for each message
// (Bot tab replies and Batch tab rows): tokens, cost, time waiting on the model, and calls with no price.
// Each trace is counted once, whichever event or row brings its totals. Reset sets everything to zero; traces
// already counted are not counted again.
export function useSessionTokens() {
  const [totals, setTotals] = useState(ZERO);
  const counted = useRef(new Set());

  const add = useCallback(items => {
    const sum = { ...ZERO };
    for (const { trace_id: id, tokens: t } of items) {
      if (!id || !t || counted.current.has(id)) continue;
      counted.current.add(id);
      sum.input += Number(t.input) || 0;
      sum.output += Number(t.output) || 0;
      sum.cost += Number(t.cost_usd) || 0;
      sum.ms += Number(t.ms) || 0;
      sum.unpriced += Number(t.unpriced) || 0;
      sum.calls += Number(t.calls) || 0;
      sum.messages += 1;
    }
    if (sum.messages) setTotals(t => Object.fromEntries(Object.keys(ZERO).map(k => [k, t[k] + sum[k]])));
  }, []);

  const reset = useCallback(() => setTotals(ZERO), []);

  return { totals, add, reset };
}
