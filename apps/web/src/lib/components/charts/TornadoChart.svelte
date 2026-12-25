<script lang="ts">
  import BaseChart from './BaseChart.svelte';
  import type { InputSensitivity } from '@model-pear/calculator';
  import { apexAxisFormat, formatCurrency } from '$lib/utils';
  import { themeRev, getThemeColor } from '$lib/theme';

  interface Props {
    sensitivities: InputSensitivity[];
    baseValue: number;
    title?: string;
    height?: number | string;
  }

  let {
    sensitivities,
    baseValue,
    title = 'Input Sensitivity',
    height = 400
  }: Props = $props();

  // Sort by impact (highest first) and take top 8
  let sortedData = $derived([...sensitivities]
    .sort((a, b) => Math.abs(b.impact) - Math.abs(a.impact))
    .slice(0, 8));

  let categories = $derived(sortedData.map((s) => s.label));

  // Calculate deltas from base value
  let lowDeltas = $derived(sortedData.map((s) => s.lowOutput - baseValue));
  let highDeltas = $derived(sortedData.map((s) => s.highOutput - baseValue));

  // Theme reactivity: see CashFlowChart.svelte for the pattern explanation.
  function makeOptions(_rev: number, _sens: unknown, _baseValue: number): ApexCharts.ApexOptions {
    // Cast: ApexCharts' label-formatter type signature is `(value: string)`
    // but for numeric axes it's invoked with a number at runtime. The cast
    // accepts the type-vs-runtime mismatch ApexCharts itself ships with.
    return ({
    chart: { type: 'bar' as const, stacked: false, toolbar: { show: false } },
    plotOptions: {
      bar: {
        horizontal: true,
        barHeight: '70%',
        borderRadius: 4,
      },
    },
    // Low scenario = downside (error), high scenario = upside (success)
    colors: [getThemeColor('--color-error'), getThemeColor('--color-success')],
    dataLabels: { enabled: false },
    stroke: { width: 1, colors: [getThemeColor('--color-base-100')] },
    grid: { xaxis: { lines: { show: true } }, padding: { left: 8, right: 12 } },
    xaxis: {
      categories,
      tickAmount: 4,
      // Requirement: Apex concatenates two formatter outputs into one SVG text node on
      //   horizontal bar charts, widening the document on narrow viewports.
      // Approach: hide numeric tick labels; exact values stay in tooltips + the HTML
      //   impact scale below (readable without duplicating R400KR400K artifacts).
      labels: { show: false },
      title: { text: undefined },
    },
    yaxis: {
      title: { text: undefined },
      labels: {
        maxWidth: 120,
        trim: true,
        style: { fontSize: '11px' },
      },
    },
    tooltip: {
      shared: true,
      intersect: false,
      y: { formatter: (val: string | number) => apexAxisFormat(val, (n) => formatCurrency(n)) },
    },
    legend: { position: 'top' as const, horizontalAlign: 'center' as const },
    annotations: {
      xaxis: [
        {
          x: 0,
          borderColor: getThemeColor('--color-base-content'),
          strokeDashArray: 0,
          label: {
            text: 'Base',
            style: {
              color: getThemeColor('--color-base-content'),
              background: getThemeColor('--color-base-300'),
            },
          },
        },
      ],
    },
    series: [
      { name: 'Low Scenario', data: lowDeltas },
      { name: 'High Scenario', data: highDeltas },
    ],
  } as unknown as ApexCharts.ApexOptions);
  }
  let options = $derived(makeOptions($themeRev, sensitivities, baseValue));
</script>

<div class="card p-4">
  <h3 class="text-lg font-semibold text-base-content mb-2">{title}</h3>
  <p class="text-sm text-base-content/70 mb-4">
    Shows how changes in each input affect the output. Longer bars = higher sensitivity.
  </p>
  {#if sortedData.length > 0}
    <BaseChart {options} {height} />
    <p class="text-xs text-center text-base-content/70 mt-2">
      Impact in ZAR (compact). Tap or hover a bar for exact values.
    </p>
    {#if lowDeltas.length > 0 || highDeltas.length > 0}
      <p class="text-xs text-center text-base-content/60 tabular-nums mt-1" aria-label="Impact scale">
        {formatCurrency(Math.min(...lowDeltas, ...highDeltas), true)}
        —
        {formatCurrency(Math.max(...lowDeltas, ...highDeltas), true)}
      </p>
    {/if}
  {:else}
    <p class="text-base-content/70 text-center py-8">No sensitivity data available</p>
  {/if}
</div>
