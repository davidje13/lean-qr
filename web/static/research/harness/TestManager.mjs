import { shuffle } from '../utils.mjs';

export class TestManager {
  constructor(testHierarchy, filter = () => true) {
    this.root = applyFilter({ sub: testHierarchy, mustSplit: true }, filter);
  }

  minimumTests() {
    return this.root.sub.length;
  }

  getAllTests() {
    return flattenTests(this.root);
  }

  pickNextTest(results, { allowBatch = false } = {}) {
    const choices = identifyAvailableTests(
      this.root,
      results,
      {},
      allowBatch,
    ).filter((o) => o);
    if (!choices.length) {
      return null;
    }
    // randomise test order once we have had at least one success
    // (randomising each participant's order reduces the chance of systemic issues due to unexpected device state)
    if (results.pass() > 1) {
      shuffle(choices);
    }
    // prefer picking tests which have already had their requirements met
    const choice =
      choices.find((o) => {
        for (const r of o.require ?? []) {
          if (results.get(r)?.state !== 'pass') {
            return false;
          }
        }
        return true;
      }) ?? choices[0];
    return { ...choice.test, parts: flattenTests(choice.test) };
  }
}

function applyFilter(test, filter) {
  if (!test.sub?.length) {
    return test;
  }
  const filteredSubs = [];
  for (const sub of test.sub) {
    const filteredSub = applyFilter(sub, filter);
    if (filter(filteredSub)) {
      filteredSubs.push(filteredSub);
    }
  }
  return { ...test, sub: filteredSubs };
}

function mergeTestConfig(parent, child) {
  return {
    generate: { ...(parent.generate ?? {}), ...(child.generate ?? {}) },
    display: { ...(parent.display ?? {}), ...(child.display ?? {}) },
    mirror: child.mirror ?? parent.mirror ?? false,
    nonstandard: child.nonstandard ?? parent.nonstandard ?? false,
    skippable: child.skippable ?? parent.skippable ?? false,
    onlyNetwork: child.onlyNetwork ?? parent.onlyNetwork ?? false,
    require: [...(parent.require ?? []), ...(child.require ?? [])],
  };
}

function flattenTests(test, target = [], inherited = {}) {
  const merged = mergeTestConfig(inherited, test);
  if (!test.sub) {
    target.push({ ...test, ...merged });
  } else {
    for (const sub of test.sub) {
      flattenTests(sub, target, merged);
    }
  }
  return target;
}

function identifyAvailableTests(candidate, results, inherited, allowBatch) {
  const config = mergeTestConfig(inherited, candidate);
  if (!candidate.sub) {
    const result = results.get(candidate.key);
    if (!result) {
      console.warn('test not tracked in results', candidate.key);
      return [null];
    }
    if (
      result.state === 'pass' ||
      result.state === 'fail' ||
      (result.state === 'lost' && result.attemptedBatchSize <= 1)
    ) {
      return [null];
    }
    for (const r of candidate.require ?? []) {
      const o = results.get(r);
      if (!o) {
        console.warn('require has unknown test', r);
      } else if (o.state === 'fail') {
        return [null];
      }
    }
    return [
      {
        test: { ...config, ...candidate },
        n: result.attemptedBatchSize,
        s: 1,
        canCombine: true,
      },
    ];
  }

  const parts = candidate.sub.flatMap((sub) =>
    identifyAvailableTests(sub, results, config, allowBatch),
  );
  const nonNullParts = parts.filter((o) => o);
  if (!nonNullParts.length) {
    return [null];
  }
  const maxN = Math.max(...nonNullParts.map((p) => p.n));
  const totalSize = parts.map((p) => p?.s ?? 1).reduce((a, b) => a + b, 0);

  let allowCombine = true;
  if (
    nonNullParts.length < parts.length ||
    parts.some((p) => !p.canCombine) ||
    totalSize >= maxN ||
    candidate.mustSplit ||
    !allowBatch
  ) {
    allowCombine = false;
  } else {
    for (const r of candidate.combineRequire ?? []) {
      const o = results.get(r);
      if (!o) {
        console.warn('combineRequire has unknown test', r);
      } else if (o.state === 'fail') {
        allowCombine = false;
        break;
      }
    }
  }

  if (allowCombine) {
    return [
      {
        test: { ...config, ...candidate },
        n: maxN,
        s: totalSize,
        canCombine: true,
      },
    ];
  }

  return nonNullParts.map((part) => ({
    test: part.test,
    n: 0,
    s: 1,
    canCombine: false,
  }));
}
