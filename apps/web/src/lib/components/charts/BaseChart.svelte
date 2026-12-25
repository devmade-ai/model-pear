<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import type ApexCharts from 'apexcharts';
  import { isDark } from '$lib/theme';

  interface Props {
    options: ApexCharts.ApexOptions;
    height?: number | string;
  }

  let { options, height = 350 }: Props = $props();

  let chartElement = $state<HTMLDivElement>()!;
  let chart = $state.raw<ApexCharts | null>(null);
  let syncChartWidth: (() => void) | null = null;
  let cleanupThemeListener: (() => void) | null = null;
  let cleanupMotionListener: (() => void) | null = null;
  let cleanupResizeObserver: (() => void) | null = null;

  onMount(async () => {
    // Dynamic import to avoid SSR issues (apexcharts uses browser-only APIs).
    const ApexChartsModule = await import('apexcharts');
    const ApexCharts = ApexChartsModule.default;

    // Initial theme matches whatever the bootstrap script set in app.html.
    // Subsequent changes flow through the `theme:change` listener below.
    const initialDark = isDark();

    // Honour OS-level reduce-motion preference for chart animations.
    // Our app.css `@media (prefers-reduced-motion: reduce)` rule flattens
    // CSS transitions, but ApexCharts drives its draw/update animations
    // through JS on a canvas/SVG — CSS can't reach those. Read the media
    // query once at init, then keep the chart in sync with OS toggles.
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const animationsFor = (reduce: boolean) => ({
      enabled: !reduce,
      animateGradually: { enabled: !reduce, delay: 150 },
      dynamicAnimation: { enabled: !reduce, speed: 350 },
    });

    chart = new ApexCharts(chartElement, {
      ...options,
      theme: { mode: initialDark ? 'dark' : 'light' },
      chart: {
        ...options.chart,
        height,
        // Let the page background show through so the chart inherits the
        // active DaisyUI theme's surface (bg-base-100/200) instead of
        // ApexCharts' hardcoded white.
        background: 'transparent',
        animations: animationsFor(motionQuery.matches),
      },
    });
    await chart.render();
    syncChartWidth = () => {
      if (!chart || !chartElement) return;
      const w = chartElement.clientWidth;
      if (w > 0) chart.updateOptions({ chart: { width: w } }, false, false);
    };
    syncChartWidth();
    requestAnimationFrame(() => {
      requestAnimationFrame(() => syncChartWidth?.());
    });
    const resizeObserver = new ResizeObserver(() => syncChartWidth?.());
    resizeObserver.observe(chartElement);
    cleanupResizeObserver = () => resizeObserver.disconnect();

    // Theme switching is dispatched from apps/web/src/lib/theme.ts every
    // time applyTheme() runs (toggle, cross-tab storage, OS-pref change).
    // ApexCharts' theme.mode flips foreColor (axis labels), grid borders,
    // and tooltip styling automatically. Series colors (the hex values in
    // each per-chart `colors` array) are intentional brand choices and
    // stay constant across themes.
    // 'theme:change' is typed via WindowEventMap augmentation in app.d.ts.
    const onThemeChange = (e: WindowEventMap['theme:change']) => {
      if (!chart) return;
      chart.updateOptions({ theme: { mode: e.detail.dark ? 'dark' : 'light' } });
    };
    window.addEventListener('theme:change', onThemeChange);
    cleanupThemeListener = () => {
      window.removeEventListener('theme:change', onThemeChange);
    };

    const onMotionChange = (e: MediaQueryListEvent) => {
      if (!chart) return;
      chart.updateOptions({ chart: { animations: animationsFor(e.matches) } });
    };
    motionQuery.addEventListener('change', onMotionChange);
    cleanupMotionListener = () => {
      motionQuery.removeEventListener('change', onMotionChange);
    };
  });

  onDestroy(() => {
    if (cleanupThemeListener) cleanupThemeListener();
    if (cleanupMotionListener) cleanupMotionListener();
    if (cleanupResizeObserver) cleanupResizeObserver();
    if (chart) {
      chart.destroy();
    }
  });

  // Update chart when caller passes new options (data changes, axis tweaks, etc.).
  // updateOptions merges incrementally — it doesn't touch theme.mode unless
  // the new options explicitly include `theme`, so the active theme is preserved.
  $effect(() => {
    if (chart && options) {
      chart.updateOptions(options);
      syncChartWidth?.();
    }
  });
</script>

<!-- Requirement: chart width synced to clientWidth — parent chain uses min-w-0 (not overflow clip). -->
<div bind:this={chartElement} class="w-full min-w-0 max-w-full chart-host"></div>
