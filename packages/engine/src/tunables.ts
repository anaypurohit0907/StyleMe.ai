/**
 * Engine tuning surface — the named penalty/bonus constants from the
 * oracle-verdict rule work (T-084..T-086), centralized so the weight
 * optimizer (T-091, ml/scripts/weight_optimizer.ts) can search them
 * in-process. Values here are the consensus-reviewed numbers; mutating
 * them at runtime is search-only — production reads exactly these.
 */

export interface EngineTunables {
  /** F-O1 heat×formality: body-piece penalty at outdoor heat. */
  heatBody: number;
  /** F-O1 heat×formality: heavy-shoe penalty at heat. */
  heatShoes: number;
  /** T-226: per-piece penalty for a confident warm/heavy fabric at ≥26°. */
  heatFabric: number;
  /** T-226: cap on the stacked heat×fabric penalty per outfit. */
  heatFabricMax: number;
  /** T-229 F-P2: per-piece penalty for warm-season fabrics/sandals below 12°. */
  coldFabric: number;
  /** T-229 F-P2: cap on the stacked cold×fabric penalty per outfit. */
  coldFabricMax: number;
  /** T-299: per-piece penalty for shorts below 15° (skin exposure in the cold). */
  coldShorts: number;
  /** T-299: cap on the stacked cold×shorts penalty per outfit. */
  coldShortsMax: number;
  /** F-O1 gym≥24°: dressed-up body penalty. */
  gymBody: number;
  /** F-O1 gym≥24°: f3+ accessory penalty (oracle #35). */
  gymAccessory: number;
  /** F-O1 gym≥24°: f3+ shoes penalty (oracle #47). */
  gymShoes: number;
  /** F-O5: autumnal-palette damp at summer heat. */
  autumnDamp: number;
  /** T-086: warm-clash pair penalty (rust+yellow, orange+red). */
  warmClash: number;
  /** T-086: 3+ stacked warm chromatic tones. */
  warmStack: number;
  /** colorHarmony: complementary accent pop bonus. */
  accentPop: number;
  /** colorHarmony: tonal layering bonus. */
  tonalLayering: number;
  /** formalityRule: smart-casual deliberate twist bonus. */
  twistBonus: number;
  /** T-150: statement accessory at a quiet occasion — max loud penalty. */
  statementLoud: number;
  /** T-150: statement accessory at party — max evening bonus. */
  statementEvening: number;
  /** T-160: global scale on the (register × occasion) mismatch penalty. */
  registerScale: number;
}

export const TUNABLES: EngineTunables = {
  heatBody: 0.6,
  heatShoes: 0.4,
  heatFabric: 0.25,
  heatFabricMax: 0.75,
  coldFabric: 0.25,
  coldFabricMax: 0.75,
  coldShorts: 0.3,
  coldShortsMax: 0.75,
  gymBody: 0.6,
  gymAccessory: 0.4,
  gymShoes: 0.4,
  autumnDamp: 0.3,
  warmClash: 0.3,
  warmStack: 0.1,
  accentPop: 0.1,
  tonalLayering: 0.1,
  twistBonus: 0.1,
  statementLoud: 0.3,
  statementEvening: 0.2,
  registerScale: 1.0,
};
