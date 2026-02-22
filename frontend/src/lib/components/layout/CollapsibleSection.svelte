<script lang="ts">
    import type { Snippet } from 'svelte';

    type Props = {
        title: string;
        defaultOpen?: boolean;
        children: Snippet;
    };

    let { title, defaultOpen = false, children }: Props = $props();
    // svelte-ignore state_referenced_locally
    let isOpen = $state(defaultOpen);
</script>

<div class="collapsible" class:open={isOpen}>
    <button class="collapsible-header" onclick={() => isOpen = !isOpen}>
        <span class="toggle-icon">{isOpen ? '▾' : '▸'}</span>
        <span class="section-title">{title}</span>
    </button>
    {#if isOpen}
        <div class="collapsible-content">
            {@render children()}
        </div>
    {/if}
</div>

<style>
    .collapsible {
        border-bottom: 1px solid #334155;
    }

    .collapsible-header {
        width: 100%;
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 8px 12px;
        background: #0f172a;
        border: none;
        color: #94a3b8;
        cursor: pointer;
        font-size: 11px;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        transition: all 0.15s;
    }

    .collapsible-header:hover {
        background: #1e293b;
        color: #e2e8f0;
    }

    .toggle-icon {
        font-size: 10px;
        width: 12px;
    }

    .section-title {
        font-weight: 500;
    }

    .collapsible-content {
        max-height: 400px;
        overflow-y: auto;
    }
</style>
