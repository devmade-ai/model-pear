<script lang="ts">
  import BaseChart from './BaseChart.svelte';
  import type { YearlyProjection } from '@model-pear/calculator';
  import { apexAxisFormat, formatCurrency } from '$lib/utils';
  import { themeRev, getThemeColor } from '$lib/theme';

  interface Props {
    developerData: YearlyProjection[];
    buyerData: YearlyProjection[];
    title?: string;
    height?: number | string;
  }

  let {
    developerData,
    buyerData,
    title = 'Cash Flow Projections',
    height = 350
  }: Props = $props();

  let years = $derived(developerData.map((d) => `Year ${d.year}`));

  // Theme reactivity: `$themeRev` is passed into makeOptions() so the derived
  // options rebuild (and re-read DaisyUI colours) on every theme flip.
  function makeOptions(_rev: number, _devData: unknown, _buyerData: unknown) {
    return {
    chart: {
      type: 'bar' as const,
      stacked: false,
      toolbar: { show: false },
    },
    plotOptions: {
      bar: {
        horizontal: false,
        columnWidth: '55%',
        borderRadius: 4,
      },
    },
    colors: [getThemeColor('--color-primary'), getThemeColor('--color-secondary')],
    dataLabels: { enabled: false },
    stroke: { show: true, width: 2, colors: ['transparent'] },
    xaxis: { categories: years },
    yaxis: {
      title: { text: undefined },
      labels: { show: false },
    },
    fill: { opacity: 1 },
    tooltip: { y: { formatter: (val: string | number) => apexAxisFormat(val, (n) => formatCurrency(n)) } },
    legend: { position: 'top' as const, horizontalAlign: 'center' as const },
    series: [
      { name: 'Developer', data: developerData.map((d) => d.cashFlow) },
      { name: 'Buyer', data: buyerData.map((d) => d.cashFlow) },
    ],
  };
  }
  let options = $derived(makeOptions($themeRev, developerData, buyerData));
</script>

<div class="card p-4">
  <h3 class="text-lg font-semibold text-base-content mb-2">{title}</h3>
  <p class="text-sm text-base-content/70 mb-4">
    Annual cash flows for both parties over the projection period.
  </p>
  {#if developerData.length > 0}
    <BaseChart {options} {height} />
  {:else}
    <p class="text-base-content/70 text-center py-8">No projection data available</p>
  {/if}
</div>
