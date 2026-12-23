#!/usr/bin/env node
/**
 * The agreement check's own trial.
 *
 * The case that matters is the one that was wrong: a runner without `lean`
 * measures nothing for the proof claims, and the check called each of those a
 * problem — 43 over 50 claims, the word FAIL, and not one claim refuted. So an
 * unmeasured claim must be named and must not refute, while a claim that
 * genuinely disagrees must still refute even on that same runner.
 */
import { verdictOf } from './lib/qpu-agrees-verdict.mjs'

let failed = 0
const expect = (ok, what) => {
  console.log(`  ${ok ? '✓' : '✗'} ${what}`)
  if (!ok) failed++
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const record = {
  claims: [
    { agree: true, local: { accepted: true }, name: 'lean.kernel', served: { toolchain: 'leanprover/lean4:v4' } },
    { agree: true, local: '3', name: 'constant.n', served: 3 },
    { agree: true, local: 16, name: 'shor.circuit.work', served: 16 },
  ],
  holds: true,
  served: { host: 'qpu.uuidna.com' },
  source: { fold: 'pinned' },
}
const run = (claims, foldOk = true) => verdictOf({ claims, foldOk, record, same })

const noLean = run([
  { name: 'lean.kernel', unmeasured: 'no `lean` on PATH — the served proof was not re-checked here' },
  { name: 'constant.n', unmeasured: 'kernel not run' },
  { agree: true, local: 16, name: 'shor.circuit.work', served: 16 },
])
expect(noLean.problems.length === 0, 'a run without the kernel refutes nothing')
expect(noLean.unmeasured.length === 2, 'it names both claims it could not measure')
expect(noLean.measured === 1, 'and counts the one it did measure')

const disagrees = run([
  { name: 'lean.kernel', unmeasured: 'no `lean` on PATH — the served proof was not re-checked here' },
  { name: 'constant.n', unmeasured: 'kernel not run' },
  { agree: false, local: 15, name: 'shor.circuit.work', served: 16 },
])
expect(disagrees.problems.length === 1, 'a claim that disagrees still refutes on that same runner')
expect(/shor\.circuit\.work/.test(disagrees.problems[0] ?? ''), 'and the refusal names it')

const full = record.claims.map((c) => ({ ...c }))
expect(run(full).problems.length === 0 && run(full).unmeasured.length === 0, 'a full run that agrees refutes nothing and names nothing')
expect(run(full, false).problems.some((p) => /source\.fold/.test(p)), 'an edited record refutes without any instrument')
expect(run([{ agree: true, local: 1, name: 'new.claim', served: 1 }]).problems.some((p) => /neither measured nor named/.test(p)),
  'a claim the record holds that this run never reached is a problem, not a silent pass')
expect(verdictOf({ claims: [], foldOk: true, record: { ...record, holds: false }, same }).problems.includes('the record says holds: false'),
  'a record that says it does not hold refutes')
expect(verdictOf({ claims: [], foldOk: true, record: {}, same }).problems.length === 1, 'a record with no served block refuses at once')

if (failed) {
  console.error(`qpu:agrees:verdict:test FAIL — ${failed} case(s)`)
  process.exit(1)
}
console.log('qpu:agrees:verdict:test ok — an absent instrument is named, a disagreement still refutes')
