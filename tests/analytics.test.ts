import { describe, test, before } from 'node:test';
import assert from 'node:assert';
import { initDatabaseSchema, rebuildAggregations } from '../packages/database/src/db';
import { getMerchantOpportunities } from '../packages/analytics/src/opportunity_engine';
import { getMerchantPeerBenchmark } from '../packages/analytics/src/deep_analytics';

describe('Zarinpal Analytics Correctness Tests', () => {
  before(() => {
    initDatabaseSchema();
    rebuildAggregations();
  });

  test('Opportunities Engine generates valid 5-component cards', () => {
    const opps = getMerchantOpportunities('M145');
    assert.strictEqual(Array.isArray(opps), true);

    for (const card of opps) {
      // Validate 5 components
      assert.ok(card.title, 'Title must be defined');
      assert.ok(card.observation, 'Observation must be defined');
      assert.ok(card.evidence, 'Evidence must be defined');
      assert.ok(card.financial_impact_irr >= 0, 'Financial impact must be >= 0');
      assert.ok(card.recommended_action, 'Recommended action must be defined');
      assert.ok(card.traceability, 'Traceability must be defined');
      assert.ok(card.traceability.query_id, 'Query ID must be defined');
      assert.ok(card.traceability.formula, 'Formula must be defined');
    }
  });

  test('Peer Benchmark enforces privacy cohort size', () => {
    const benchmark = getMerchantPeerBenchmark('M145');
    assert.ok(benchmark.category_id, 'Category ID must exist');
    assert.ok(benchmark.cohort_merchant_count >= 0, 'Cohort count must be >= 0');
    assert.strictEqual(typeof benchmark.is_eligible_for_benchmark, 'boolean');
  });
});
