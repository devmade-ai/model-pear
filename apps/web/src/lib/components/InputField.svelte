<script lang="ts">
  /**
   * InputField - Reusable form input component
   *
   * @prop id - Field ID (also used as name)
   * @prop label - Label text
   * @prop value - Current value (bind this)
   * @prop type - Input type: 'text' | 'number' | 'select'
   * @prop options - For select type, array of {value, label}
   * @prop min - For number type, minimum value
   * @prop max - For number type, maximum value
   * @prop step - For number type, step value
   * @prop hint - Optional hint text below input
   * @prop benchmark - Industry standard label (displayed as badge)
   */
  interface Props {
    id: string;
    label: string;
    value: string | number;
    type?: 'text' | 'number' | 'select';
    options?: Array<{ value: string; label: string }>;
    min?: number | undefined;
    max?: number | undefined;
    step?: number | undefined;
    hint?: string;
    benchmark?: string;
    /** Plain-language validation message (no silent clamping). */
    error?: string;
    onchange?: (change: { field: string; value: string | number }) => void;
  }

  let {
    id,
    label,
    value,
    type = 'text',
    options = [],
    min = undefined,
    max = undefined,
    step = undefined,
    hint = '',
    benchmark = '',
    error = '',
    onchange
  }: Props = $props();

  // Requirement: preserve empty field while user clears and retypes.
  // Approach: emit '' for empty number inputs instead of coercing to 0.
  function handleInput(e: Event) {
    const target = e.target as HTMLInputElement | HTMLSelectElement;
    let newValue: string | number;
    if (type === 'number') {
      newValue = target.value === '' ? '' : Number(target.value);
    } else {
      newValue = target.value;
    }
    onchange?.({ field: id, value: newValue });
  }

  // Requirement: never rewrite a number the user is still typing.
  // Approach: write to the element only when `value` differs numerically from
  //   the text already there, so "-0.5", "007" and "1e3" are left alone.
  // Alternatives:
  //   - `{value}` attribute: rejected, Svelte 5 writes the parsed number back
  //     on each keystroke and destroys partial input.
  //   - Skip writes while focused: rejected, would also ignore real external
  //     changes to a focused field.
  function syncNumber(node: HTMLInputElement) {
    const stale = value === ''
      ? node.value !== ''
      : node.value === '' || Number(node.value) !== Number(value);
    if (stale) node.value = String(value);
  }
</script>

<div>
  <div class="flex items-center justify-between mb-1">
    <label for={id} class="block text-sm font-medium text-base-content/80">
      {label}
    </label>
    {#if benchmark}
      <span class="badge badge-primary badge-soft badge-sm">
        {benchmark}
      </span>
    {/if}
  </div>

  {#if type === 'select'}
    <select
      {id}
      {value}
      onchange={handleInput}
      class="select"
      aria-describedby={hint ? `${id}-hint` : undefined}
    >
      {#each options as opt (opt.value)}
        <option value={opt.value}>{opt.label}</option>
      {/each}
    </select>
  {:else if type === 'number'}
    <input
      {id}
      type="number"
      {@attach syncNumber}
      {min}
      {max}
      {step}
      oninput={handleInput}
      class="input tabular-nums"
      aria-invalid={error ? 'true' : undefined}
      aria-describedby={[hint ? `${id}-hint` : '', error ? `${id}-error` : ''].filter(Boolean).join(' ') || undefined}
    />
  {:else}
    <input
      {id}
      type="text"
      {value}
      oninput={handleInput}
      class="input"
      aria-describedby={hint ? `${id}-hint` : undefined}
    />
  {/if}

  {#if error}
    <p id={`${id}-error`} class="text-xs text-error mt-1" role="alert">{error}</p>
  {/if}
  {#if hint}
    <p id={`${id}-hint`} class="text-xs text-base-content/70 mt-1">{hint}</p>
  {/if}
</div>
