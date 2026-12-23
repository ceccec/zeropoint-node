/**
 * What --check concludes from a record and a fresh recomputation.
 *
 * AN ABSENT INSTRUMENT VOIDS, IT DOES NOT VERDICT. The header of qpu-agrees.mjs
 * states three answers, and `no lean on PATH` is named there as UNMEASURED for
 * the proof claims. The check nonetheless pushed every unmeasured claim onto
 * the failure list, so a runner without the toolchain reported 43 problems over
 * 50 claims — the word FAIL, the exit code of a refutation, and not one claim
 * refuted. lean:bounds had the same hole and says VOID; this says the same.
 *
 * A claim that cannot be measured is named and does not refute. A claim that
 * DISAGREES refutes, whatever else is unmeasured. A record edited under its own
 * fold, or whose recorded value differs from a claim that WAS measured, refutes
 * too: those are read from the record, and no instrument is needed to see them.
 *
 * The count is compared over the claims the run could measure, because an
 * instrument that is absent yields no claim at all for the names it owns: the
 * old check compared 49 recomputed against 50 recorded and called the gap a
 * problem, which is the absence again, counted twice.
 */

/** True when this claim could not be measured here; its reason, otherwise null. */
export const unmeasuredWhy = (claim) => (typeof claim?.unmeasured === 'string' && claim.unmeasured ? claim.unmeasured : null)

/**
 * @param record the committed record: { claims, holds, served, source }
 * @param claims what recompute() produced from record.served, now
 * @param same   canonical deep equality, the caller's own
 * @param foldOk whether source.fold still matches the pinned served claims
 */
export function verdictOf({ claims, foldOk, record, same }) {
  const problems = []
  const unmeasured = []
  if (!record?.served || !Array.isArray(record?.claims)) {
    return { problems: ['the record has no served block or no claims'], unmeasured }
  }
  if (!foldOk) problems.push('source.fold does not match the pinned served claims — the record was edited')
  const byName = new Map(record.claims.map((c) => [c.name, c]))
  const measured = claims.filter((c) => !unmeasuredWhy(c))
  for (const c of claims) {
    const why = unmeasuredWhy(c)
    if (why) {
      // The record holds an agreement for this name; nothing here says it is wrong, only that it was not asked again.
      unmeasured.push(`${c.name}: ${why}`)
      continue
    }
    const r = byName.get(c.name)
    if (!r) { problems.push(`${c.name}: not in the record`); continue }
    if (!same(c, r)) problems.push(`${c.name}: recorded ${JSON.stringify(r)} — recomputed ${JSON.stringify(c)}`)
    else if (c.agree !== true) problems.push(`${c.name}: does not agree`)
  }
  // Every name the record holds must still be accounted for: measured, or named unmeasured.
  const accounted = new Set([...claims.map((c) => c.name)])
  const missing = record.claims.filter((c) => !accounted.has(c.name)).map((c) => c.name)
  if (missing.length) problems.push(`the record holds ${missing.length} claim(s) this run neither measured nor named unmeasured: ${missing.join(', ')}`)
  if (record.holds !== true) problems.push('the record says holds: false')
  return { measured: measured.length, problems, unmeasured }
}
