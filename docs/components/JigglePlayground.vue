<script setup lang="ts">
import {
  DEFAULT_JIGGLE_OPTIONS,
  useJiggle,
  type JiggleEvent,
  type JigglePermissionState,
  type UseJiggleReturn,
} from "jigggle";
import { effectScope, onMounted, onUnmounted, reactive, ref, watch, type EffectScope } from "vue";
import { simulateJiggleBurst } from "./simulator";

interface LogEntry {
  id: number;
  type: "start" | "jiggle" | "end";
  time: string;
  detail: string;
}

const options = reactive({
  threshold: DEFAULT_JIGGLE_OPTIONS.threshold,
  windowMs: DEFAULT_JIGGLE_OPTIONS.windowMs,
  minReversals: DEFAULT_JIGGLE_OPTIONS.minReversals,
  cooldownMs: DEFAULT_JIGGLE_OPTIONS.cooldownMs,
  quietTimeoutMs: DEFAULT_JIGGLE_OPTIONS.quietTimeoutMs,
});

const isJiggling = ref(false);
const intensity = ref(0);
const count = ref(0);
const isSupported = ref(false);
const permissionState = ref<JigglePermissionState>("unsupported");
const eventLog = ref<LogEntry[]>([]);

let nextLogId = 1;
let activeScope: EffectScope | null = null;
let activeInstance: UseJiggleReturn | null = null;
let cancelSimulation: (() => void) | null = null;

function appendLog(type: LogEntry["type"], event: JiggleEvent): void {
  const time = new Date(event.timestamp).toLocaleTimeString([], {
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const pct = Math.round(event.intensity * 100);
  const detail =
    type === "end"
      ? `Jiggle ended (total count: ${event.count})`
      : `intensity ${pct}%, reversals ${event.reversals}, count #${event.count}`;
  eventLog.value = [{ id: nextLogId++, type, time, detail }, ...eventLog.value].slice(0, 8);
}

function mountDetector(): void {
  if (activeScope) {
    activeScope.stop();
    activeScope = null;
  }

  const scope = effectScope(true);
  const instance = scope.run(() =>
    useJiggle({
      threshold: options.threshold,
      windowMs: options.windowMs,
      minReversals: options.minReversals,
      cooldownMs: options.cooldownMs,
      quietTimeoutMs: options.quietTimeoutMs,
      onJiggleStart: (event) => appendLog("start", event),
      onJiggle: (event) => appendLog("jiggle", event),
      onJiggleEnd: (event) => appendLog("end", event),
    }),
  );

  if (!instance) return;

  activeScope = scope;
  activeInstance = instance;

  scope.run(() => {
    watch(
      () => [
        instance.isJiggling.value,
        instance.intensity.value,
        instance.count.value,
        instance.isSupported.value,
        instance.permissionState.value,
      ] as const,
      ([jiggling, currentIntensity, currentCount, supported, permission]) => {
        isJiggling.value = jiggling;
        intensity.value = currentIntensity;
        count.value = currentCount;
        isSupported.value = supported;
        permissionState.value = permission;
      },
      { immediate: true },
    );
  });
}

async function handleRequestPermission(): Promise<void> {
  if (!activeInstance) return;
  await activeInstance.requestPermission();
}

function handleReset(): void {
  if (cancelSimulation) {
    cancelSimulation();
    cancelSimulation = null;
  }
  activeInstance?.reset();
  eventLog.value = [];
}

function handleResetDefaults(): void {
  options.threshold = DEFAULT_JIGGLE_OPTIONS.threshold;
  options.windowMs = DEFAULT_JIGGLE_OPTIONS.windowMs;
  options.minReversals = DEFAULT_JIGGLE_OPTIONS.minReversals;
  options.cooldownMs = DEFAULT_JIGGLE_OPTIONS.cooldownMs;
  options.quietTimeoutMs = DEFAULT_JIGGLE_OPTIONS.quietTimeoutMs;
}

function triggerSimulation(mode: "jiggle" | "bump"): void {
  if (typeof window === "undefined") return;
  if (cancelSimulation) {
    cancelSimulation();
    cancelSimulation = null;
  }

  const impulses = Math.max(options.minReversals + 2, 6);
  const intervalMs = Math.max(25, Math.min(65, Math.floor(options.windowMs / (impulses + 1))));
  const magnitude = Math.max(options.threshold + 8, 22);

  cancelSimulation = simulateJiggleBurst(window, {
    mode,
    magnitude,
    impulses,
    intervalMs,
  });
}

onMounted(() => {
  mountDetector();
});

watch(
  () => [
    options.threshold,
    options.windowMs,
    options.minReversals,
    options.cooldownMs,
    options.quietTimeoutMs,
  ],
  () => {
    mountDetector();
  },
);

onUnmounted(() => {
  if (cancelSimulation) {
    cancelSimulation();
    cancelSimulation = null;
  }
  if (activeScope) {
    activeScope.stop();
    activeScope = null;
  }
  activeInstance = null;
});
</script>

<template>
  <div class="jiggle-playground">
    <div class="jp-status-card" :class="{ 'is-jiggling': isJiggling }">
      <div class="jp-header">
        <div>
          <div class="jp-state-title">
            {{ isJiggling ? "Jiggling Detected!" : "Idle - Shake or Simulate" }}
          </div>
          <div class="jp-pills">
            <span class="jp-pill" :class="isSupported ? 'jp-pill-ok' : 'jp-pill-muted'">
              DeviceMotion: {{ isSupported ? "Supported" : "Unavailable" }}
            </span>
            <span class="jp-pill" :class="`jp-pill-${permissionState}`">
              Permission: {{ permissionState }}
            </span>
          </div>
        </div>
        <div class="jp-count-box" aria-live="polite">
          <span class="jp-count-label">Count</span>
          <span class="jp-count-value">{{ count }}</span>
        </div>
      </div>

      <div class="jp-meter-wrap">
        <div class="jp-meter-header">
          <span>Intensity</span>
          <span>{{ Math.round(intensity * 100) }}%</span>
        </div>
        <div class="jp-meter-track" role="progressbar" :aria-valuenow="Math.round(intensity * 100)" aria-valuemin="0" aria-valuemax="100">
          <div class="jp-meter-fill" :style="{ width: `${Math.round(intensity * 100)}%` }" />
        </div>
      </div>

      <div class="jp-actions">
        <button
          v-if="permissionState === 'prompt'"
          type="button"
          class="jp-btn jp-btn-primary"
          @click="handleRequestPermission"
        >
          Enable Motion Sensors (iOS)
        </button>
        <button type="button" class="jp-btn jp-btn-primary" @click="triggerSimulation('jiggle')">
          Simulate Jiggle Burst
        </button>
        <button type="button" class="jp-btn" @click="triggerSimulation('bump')">
          Simulate Single Bump
        </button>
        <button type="button" class="jp-btn jp-btn-ghost" @click="handleReset">
          Reset
        </button>
      </div>
    </div>

    <div class="jp-panel">
      <div class="jp-panel-header">
        <h3>Detection Options</h3>
        <button type="button" class="jp-link-btn" @click="handleResetDefaults">
          Reset Defaults
        </button>
      </div>

      <div class="jp-controls">
        <label class="jp-control">
          <span class="jp-control-label">
            <span>threshold</span>
            <strong>{{ options.threshold }} m/s²</strong>
          </span>
          <input v-model.number="options.threshold" type="range" min="4" max="30" step="1" />
        </label>

        <label class="jp-control">
          <span class="jp-control-label">
            <span>windowMs</span>
            <strong>{{ options.windowMs }} ms</strong>
          </span>
          <input v-model.number="options.windowMs" type="range" min="200" max="1500" step="50" />
        </label>

        <label class="jp-control">
          <span class="jp-control-label">
            <span>minReversals</span>
            <strong>{{ options.minReversals }}</strong>
          </span>
          <input v-model.number="options.minReversals" type="range" min="2" max="10" step="1" />
        </label>

        <label class="jp-control">
          <span class="jp-control-label">
            <span>cooldownMs</span>
            <strong>{{ options.cooldownMs }} ms</strong>
          </span>
          <input v-model.number="options.cooldownMs" type="range" min="0" max="3000" step="100" />
        </label>

        <label class="jp-control">
          <span class="jp-control-label">
            <span>quietTimeoutMs</span>
            <strong>{{ options.quietTimeoutMs }} ms</strong>
          </span>
          <input v-model.number="options.quietTimeoutMs" type="range" min="100" max="1200" step="50" />
        </label>
      </div>
    </div>

    <div class="jp-panel">
      <div class="jp-panel-header">
        <h3>Event Log</h3>
        <span class="jp-muted">{{ eventLog.length }} recent</span>
      </div>
      <ul v-if="eventLog.length" class="jp-log">
        <li v-for="entry in eventLog" :key="entry.id" class="jp-log-item">
          <span class="jp-log-tag" :class="`jp-log-${entry.type}`">{{ entry.type }}</span>
          <span class="jp-log-time">{{ entry.time }}</span>
          <span class="jp-log-detail">{{ entry.detail }}</span>
        </li>
      </ul>
      <p v-else class="jp-empty">
        No events yet. Shake your phone or click <strong>Simulate Jiggle Burst</strong> above.
      </p>
    </div>
  </div>
</template>

<style scoped>
.jiggle-playground {
  display: grid;
  gap: 1.25rem;
  margin-top: 1.5rem;
}

.jp-status-card,
.jp-panel {
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  padding: 1.25rem;
  background: var(--vp-c-bg-soft);
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.jp-status-card.is-jiggling {
  border-color: var(--vp-c-brand-1);
  box-shadow: 0 0 0 3px var(--vp-c-brand-soft);
  animation: jp-shake 0.3s ease-in-out infinite;
}

@keyframes jp-shake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-5px) rotate(-0.6deg); }
  75% { transform: translateX(5px) rotate(0.6deg); }
}

@media (prefers-reduced-motion: reduce) {
  .jp-status-card.is-jiggling {
    animation: none;
  }
}

.jp-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  flex-wrap: wrap;
}

.jp-state-title {
  font-size: 1.2rem;
  font-weight: 700;
  color: var(--vp-c-text-1);
}

.jp-pills {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
  margin-top: 0.4rem;
}

.jp-pill {
  font-size: 0.78rem;
  padding: 0.18rem 0.55rem;
  border-radius: 999px;
  background: var(--vp-c-default-soft);
  color: var(--vp-c-text-2);
}

.jp-pill-ok,
.jp-pill-granted {
  background: var(--vp-c-tip-soft);
  color: var(--vp-c-tip-1);
}

.jp-pill-prompt {
  background: var(--vp-c-warning-soft);
  color: var(--vp-c-warning-1);
}

.jp-pill-denied {
  background: var(--vp-c-danger-soft);
  color: var(--vp-c-danger-1);
}

.jp-count-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: 72px;
  padding: 0.5rem 0.85rem;
  border-radius: 10px;
  background: var(--vp-c-bg);
  border: 1px solid var(--vp-c-divider);
}

.jp-count-label {
  font-size: 0.72rem;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--vp-c-text-2);
}

.jp-count-value {
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--vp-c-brand-1);
  line-height: 1.2;
}

.jp-meter-wrap {
  margin-top: 1rem;
}

.jp-meter-header {
  display: flex;
  justify-content: space-between;
  font-size: 0.85rem;
  color: var(--vp-c-text-2);
  margin-bottom: 0.35rem;
}

.jp-meter-track {
  height: 10px;
  border-radius: 999px;
  background: var(--vp-c-default-soft);
  overflow: hidden;
}

.jp-meter-fill {
  height: 100%;
  background: var(--vp-c-brand-1);
  transition: width 0.08s linear;
}

.jp-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
  margin-top: 1.1rem;
}

.jp-btn {
  padding: 0.48rem 0.9rem;
  border-radius: 8px;
  font-size: 0.88rem;
  font-weight: 600;
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg);
  color: var(--vp-c-text-1);
  cursor: pointer;
}

.jp-btn:hover {
  border-color: var(--vp-c-brand-1);
}

.jp-btn-primary {
  background: var(--vp-c-brand-3);
  border-color: var(--vp-c-brand-3);
  color: #ffffff;
}

.jp-btn-primary:hover {
  background: var(--vp-c-brand-2);
  border-color: var(--vp-c-brand-2);
}

.jp-btn-ghost {
  background: transparent;
}

.jp-panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.9rem;
}

.jp-panel-header h3 {
  margin: 0;
  font-size: 1rem;
}

.jp-link-btn {
  border: none;
  background: transparent;
  color: var(--vp-c-brand-1);
  font-size: 0.85rem;
  cursor: pointer;
}

.jp-controls {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 0.9rem 1.25rem;
}

.jp-control {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.jp-control-label {
  display: flex;
  justify-content: space-between;
  font-size: 0.85rem;
  color: var(--vp-c-text-2);
}

.jp-muted,
.jp-empty {
  font-size: 0.88rem;
  color: var(--vp-c-text-2);
  margin: 0;
}

.jp-log {
  list-style: none;
  padding: 0;
  margin: 0;
  display: grid;
  gap: 0.45rem;
}

.jp-log-item {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  font-size: 0.84rem;
  padding: 0.4rem 0.6rem;
  border-radius: 6px;
  background: var(--vp-c-bg);
}

.jp-log-tag {
  font-size: 0.72rem;
  font-weight: 700;
  text-transform: uppercase;
  padding: 0.1rem 0.45rem;
  border-radius: 4px;
}

.jp-log-start {
  background: var(--vp-c-tip-soft);
  color: var(--vp-c-tip-1);
}

.jp-log-jiggle {
  background: var(--vp-c-brand-soft);
  color: var(--vp-c-brand-1);
}

.jp-log-end {
  background: var(--vp-c-default-soft);
  color: var(--vp-c-text-2);
}

.jp-log-time {
  font-family: var(--vp-font-family-mono);
  color: var(--vp-c-text-2);
}

.jp-log-detail {
  color: var(--vp-c-text-1);
}
</style>
