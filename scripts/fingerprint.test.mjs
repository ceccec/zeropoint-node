#!/usr/bin/env node
/**
 * The fingerprint's own trial.
 *
 * A fingerprint that hashes where a file sits on disk, not where it sits in the
 * repository, is a record only one checkout can read: every other clone of the
 * same commit sees "the inputs moved" and recomputes or, under --check, fails.
 * lean/bounds.json did exactly that: written in one folder, it failed the push
 * from a fresh clone of the commit that wrote it, with every verdict unchanged.
 *
 * So the same tree at two locations must agree, and a change of content or of
 * a path inside the tree must still disagree.
 */
import { cpSync, mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { fingerprintOf } from './lib/fingerprint.mjs'

let failed = 0
const expect = (ok, what) => {
  console.log(`  ${ok ? '✓' : '✗'} ${what}`)
  if (!ok) failed++
}

const scratch = mkdtempSync(join(tmpdir(), 'fingerprint-'))
const here = join(scratch, 'one', 'repo')
mkdirSync(join(here, 'lean', 'sub'), { recursive: true })
writeFileSync(join(here, 'lean', 'A.lean'), 'theorem a : 1 = 1 := by decide\n')
writeFileSync(join(here, 'lean', 'sub', 'B.lean'), 'theorem b : 2 = 2 := by decide\n')
writeFileSync(join(here, 'lean', 'record.json'), '{}\n')
const there = join(scratch, 'two', 'elsewhere', 'clone')
cpSync(here, there, { recursive: true })

const lean = (f) => f.endsWith('.lean')
const at = (root) => fingerprintOf([join(root, 'lean')], lean, root)

expect(at(here) === at(there), 'the same tree in two folders has one fingerprint')
writeFileSync(join(there, 'lean', 'record.json'), '{"moved":true}\n')
expect(at(here) === at(there), 'a file the filter leaves out does not move it')
writeFileSync(join(there, 'lean', 'A.lean'), 'theorem a : 1 = 1 := by rfl\n')
expect(at(here) !== at(there), 'a changed .lean file moves it')
cpSync(join(here, 'lean', 'A.lean'), join(there, 'lean', 'A.lean'))
expect(at(here) === at(there), 'restoring the file restores it')
renameSync(join(there, 'lean', 'sub', 'B.lean'), join(there, 'lean', 'C.lean'))
expect(at(here) !== at(there), 'a .lean file moved inside the tree moves it')

rmSync(scratch, { force: true, recursive: true })
if (failed) {
  console.error(`fingerprint:test FAIL — ${failed} case(s)`)
  process.exit(1)
}
console.log('fingerprint:test ok — a fingerprint names the tree, not the folder it was cloned into')
