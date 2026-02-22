<script lang="ts">
    type Props = {
        currentStep: number;
        onstepclick: (step: number) => void;
    };

    let { currentStep, onstepclick }: Props = $props();

    const steps = [
        { id: 1, label: 'Base Image', icon: '1' },
        { id: 2, label: 'Edit', icon: '2' },
        { id: 3, label: 'Animate', icon: '3' },
        { id: 4, label: 'Preview', icon: '4' },
        { id: 5, label: 'Export', icon: '5' },
    ];
</script>

<div class="stepper">
    {#each steps as step, i (step.id)}
        <button
            class="step"
            class:active={currentStep === step.id}
            class:completed={currentStep > step.id}
            onclick={() => onstepclick(step.id)}
        >
            <span class="step-num">{step.icon}</span>
            <span class="step-label">{step.label}</span>
        </button>
        {#if i < steps.length - 1}
            <div class="step-line" class:filled={currentStep > step.id}></div>
        {/if}
    {/each}
</div>

<style>
    .stepper {
        display: flex;
        align-items: center;
        padding: 6px 16px;
        background: #0f172a;
        border-bottom: 1px solid #334155;
        gap: 0;
    }

    .step {
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 4px 12px;
        background: transparent;
        border: none;
        color: #475569;
        cursor: pointer;
        font-size: 12px;
        transition: all 0.15s;
        border-radius: 4px;
        white-space: nowrap;
    }

    .step:hover {
        color: #94a3b8;
        background: #1e293b;
    }

    .step.active {
        color: #8b5cf6;
    }

    .step.completed {
        color: #10b981;
    }

    .step-num {
        width: 20px;
        height: 20px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 10px;
        font-weight: 600;
        border: 1.5px solid currentColor;
    }

    .step.active .step-num {
        background: #8b5cf6;
        border-color: #8b5cf6;
        color: white;
    }

    .step.completed .step-num {
        background: #10b981;
        border-color: #10b981;
        color: white;
    }

    .step-label {
        font-weight: 500;
    }

    .step-line {
        flex: 1;
        height: 1px;
        background: #334155;
        min-width: 20px;
    }

    .step-line.filled {
        background: #10b981;
    }
</style>
