<script setup lang="ts">
import { useI18n } from "vue-i18n";
import type { CategoryItem, VariantItem } from "../data/catalog";

defineProps<{
  categories: CategoryItem[];
  variants: VariantItem[];
  selectedCategories: string[];
  selectedVariants: string[];
  categoryCounts: Record<string, number>;
  variantCounts: Record<string, number>;
  allCategoryCount: number;
  allVariantCount: number;
}>();

const emit = defineEmits<{
  "toggle-category": [name: string | null, multi: boolean];
  "toggle-variant": [label: string | null, multi: boolean];
}>();

const { t } = useI18n();
</script>

<template>
  <div class="filter-rail">
    <div v-if="categories.length" class="row">
      <span class="row-label">{{ t("filter.category") }}</span>
      <div class="chips">
        <button
          type="button"
          class="chip"
          :class="{ active: !selectedCategories.length }"
          @click="emit('toggle-category', null, false)"
        >
          {{ t("filter.all") }}
          <span class="count mono">{{ allCategoryCount }}</span>
        </button>
        <button
          v-for="category in categories"
          :key="category.name"
          type="button"
          class="chip"
          :class="{ active: selectedCategories.includes(category.name) }"
          @click="emit('toggle-category', category.name, $event.shiftKey)"
        >
          {{ category.name }}
          <span class="count mono">{{ categoryCounts[category.name] ?? 0 }}</span>
        </button>
      </div>
    </div>

    <div v-if="variants" class="row">
      <span class="row-label">{{ t("filter.variant") }}</span>
      <div class="chips">
        <button
          type="button"
          class="chip"
          :class="{ active: !selectedVariants.length }"
          @click="emit('toggle-variant', null, false)"
        >
          {{ t("filter.all") }}
          <span class="count mono">{{ allVariantCount }}</span>
        </button>
        <button
          v-for="variant in variants"
          :key="variant.label"
          type="button"
          class="chip"
          :class="{ active: selectedVariants.includes(variant.label) }"
          @click="emit('toggle-variant', variant.label, $event.shiftKey)"
        >
          {{ variant.label }}
          <span class="count mono">{{ variantCounts[variant.label] ?? 0 }}</span>
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.filter-rail {
  display: grid;
  gap: 8px;
}

.row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  min-width: 0;
}

.row-label {
  flex: none;
  width: 32px;
  color: var(--muted);
  font-size: 12px;
  line-height: 28px;
}

/* 不横向滚动：放不下时自然折行 */
.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  min-width: 0;
}

.chip {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 28px;
  padding: 0 10px;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: transparent;
  white-space: nowrap;
}

.chip:hover {
  background: var(--surface-hover);
}

.chip.active {
  border-color: var(--accent);
  color: var(--accent);
}

.count {
  color: var(--muted);
  font-size: 12px;
}
</style>
