<script lang="ts">
    type Props = {
        onexportjson: () => void;
        onexportpng: () => void;
    };

    let { onexportjson, onexportpng }: Props = $props();
</script>

<header class="app-header">
    <div class="header-left">
        <h1 class="app-title">Animation Editor</h1>
        <span class="app-badge">AI</span>
    </div>
    <div class="header-right">
        <button class="header-btn" onclick={onexportjson}>Export JSON</button>
        <button class="header-btn primary" onclick={onexportpng}>Export PNG</button>
    </div>
</header>

<style>
    .app-header {
        height: 44px;
        background: #1e293b;
        border-bottom: 1px solid #334155;
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 0 16px;
        flex-shrink: 0;
    }

    .header-left {
        display: flex;
        align-items: center;
        gap: 8px;
    }

    .app-title {
        font-size: 14px;
        font-weight: 600;
        margin: 0;
        color: #f1f5f9;
    }

    .app-badge {
        font-size: 9px;
        font-weight: 600;
        color: #8b5cf6;
        background: rgba(139, 92, 246, 0.15);
        padding: 2px 6px;
        border-radius: 4px;
        text-transform: uppercase;
        letter-spacing: 0.1em;
    }

    .header-right {
        display: flex;
        align-items: center;
        gap: 6px;
    }

    .header-btn {
        background: #334155;
        color: #e2e8f0;
        border: 1px solid #475569;
        padding: 5px 12px;
        border-radius: 4px;
        cursor: pointer;
        font-size: 11px;
        transition: all 0.15s;
    }
    .header-btn:hover { background: #475569; }
    .header-btn.primary {
        background: #2563eb;
        border-color: #3b82f6;
    }
    .header-btn.primary:hover { background: #1d4ed8; }
</style>
