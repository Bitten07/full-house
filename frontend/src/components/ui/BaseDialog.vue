<script setup>
// Diálogo modal sobre <dialog> nativo: foco preso, Esc fecha e o foco volta
// para o elemento que abriu.
import { ref, watch, nextTick, onBeforeUnmount } from 'vue';
import { X } from 'lucide-vue-next';

const props = defineProps({
  open: { type: Boolean, default: false },
  title: { type: String, required: true },
  width: { type: String, default: '420px' },
});
const emit = defineEmits(['close']);

const dialog = ref(null);
let opener = null;

watch(() => props.open, async (open) => {
  await nextTick();
  const el = dialog.value;
  if (!el) return;
  if (open && !el.open) {
    opener = document.activeElement;
    el.showModal();
    el.querySelector('[autofocus], input, select, textarea, button:not(.dialog-close)')?.focus();
  } else if (!open && el.open) {
    el.close();
    opener?.focus?.();
  }
}, { immediate: true });

onBeforeUnmount(() => { if (dialog.value?.open) dialog.value.close(); });

function onCancel(e) {
  e.preventDefault();
  emit('close');
}

function onBackdrop(e) {
  if (e.target === dialog.value) emit('close');
}
</script>

<template>
  <dialog
    ref="dialog"
    class="dialog"
    :style="{ '--w': width }"
    :aria-label="title"
    @cancel="onCancel"
    @mousedown="onBackdrop"
  >
    <header class="dialog-head">
      <h2>{{ title }}</h2>
      <button type="button" class="icon-btn dialog-close" aria-label="Fechar" @click="emit('close')">
        <X :size="18" />
      </button>
    </header>
    <div class="dialog-body">
      <slot />
    </div>
    <footer v-if="$slots.actions" class="dialog-actions">
      <slot name="actions" />
    </footer>
  </dialog>
</template>

<style scoped>
.dialog {
  width: min(var(--w), calc(100vw - 24px));
  max-height: calc(100dvh - 32px);
  padding: 0;
  border: 1px solid var(--line-strong);
  border-radius: 14px;
  background: var(--ink-2);
  color: var(--text);
  box-shadow: var(--shadow);
  overflow: auto;
}
.dialog[open] { animation: rise 0.22s var(--ease); }
.dialog::backdrop { background: rgba(5, 4, 2, 0.66); backdrop-filter: blur(2px); }

.dialog-head {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 16px 16px 4px 20px;
}
.dialog-head h2 { font-size: 18px; font-weight: 600; color: var(--gold-soft); }
.dialog-body { padding: 12px 20px 20px; display: grid; gap: 14px; }
.dialog-actions {
  display: flex; justify-content: flex-end; gap: 8px;
  padding: 14px 20px 18px;
  border-top: 1px solid var(--line);
}

@keyframes rise {
  from { opacity: 0; transform: translateY(10px) scale(0.98); }
  to { opacity: 1; transform: none; }
}
</style>
