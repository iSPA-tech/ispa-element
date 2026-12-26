/**
 * True when the gate runs against the Vue package. The behaviour changes of the December 2026 design review are in
 * Vue only so far. Until the shared behaviour is settled and ported, the other packages are gated on what they did
 * before: a gate that differs keeps the earlier actions in a `<name>.unported.ts` file beside it.
 */
export const reviewed = !process.env.GATE_ADAPTER || process.env.GATE_ADAPTER === 'vue'
