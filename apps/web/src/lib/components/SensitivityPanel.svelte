<script lang="ts">
  import {
    createInputRanges,
    calculateInputSensitivity,
    generateBestCaseInputs,
    generateWorstCaseInputs,
    type CalculationResult,
    type InputRange,
  } from '@model-pear/calculator';
  import { TornadoChart, ScenarioChart } from './charts';

  interface Props {
    inputs: Record<string, unknown>;
    result: CalculationResult;
    calculateFn: (inputs: Record<string, unknown>) => CalculationResult;
  }

  let { inputs, result, calculateFn }: Props = $props();

  // Create ranges from current inputs
  let numericInputs = $derived(Object.fromEntries(
    Object.entries(inputs).filter(([, v]) => typeof v === 'number')
  ) as Record<string, number>);

  let inputRanges = $derived(createInputRanges(numericInputs));

  // Calculate sensitivity for each input.
  // calculateInputSensitivity expects raw numeric inputs (it consults
  // RANGE_CONFIGS internally) — NOT the InputRange objects produced by
  // createInputRanges (those are used for best/worst-case generation
  // below). Earlier the inputRanges value was passed here by mistake;
  // svelte-check caught the type mismatch.
  let sensitivities = $derived(calculateInputSensitivity(
    numericInputs,
    (testInputs) => {
      const calcResult = calculateFn({ ...inputs, ...testInputs });
      return calcResult.developer.profit.net;
    }
  ));

  // Generate scenario values
  let bestInputs = $derived(generateBestCaseInputs(inputRanges));
  let worstInputs = $derived(generateWorstCaseInputs(inputRanges));

  let baseProfit = $derived(result.developer.profit.net);
  let bestResult = $derived(calculateFn({ ...inputs, ...bestInputs }));
  let worstResult = $derived(calculateFn({ ...inputs, ...worstInputs }));
  let bestProfit = $derived(bestResult.developer.profit.net);
  let worstProfit = $derived(worstResult.developer.profit.net);
</script>

<div class="space-y-6">
  <div class="flex items-center space-x-2 mb-4">
    <span class="text-2xl">📊</span>
    <h2 class="text-xl font-bold text-base-content">Sensitivity Analysis</h2>
  </div>

  <p class="text-base-content/70 text-sm">
    Understand how changes in your inputs affect the outcome. This helps identify which assumptions
    have the biggest impact on profitability.
  </p>

  <div class="grid lg:grid-cols-2 gap-6 min-w-0">
    <!-- Tornado Chart -->
    <div class="min-w-0 max-w-full overflow-x-hidden">
    <TornadoChart
      sensitivities={sensitivities.sensitivities}
      baseValue={sensitivities.baseOutput}
      title="Input Sensitivity Ranking"
    />
    </div>

    <!-- Scenario Analysis -->
    <div class="min-w-0 max-w-full overflow-x-hidden">
    <ScenarioChart
      baseValue={baseProfit}
      bestValue={bestProfit}
      worstValue={worstProfit}
      title="Scenario Analysis"
    />
    </div>
  </div>

  <!-- Top Influencers Summary -->
  {#if sensitivities.topInfluencers.length > 0}
    <div class="card p-4">
      <h3 class="text-lg font-semibold text-base-content mb-3">Key Drivers</h3>
      <div class="space-y-2">
        {#each sensitivities.topInfluencers.slice(0, 5) as influencer (influencer.label)}
          <div class="flex items-center justify-between py-2 border-b border-base-300/50 last:border-0">
            <div class="flex items-center space-x-2">
              <span
                class="w-2 h-2 rounded-full {influencer.direction === 'positive'
                  ? 'bg-success'
                  : 'bg-error'}"
              ></span>
              <span class="text-sm font-medium text-base-content/80">{influencer.label}</span>
            </div>
            <div class="flex items-center space-x-4">
              <span class="text-xs text-base-content/70">
                {influencer.lowValue.toLocaleString('en-ZA')} - {influencer.highValue.toLocaleString('en-ZA')}
              </span>
              <span
                class="text-sm font-semibold {influencer.percentChange > 0
                  ? 'text-success'
                  : 'text-error'}"
              >
                ±{Math.abs(influencer.percentChange).toFixed(1)}%
              </span>
            </div>
          </div>
        {/each}
      </div>
    </div>
  {/if}
</div>
