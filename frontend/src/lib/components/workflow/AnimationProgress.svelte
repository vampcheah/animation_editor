<script lang="ts">
    import type { GenerationJob } from '$lib/types/ai.js';
    import { cancelGeneration } from '$lib/services/aiService.js';
    import { api } from '$lib/utils/apiClient.js';

    type Props = {
        job: GenerationJob | null;
        label?: string;
    };

    let { job, label = 'Generating...' }: Props = $props();

    async function handleCancel() {
        if (job) {
            try {
                await api.cancelJob(job.job_id);
            } catch {
                // ignore
            }
            cancelGeneration();
        }
    }
</script>

{#if job}
    <div class="progress-container">
        <div class="progress-header">
            <span class="progress-label">{label}</span>
            <span class="progress-pct">{job.progress}%</span>
        </div>
        <div class="progress-bar">
            <div class="progress-fill" style="width: {job.progress}%"></div>
        </div>
        <div class="progress-status">
            <span class="status-text">{job.status}</span>
            <button class="cancel-btn" onclick={handleCancel}>Cancel</button>
        </div>
        {#if job.error}
            <div class="error-msg">{job.error}</div>
        {/if}
    </div>
{/if}

<style>
    .progress-container {
        display: flex;
        flex-direction: column;
        gap: 6px;
        padding: 10px;
        background: #0f172a;
        border: 1px solid #334155;
        border-radius: 6px;
    }
    .progress-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
    }
    .progress-label {
        font-size: 12px;
        color: #e2e8f0;
    }
    .progress-pct {
        font-size: 12px;
        color: #a78bfa;
        font-weight: 500;
    }
    .progress-bar {
        height: 4px;
        background: #334155;
        border-radius: 2px;
        overflow: hidden;
    }
    .progress-fill {
        height: 100%;
        background: linear-gradient(90deg, #8b5cf6, #6366f1);
        transition: width 0.3s ease;
        border-radius: 2px;
    }
    .progress-status {
        display: flex;
        justify-content: space-between;
        align-items: center;
    }
    .status-text {
        font-size: 10px;
        color: #64748b;
        text-transform: capitalize;
    }
    .cancel-btn {
        background: transparent;
        border: 1px solid #475569;
        color: #94a3b8;
        padding: 2px 8px;
        border-radius: 4px;
        cursor: pointer;
        font-size: 10px;
    }
    .cancel-btn:hover {
        color: #ef4444;
        border-color: #ef4444;
    }
    .error-msg {
        font-size: 11px;
        color: #ef4444;
        padding: 4px;
    }
</style>
