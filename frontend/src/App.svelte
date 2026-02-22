<script lang="ts">
    import { CanvasStage, CanvasControls } from '$lib/components/canvas';
    import { AssetsPanel, LayersPanel, BonesPanel, PropertiesPanel } from '$lib/components/panels';
    import { Timeline } from '$lib/components/timeline';
    import { WorkflowPanel } from '$lib/components/workflow';
    import { AppHeader, WorkflowStepper, CollapsibleSection } from '$lib/components/layout';
    import { ExportPanel } from '$lib/components/export';
    import { exportCanvasToPng, exportAnimationToJson } from '$lib/utils';
    import { getLayers, getAssets, getBones, getCurrentClip, getTotalWidth, getTotalHeight } from '$lib/stores';
    import { getAiAvailable, checkAiAvailability } from '$lib/stores/aiStore.svelte.js';
    import { getCurrentPhase, setCurrentPhase } from '$lib/stores/workflowStore.svelte.js';

    let currentStep = $state(1);
    let leftCollapsed = $state(false);
    let rightCollapsed = $state(false);
    let timelineCollapsed = $state(false);
    let aiAvailable = $derived(getAiAvailable());
    let phase = $derived(getCurrentPhase());

    checkAiAvailability();

    // Sync workflow phase to stepper step
    $effect(() => {
        const phaseToStep: Record<string, number> = {
            idle: 1,
            base_image: 1,
            editing: 2,
            animation: 3,
            preview: 4,
        };
        const step = phaseToStep[phase];
        if (step) currentStep = step;
    });

    function handleExportPng() {
        const layers = getLayers();
        const assets = getAssets();
        const width = getTotalWidth();
        const height = getTotalHeight();
        exportCanvasToPng(layers, assets, width, height, 'animation.png');
    }

    function handleExportJson() {
        const bones = getBones();
        const clip = getCurrentClip();
        exportAnimationToJson({ bones }, clip ? [clip] : [], 'animation.json');
    }

    function handleStepClick(step: number) {
        currentStep = step;
        const stepToPhase: Record<number, string> = {
            1: 'idle',
            2: 'editing',
            3: 'animation',
            4: 'preview',
            5: 'preview',
        };
        const newPhase = stepToPhase[step];
        if (newPhase) setCurrentPhase(newPhase as any);

        if (step <= 2) leftCollapsed = false;
        if (step >= 3) rightCollapsed = false;
    }
</script>

<div class="editor-app">
    <AppHeader onexportjson={handleExportJson} onexportpng={handleExportPng} />
    <WorkflowStepper {currentStep} onstepclick={handleStepClick} />

    <div class="editor-main">
        <!-- Left: Workflow Panel (only shown when backend is available) -->
        {#if aiAvailable}
        <aside class="panel-left" class:collapsed={leftCollapsed}>
            <button
                class="collapse-toggle left-toggle"
                onclick={() => leftCollapsed = !leftCollapsed}
                title={leftCollapsed ? 'Show Workflow' : 'Hide Workflow'}
            >
                {leftCollapsed ? '\u25b8' : '\u25c2'}
            </button>
            {#if !leftCollapsed}
                <div class="panel-scroll">
                    <WorkflowPanel />
                </div>
            {/if}
        </aside>
        {/if}

        <!-- Center: Canvas (animation preview) -->
        <div class="canvas-area">
            <CanvasStage />
            <CanvasControls />
        </div>

        <!-- Right: Tools Panel -->
        <aside class="panel-right" class:collapsed={rightCollapsed}>
            <button
                class="collapse-toggle right-toggle"
                onclick={() => rightCollapsed = !rightCollapsed}
                title={rightCollapsed ? 'Show Tools' : 'Hide Tools'}
            >
                {rightCollapsed ? '\u25c2' : '\u25b8'}
            </button>
            {#if !rightCollapsed}
                <div class="panel-scroll">
                    <CollapsibleSection title="Properties" defaultOpen={true}>
                        <PropertiesPanel />
                    </CollapsibleSection>
                    <CollapsibleSection title="Layers" defaultOpen={false}>
                        <LayersPanel />
                    </CollapsibleSection>
                    <CollapsibleSection title="Bones" defaultOpen={false}>
                        <BonesPanel />
                    </CollapsibleSection>
                    <CollapsibleSection title="Assets" defaultOpen={false}>
                        <AssetsPanel />
                    </CollapsibleSection>
                    <CollapsibleSection title="Export" defaultOpen={false}>
                        <ExportPanel />
                    </CollapsibleSection>
                </div>
            {/if}
        </aside>
    </div>

    <!-- Bottom: Timeline (frame thumbnails) -->
    <div class="timeline-area" class:collapsed={timelineCollapsed}>
        <button
            class="timeline-toggle"
            onclick={() => timelineCollapsed = !timelineCollapsed}
        >
            {timelineCollapsed ? '\u25b4 Timeline' : '\u25be Timeline'}
        </button>
        {#if !timelineCollapsed}
            <Timeline />
        {/if}
    </div>
</div>

<style>
    .editor-app {
        display: flex;
        flex-direction: column;
        height: 100vh;
        overflow: hidden;
    }

    .editor-main {
        flex: 1;
        display: flex;
        overflow: hidden;
    }

    /* Left Panel */
    .panel-left {
        width: 280px;
        min-width: 280px;
        background: #1e293b;
        border-right: 1px solid #334155;
        display: flex;
        flex-direction: column;
        flex-shrink: 0;
        position: relative;
        transition: width 0.2s, min-width 0.2s;
    }

    .panel-left.collapsed {
        width: 28px;
        min-width: 28px;
    }

    /* Right Panel */
    .panel-right {
        width: 260px;
        min-width: 260px;
        background: #1e293b;
        border-left: 1px solid #334155;
        display: flex;
        flex-direction: column;
        flex-shrink: 0;
        position: relative;
        transition: width 0.2s, min-width 0.2s;
    }

    .panel-right.collapsed {
        width: 28px;
        min-width: 28px;
    }

    .panel-scroll {
        flex: 1;
        overflow-y: auto;
    }

    /* Collapse Toggles */
    .collapse-toggle {
        position: absolute;
        top: 8px;
        width: 20px;
        height: 20px;
        background: #334155;
        border: 1px solid #475569;
        color: #94a3b8;
        border-radius: 4px;
        cursor: pointer;
        font-size: 10px;
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 20;
        transition: all 0.15s;
    }

    .collapse-toggle:hover {
        background: #475569;
        color: #fff;
    }

    .left-toggle {
        right: 4px;
    }

    .panel-left.collapsed .left-toggle {
        right: 4px;
    }

    .right-toggle {
        left: 4px;
    }

    /* Canvas */
    .canvas-area {
        flex: 1;
        min-width: 0;
        position: relative;
        display: flex;
        flex-direction: column;
        overflow: hidden;
    }

    /* Timeline */
    .timeline-area {
        background: #1e293b;
        border-top: 1px solid #334155;
        flex-shrink: 0;
    }

    .timeline-area.collapsed {
        min-height: 0;
    }

    .timeline-toggle {
        width: 100%;
        padding: 4px 16px;
        background: #0f172a;
        border: none;
        border-bottom: 1px solid #334155;
        color: #64748b;
        cursor: pointer;
        font-size: 11px;
        text-align: left;
        transition: all 0.15s;
    }

    .timeline-toggle:hover {
        color: #94a3b8;
        background: #1e293b;
    }
</style>
