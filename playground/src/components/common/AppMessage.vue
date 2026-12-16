<script setup lang="ts">
import { useI18n } from "vue-i18n";
import { useMessage } from "../../composables/useMessage";

const { items, dismiss } = useMessage();
const { t } = useI18n();
</script>

<template>
  <Teleport to="body">
    <div class="message-host">
      <TransitionGroup name="message">
        <button
          v-for="item in items"
          :key="item.id"
          type="button"
          class="message"
          :class="item.type"
          role="status"
          :aria-label="t('message.close')"
          @click="dismiss(item.id)"
        >
          <svg
            v-if="item.type === 'success'"
            class="message-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.4"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M20 6 9 17l-5-5" />
          </svg>
          <svg
            v-else
            class="message-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.4"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="9" />
            <path d="M12 8v5M12 16h.01" />
          </svg>
          <span class="message-text">{{ item.text }}</span>
        </button>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<style scoped>
.message-host {
  position: fixed;
  top: 16px;
  left: 0;
  right: 0;
  z-index: 1000;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  pointer-events: none;
}

.message {
  pointer-events: auto;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  max-width: min(92vw, 560px);
  padding: 10px 14px;
  border: 0;
  border-radius: var(--radius-control);
  background: var(--fg);
  color: var(--bg);
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.18);
  font-size: 13px;
  line-height: 18px;
  text-align: left;
}

.message-icon {
  flex: none;
  width: 16px;
  height: 16px;
}

.message.success .message-icon {
  color: var(--success);
}

.message.error .message-icon {
  color: var(--danger);
}

.message-text {
  overflow-wrap: anywhere;
}

.message-enter-active,
.message-leave-active,
.message-move {
  transition:
    opacity 0.2s ease,
    transform 0.2s ease;
}

.message-enter-from,
.message-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}
</style>
