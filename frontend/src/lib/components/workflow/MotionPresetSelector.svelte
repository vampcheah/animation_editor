<script lang="ts">
    import type { MotionPreset } from '$lib/types/ai.js';

    type Props = {
        presets: MotionPreset[];
        selected: string | null;
        onselect: (presetId: string) => void;
    };

    let { presets, selected, onselect }: Props = $props();

    const CATEGORY_ORDER = ['locomotion', 'combat', 'utility'];
    const ICONS: Record<string, string> = {
        walk: '\u{1F6B6}',
        run: '\u{1F3C3}',
        idle: '\u{1F9D1}',
        attack: '\u{2694}',
        jump: '\u{1F4A8}',
        death: '\u{1F480}',
    };

    function getIcon(iconName: string): string {
        return ICONS[iconName] || '\u{1F3AC}';
    }
</script>

<div class="preset-grid">
    {#each presets as preset (preset.id)}
        <button
            class="preset-card"
            class:selected={selected === preset.id}
            onclick={() => onselect(preset.id)}
        >
            <span class="preset-icon">{getIcon(preset.icon)}</span>
            <span class="preset-name">{preset.name}</span>
            <span class="preset-frames">{preset.default_frame_count}f</span>
        </button>
    {/each}
</div>

<style>
    .preset-grid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 6px;
    }
    .preset-card {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 2px;
        padding: 8px 4px;
        background: #0f172a;
        border: 1px solid #334155;
        border-radius: 6px;
        cursor: pointer;
        transition: all 0.15s;
        color: #94a3b8;
    }
    .preset-card:hover {
        border-color: #8b5cf6;
        background: rgba(139, 92, 246, 0.05);
    }
    .preset-card.selected {
        border-color: #8b5cf6;
        background: rgba(139, 92, 246, 0.15);
        color: #e2e8f0;
    }
    .preset-icon { font-size: 18px; }
    .preset-name { font-size: 10px; font-weight: 500; }
    .preset-frames {
        font-size: 9px;
        color: #64748b;
    }
    .preset-card.selected .preset-frames { color: #a78bfa; }
</style>
