<script lang="ts">
  // Lazy Monaco editor boundary. It creates the editor after Monaco loads, keeps one model per language
  // so drafts survive a language switch, reports source changes, and disposes everything on unmount.
  // It never submits a run; the workspace decides what to do with the source.
  import { untrack } from 'svelte';
  import { SvelteMap } from 'svelte/reactivity';
  import type * as Monaco from 'monaco-editor/editor/editor.api.js';
  import {
    CRYPT_THEME_NAME,
    loadMonaco,
    loadMonacoLanguage
  } from './monaco-loader';
  import { isMonacoStyled } from './monaco-style-probe';
  import { markWorkspace } from '../performance';

  let {
    value,
    language,
    label,
    onChange,
    onready,
    onfailed
  }: {
    value: string;
    language: string;
    label: string;
    onChange: (source: string) => void;
    /** Called once Monaco has created the editor and its stylesheet applies. */
    onready?: () => void;
    /** Called when Monaco fails to load or starts unstyled. A parent that passes this shows its own failure box. */
    onfailed?: () => void;
  } = $props();

  let host: HTMLDivElement | undefined = $state();
  let status = $state<'loading' | 'ready' | 'failed'>('loading');
  let attempt = $state(0);

  // Monaco objects are plain handles, not Svelte state, so they are kept outside the reactive graph.
  let api: typeof Monaco | null = null;
  let editor: Monaco.editor.IStandaloneCodeEditor | null = null;
  const models = new SvelteMap<string, Monaco.editor.ITextModel>();

  function disposeEditor(): void {
    editor?.dispose();
    for (const model of models.values()) model.dispose();
    models.clear();
    editor = null;
    api = null;
  }

  // Creates the editor once per attempt. Props are read untracked: later language changes are handled below.
  $effect(() => {
    const container = host;
    void attempt;
    if (!container) return;
    let cancelled = false;
    status = 'loading';
    loadMonaco(untrack(() => language))
      .then((monaco) => {
        if (cancelled) return;
        api = monaco;
        editor = monaco.editor.create(container, {
          theme: CRYPT_THEME_NAME,
          ariaLabel: untrack(() => label),
          automaticLayout: true,
          minimap: { enabled: false }
        });
        // Monaco builds its DOM even when its stylesheet never arrived, which shows wrapped plain text and
        // a raw textarea. That editor is not usable, so it is torn down and reported as a failure.
        if (!isMonacoStyled(container)) {
          disposeEditor();
          status = 'failed';
          onfailed?.();
          return;
        }
        editor.onDidChangeModelContent(() => {
          onChange(editor?.getValue() ?? '');
        });
        status = 'ready';
        markWorkspace('monaco-ready');
        onready?.();
      })
      .catch(() => {
        if (!cancelled) {
          status = 'failed';
          onfailed?.();
        }
      });
    return () => {
      cancelled = true;
      disposeEditor();
    };
  });

  // Shows the model for the current language. A language seen before keeps its own content.
  $effect(() => {
    const current = language;
    // The tokeniser may still be idle-priming; the model works as plain text
    // until the language pack registers.
    void loadMonacoLanguage(current).catch(() => {});
    if (status !== 'ready' || !api || !editor) return;
    let model = models.get(current);
    if (!model) {
      model = api.editor.createModel(
        untrack(() => value),
        current
      );
      models.set(current, model);
    }
    editor.setModel(model);
  });
</script>

<div class="flex flex-col gap-2">
  {#if status === 'loading'}
    <p role="status" class="text-sm text-text-muted">Loading editor</p>
  {:else if status === 'failed' && !onfailed}
    <div class="flex flex-col items-start gap-2">
      <p role="alert" class="text-sm text-danger">
        The editor could not load. Your source is still in the page.
      </p>
      <button
        type="button"
        class="min-h-11 rounded border border-border-strong px-4 text-text"
        onclick={() => (attempt += 1)}
      >
        Try again
      </button>
    </div>
  {/if}
  <div bind:this={host} class="min-h-64 flex-1"></div>
</div>
