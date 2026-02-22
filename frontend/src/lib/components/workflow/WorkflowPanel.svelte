<script lang="ts">
    import BaseImageStep from './BaseImageStep.svelte';
    import ImageEditStep from './ImageEditStep.svelte';
    import AnimationStep from './AnimationStep.svelte';
    import AnimationProgress from './AnimationProgress.svelte';
    import { AiSettingsModal } from '$lib/components/ai';
    import {
        getCurrentPhase,
        getImageGenJob,
        getAnimationJob,
    } from '$lib/stores/workflowStore.svelte.js';

    let phase = $derived(getCurrentPhase());
    let imageJob = $derived(getImageGenJob());
    let animJob = $derived(getAnimationJob());
    let showSettings = $state(false);

    let isImageGenerating = $derived(
        imageJob?.status === 'pending' || imageJob?.status === 'processing',
    );
    let isAnimGenerating = $derived(
        animJob?.status === 'pending' || animJob?.status === 'processing',
    );
</script>

<div class="workflow-panel">
    <div class="panel-header">
        <h3>Workflow</h3>
        <button
            class="settings-btn"
            onclick={() => (showSettings = true)}
            title="Provider Settings"
        >
            &#9881;
        </button>
    </div>

    {#if isImageGenerating}
        <AnimationProgress
            job={imageJob}
            label="Generating Image..."
        />
    {:else if isAnimGenerating}
        <AnimationProgress
            job={animJob}
            label="Generating Animation..."
        />
    {:else if phase === 'idle' || phase === 'base_image'}
        <BaseImageStep />
    {:else if phase === 'editing'}
        <ImageEditStep />
    {:else if phase === 'animation' || phase === 'preview'}
        <AnimationStep />
    {:else}
        <BaseImageStep />
    {/if}
</div>

<AiSettingsModal open={showSettings} onclose={() => (showSettings = false)} />

<style>
    .workflow-panel {
        padding: 12px;
        display: flex;
        flex-direction: column;
        gap: 12px;
        height: 100%;
        overflow-y: auto;
    }

    .panel-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
    }

    .panel-header h3 {
        margin: 0;
        font-size: 12px;
        text-transform: uppercase;
        color: #a78bfa;
        letter-spacing: 0.05em;
    }

    .settings-btn {
        background: transparent;
        border: none;
        color: #64748b;
        cursor: pointer;
        font-size: 16px;
        padding: 4px;
    }
    .settings-btn:hover {
        color: #a78bfa;
    }
</style>
