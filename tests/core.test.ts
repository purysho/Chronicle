import assert from 'node:assert/strict';
import test from 'node:test';
import {
  checkPrecedenceDag,
  compareTemporalExtents,
  elapsedYears,
  toOrderCoord,
} from '../src/core/temporal.ts';
import { escapeCsvCell, hasDangerousKey, safeJsonForScriptTag } from '../src/core/limits.ts';
import { hashCanonicalSync } from '../src/core/hash.ts';
import { evaluateRelationTask } from '../src/engines/atlas.ts';
import { compareSourceOrigins, countUniqueOriginFamilies } from '../src/engines/lens.ts';
import { evaluateArgumentStructure } from '../src/engines/argument.ts';
import { compileAssignment, validatePack } from '../src/content/compiler.ts';
import { OFFICIAL_PREVIEW_PACKS } from '../src/content/registry.ts';
import { applyProbeResponse, diagnoseFromChecks } from '../src/learning/intervention.ts';

test('temporal: BCE/CE boundary and no year zero', () => {
  assert.equal(toOrderCoord({ era: 'BCE', year: 2 }), -1);
  assert.equal(toOrderCoord({ era: 'BCE', year: 1 }), 0);
  assert.equal(toOrderCoord({ era: 'CE', year: 1 }), 1);
  assert.equal(toOrderCoord({ era: 'CE', year: 2 }), 2);
  assert.equal(elapsedYears({ era: 'BCE', year: 1 }, { era: 'CE', year: 1 }), 1);
  assert.throws(() => toOrderCoord({ era: 'CE', year: 0 }));
  assert.throws(() => toOrderCoord({ era: 'BCE', year: 0 }));
});

test('temporal: interval overlap and unknown semantics', () => {
  const r1 = compareTemporalExtents(
    { kind: 'known', earliest: { era: 'CE', year: 1897 }, latest: { era: 'CE', year: 1918 }, precision: 'range', approximate: false, extentMeaning: 'duration' },
    { kind: 'known', earliest: { era: 'CE', year: 1914 }, latest: { era: 'CE', year: 1918 }, precision: 'range', approximate: false, extentMeaning: 'duration' }
  );
  assert.equal(r1, 'may-overlap');

  const r2 = compareTemporalExtents(
    { kind: 'known', earliest: { era: 'CE', year: 1918 }, latest: { era: 'CE', year: 1918 }, precision: 'year', approximate: false, extentMeaning: 'occurrence' },
    { kind: 'known', earliest: { era: 'CE', year: 1928 }, latest: { era: 'CE', year: 1928 }, precision: 'year', approximate: false, extentMeaning: 'occurrence' }
  );
  assert.equal(r2, 'definitely-before');

  const r3 = compareTemporalExtents(
    { kind: 'unknown' },
    { kind: 'known', earliest: { era: 'CE', year: 1918 }, latest: { era: 'CE', year: 1918 }, precision: 'year', approximate: false, extentMeaning: 'occurrence' }
  );
  assert.equal(r3, 'unknown');
});

test('temporal: DAG detects cycles cleanly', () => {
  const ok = checkPrecedenceDag(['a', 'b', 'c'], [
    { beforeId: 'a', afterId: 'b' },
    { beforeId: 'b', afterId: 'c' },
  ]);
  assert.equal(ok.acyclic, true);

  const bad = checkPrecedenceDag(['a', 'b', 'c'], [
    { beforeId: 'a', afterId: 'b' },
    { beforeId: 'b', afterId: 'c' },
    { beforeId: 'c', afterId: 'a' },
  ]);
  assert.equal(bad.acyclic, false);
  assert.equal(bad.cycleNodes.length, 3);
});

test('security: CSV formula neutralisation, script tag breakout, prototype guard', () => {
  assert.equal(escapeCsvCell('=CMD("calc")'), '"\'=CMD(""calc"")"');
  assert.equal(escapeCsvCell('+1+1'), '"\'+1+1"');
  const safe = safeJsonForScriptTag({ bad: '</script><script>alert(1)</script>' });
  assert.ok(!safe.includes('</script>'));
  assert.equal(hasDangerousKey(JSON.parse('{"__proto__":{"polluted":true}}')), true);
});

test('packs: official preview packs pass validation and compile deterministically', () => {
  for (const pack of OFFICIAL_PREVIEW_PACKS) {
    const val = validatePack(pack);
    assert.equal(val.ok, true, `Pack ${pack.id} failed validation`);
    const compiled = compileAssignment(pack, {
      enquiryId: pack.enquiries[0].id,
      scaffoldLevel: 'partially-structured',
      selectedActivityIds: pack.enquiries[0].activityIds,
      teacherInstructions: '',
      includeProbes: true,
      maxProbes: 2,
      showMetadataHints: false,
    });
    assert.equal(compiled.ok, true);
  }
  const h1 = hashCanonicalSync({ b: 2, a: 1 });
  const h2 = hashCanonicalSync({ a: 1, b: 2 });
  assert.equal(h1, h2);
});

test('lens: derivative summary shares origin family and is not double-counted', () => {
  const p001 = OFFICIAL_PREVIEW_PACKS[0];
  const s1918 = p001.sources.find((s) => s.id === 'ch.p001.s1918')!;
  const sDeriv = p001.sources.find((s) => s.id === 'ch.p001.s1918-digest')!;
  const s1928 = p001.sources.find((s) => s.id === 'ch.p001.s1928')!;

  assert.equal(compareSourceOrigins(s1918, sDeriv), 'derivative-pair');
  assert.equal(compareSourceOrigins(s1918, s1928), 'distinct-documented-origin');

  const stats = countUniqueOriginFamilies(
    ['ch.p001.s1918.f1', 'ch.p001.s1918-digest.f1'],
    p001.sources
  );
  assert.equal(stats.totalFragments, 2);
  assert.equal(stats.uniqueFamilies, 1);
  assert.equal(stats.sharedWarning, true);
});

test('atlas: rejects later-as-prior-cause and routes unencoded claims to teacher-review', () => {
  const p001 = OFFICIAL_PREVIEW_PACKS[0];
  const atlasAct = p001.activities.find((a) => a.config.kind === 'relation-graph')!;
  if (atlasAct.config.kind !== 'relation-graph') {
    throw new Error('Expected a relation-graph activity in CH-P001');
  }
  const config = atlasAct.config;

  const checks = evaluateRelationTask(
    [
      { id: 'e1', fromId: 'ch.p001.e1928', toId: 'ch.p001.e1918', kind: 'contributes-to', evidenceRefs: [], note: '' },
      { id: 'e2', fromId: 'ch.p001.e1832', toId: 'ch.p001.e1928', kind: 'contrasts-with', evidenceRefs: [], note: 'novel comparison' },
    ],
    config,
    p001.events
  );
  assert.equal(checks[0].status, 'contradicted');
  assert.equal(checks[0].reasonCode, 'EDGE_CAUSE_DEFINITELY_AFTER_EFFECT');
  assert.equal(checks[1].status, 'teacher-review');

  // Verify intervention probe workflow
  const diags = diagnoseFromChecks('relation-graph', checks, p001.diagnosticRules, []);
  assert.equal(diags.length, 1);
  assert.equal(diags[0].state, 'candidate');
  const rule = p001.diagnosticRules.find((r) => r.id === diags[0].ruleId)!;
  const disconfirmed = applyProbeResponse(diags[0], rule, 'opt-a');
  assert.equal(disconfirmed.state, 'contradicted');
});

test('argument: checks structure only and always routes to teacher-review', () => {
  const p001 = OFFICIAL_PREVIEW_PACKS[0];
  const argAct = p001.activities.find((a) => a.config.kind === 'argument-builder')!;
  if (argAct.config.kind !== 'argument-builder') {
    throw new Error('Expected an argument-builder activity in CH-P001');
  }
  const checks = evaluateArgumentStructure(
    {
      claim: 'Voting equality arrived in stages because of war and campaigning.',
      evidenceItems: [
        { id: '1', fragmentId: 'ch.p001.s1918.f1', note: 'Shows partial 1918 rule.' },
        { id: '2', fragmentId: 'ch.p001.s1928.f1', note: 'Shows 1928 equalisation.' },
      ],
      reasoning: 'Comparing the two statutes demonstrates legal equality took ten more years.',
      counterpoint: 'However, legal equality does not prove equal representation in Parliament.',
      qualification: '',
    },
    argAct.config,
    p001.sources
  );
  assert.ok(checks.some((c) => c.status === 'teacher-review'));
  assert.ok(!checks.some((c) => c.status === 'contradicted'));
});
