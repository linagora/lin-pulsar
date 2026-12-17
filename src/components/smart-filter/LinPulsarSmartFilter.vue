<!--
  Copyright (C) 2026 Linagora

  This program is free software: you can redistribute it and/or modify it under the terms of the GNU Affero General
  Public License as published by the Free Software Foundation, either version 3 of the License, or (at your option)
  any later version, provided you comply with the Additional Terms applicable for LinOpenFactory software by
  LINAGORA pursuant to Section 7 of the GNU Affero General Public License, subsections (b), (c), and (e), pursuant to
  which these Appropriate Legal Notices must notably (i) retain the display of the "LinOpenFactory™" trademark/logo at the top
  of the interface window, the display of the “You are using the Open Source and free version of LinOpenFactory™, powered by
  Linagora © 2009–2026. Contribute to LinOpenFactory R&D by subscribing to an Enterprise offer!” infobox and in the e-mails
  sent with the Program, notice appended to any type of outbound messages (e.g. e-mail and meeting requests) as well
  as in the LinOpenFactory user interface, (ii) retain all hypertext links between LinOpenFactory
  and https://linid.org/, as well as between LINAGORA and LINAGORA.com, and (iii) refrain from infringing LINAGORA
  intellectual property rights over its trademarks and commercial brands. Other Additional Terms apply, see
  <http://www.linagora.com/licenses/> for more details.

  This program is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY; without even the implied
  warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the GNU Affero General Public License for more
  details.

  You should have received a copy of the GNU Affero General Public License and its applicable Additional Terms for
  LinOpenFactory along with this program. If not, see <http://www.gnu.org/licenses/> for the GNU Affero
  General Public License version 3 and <http://www.linagora.com/licenses/> for the Additional Terms applicable to the
  LinOpenFactory software.
-->

<template>
  <!-- v8 ignore start -->
  <div
    v-if="isAllowedByAcl"
    class="lin-pulsar-smart-filter"
  >
    <q-field
      :stack-label="(filters?.length || 0) > 0"
      v-bind="uiProps.field"
      class="lin-pulsar-smart-filter--field"
      data-cy="lin-pulsar-smart-filter-field"
      :label="translateOrDefault('', 'label')"
      :hint="translateOrDefault('', 'hint')"
      :prefix="translateOrDefault('', 'prefix')"
      :suffix="translateOrDefault('', 'suffix')"
    >
      <template #prepend>
        <q-icon
          name="search"
          v-bind="uiProps.iconSearch"
        />
      </template>

      <template
        v-if="filters?.length"
        #control
      >
        <div
          class="row justify-center q-gutter-sm q-pt-sm lin-pulsar-smart-filter--chips"
          data-cy="lin-pulsar-smart-filter-chips"
        >
          <lin-pulsar-filter-chip
            v-for="filter in filters"
            :key="filter.id"
            :filter="filter"
            :ui-namespace="localUiNamespace"
            :i18n-scope="localI18nScope"
            @remove="onChipRemove"
          />
        </div>
      </template>

      <template #append>
        <q-icon
          v-if="filters?.length"
          name="close"
          class="cursor-pointer lin-pulsar-smart-filter--clear"
          data-cy="lin-pulsar-smart-filter-clear"
          v-bind="uiProps.iconClear"
          @click.stop="onClearFilters"
        />
        <q-icon
          v-if="!isFilterMenuOpen"
          name="arrow_drop_down"
          v-bind="uiProps.iconMenuOpen"
        />
        <q-icon
          v-else
          name="arrow_drop_up"
          v-bind="uiProps.iconMenuClose"
        />
      </template>

      <q-menu
        v-model="isFilterMenuOpen"
        :persistent="isMenuPersistent ?? false"
        class="row lin-pulsar-smart-filter--menu"
        anchor="bottom middle"
        self="top middle"
        data-cy="lin-pulsar-smart-filter-menu"
        v-bind="uiProps.menu"
      >
        <lin-pulsar-filter-panel
          v-model:selected="selectedFilterName"
          :filters="options?.filters ?? []"
          :ui-namespace="localUiNamespace"
          :i18n-scope="localI18nScope"
          data-cy="lin-pulsar-smart-filter-panel"
        >
          <template
            v-for="(panelComponent, type) in PANEL_COMPONENTS"
            :key="type"
            #[`filter-${type}`]
          >
            <component
              :is="panelComponent"
              v-if="panelComponent"
              :key="selectedFilterName"
              v-bind="currentPanelProps"
              @search="onSearch"
            />
          </template>
        </lin-pulsar-filter-panel>

        <q-separator
          v-bind="uiProps.separator"
          vertical
        />

        <lin-pulsar-favorite-panel
          :favorites="options?.filterSets ?? []"
          :filters="props?.filters ?? []"
          :ui-namespace="localUiNamespace"
          :i18n-scope="localI18nScope"
          data-cy="lin-pulsar-smart-favorite-panel"
          @apply="(data) => emit('apply:favorite', data)"
          @rename="(data) => emit('rename:favorite', data)"
          @delete="(data) => emit('delete:favorite', data)"
          @create="emit('create:favorite')"
          @override="(data) => emit('override:favorite', data)"
        >
          <template #default="{ favorite }">
            {{ favorite.label }}
            <q-tooltip>
              <lin-pulsar-filter-chip
                v-for="filter in favorite.filters"
                :key="filter.id"
                :filter="filter"
                :ui-namespace="localUiNamespace"
                :i18n-scope="localI18nScope"
              />
            </q-tooltip>
          </template>
        </lin-pulsar-favorite-panel>
      </q-menu>
    </q-field>
  </div>
  <!-- v8 ignore stop -->
</template>

<script lang="ts" setup>
import type {
  LinPulsarFilterType,
  LinPulsarQFieldProps,
  LinPulsarQIconProps,
  LinPulsarQMenuProps,
} from '@linagora/lin-pulsar-core';
import {
  LinPulsarFilter,
  useScopedI18n,
  useUiDesign,
} from '@linagora/lin-pulsar-core';
import type { Component } from 'vue';
import { computed, ref, watch } from 'vue';
import type { LinPulsarFilterPanelSearchPayload } from '../../types/linPulsarFilterPanel';
import type {
  LinPulsarSmartFilterOutputs,
  LinPulsarSmartFilterProps,
} from '../../types/linPulsarSmartFilter';
import LinPulsarFilterChip from '../chip/LinPulsarFilterChip.vue';
import DateSearchFilterPanel from './DateSearchFilterPanel.vue';
import LinPulsarFavoritePanel from './LinPulsarFavoritePanel.vue';
import LinPulsarFilterPanel from './LinPulsarFilterPanel.vue';
import ListSearchFilterPanel from './ListSearchFilterPanel.vue';
import NumberSearchFilterPanel from './NumberSearchFilterPanel.vue';
import TextSearchFilterPanel from './TextSearchFilterPanel.vue';
import TreeSearchFilterPanel from './TreeSearchFilterPanel.vue';
import { useDisplayAcl } from '../../composables/useDisplayAcl';

/** Filter types whose values from successive searches add up in the same chip, as an OR. */
const MERGED_FILTER_TYPES: LinPulsarFilterType[] = ['list', 'tree'];

const PANEL_COMPONENTS: Record<LinPulsarFilterType, Component> = {
  text: TextSearchFilterPanel,
  number: NumberSearchFilterPanel,
  date: DateSearchFilterPanel,
  list: ListSearchFilterPanel,
  tree: TreeSearchFilterPanel,
};

const props = defineProps<LinPulsarSmartFilterProps>();

/** Whether the component is displayed, according to its ACL rule evaluated with its entity. */
const isAllowedByAcl = useDisplayAcl(
  () => props.acl,
  () => props.entity
);
const emit = defineEmits<LinPulsarSmartFilterOutputs>();

const localUiNamespace = `${props.uiNamespace}.lin-pulsar-smart-filter`;
const { ui } = useUiDesign();
const localI18nScope = `${props.i18nScope}.LinPulsarSmartFilter`;
const { translateOrDefault } = useScopedI18n(localI18nScope);

const isFilterMenuOpen = ref(false);
const selectedFilterName = ref('');

let activeFilters: LinPulsarFilter[] = [];

watch(
  () => props.filters,
  (newFilters) => {
    activeFilters = (newFilters ?? []).map((f) =>
      Object.assign(Object.create(Object.getPrototypeOf(f)), f)
    );
  },
  { immediate: true }
);

watch(isFilterMenuOpen, (isOpen) => {
  if (!isOpen) {
    selectedFilterName.value = '';
  }
});

const uiProps = {
  field: ui<LinPulsarQFieldProps>(`${localUiNamespace}`, 'q-field'),
  menu: ui<LinPulsarQMenuProps>(`${localUiNamespace}`, 'q-menu'),
  iconSearch: ui<LinPulsarQIconProps>(
    `${localUiNamespace}.iconSearch`,
    'q-icon'
  ),
  iconClear: ui<LinPulsarQIconProps>(`${localUiNamespace}.iconClear`, 'q-icon'),
  separator: ui<LinPulsarQIconProps>(`${localUiNamespace}`, 'q-separator'),
  iconMenuClose: ui<LinPulsarQIconProps>(
    `${localUiNamespace}.iconMenuClose`,
    'q-icon'
  ),
  iconMenuOpen: ui<LinPulsarQIconProps>(
    `${localUiNamespace}.iconMenuOpen`,
    'q-icon'
  ),
};

/** The filter object corresponding to the currently selected name in the panel. */
const selectedFilter = computed<LinPulsarFilter | undefined>(() =>
  (props.options?.filters ?? []).find(
    (f) => f.name === selectedFilterName.value
  )
);

/** Props forwarded to the active search panel, derived from the selected filter's options. */
const currentPanelProps = computed(() => ({
  ...(selectedFilter.value?.options as Record<string, unknown>),
  fieldName: selectedFilter.value?.name,
  dynamicLabelOptions: selectedFilter.value?.dynamicLabelOptions,
  uiNamespace: localUiNamespace,
  i18nScope: localI18nScope,
}));

/**
 * Called when a search panel emits a `search` event.
 * Keeps one chip per filter: when the filter has no active chip, pushes a new `LinPulsarFilter` entry
 * to `activeFilters`. Otherwise, a new entry takes the place of its chips — several of them when they
 * were restored from a URL or a favorite: for the `list` and `tree` types, its values are those of the
 * chips followed by the new ones, each value once, as when ticking them together; for the other types,
 * whose second value would contradict the first one, its values are the new ones.
 * No-ops when no filter is selected or values is empty. A search that would leave the single chip of
 * the filter unchanged only closes the menu, without emitting.
 * @param payload - The search payload carrying the target field and new values.
 */
function onSearch(payload: LinPulsarFilterPanelSearchPayload): void {
  if (!selectedFilter.value || payload.values.length === 0) {
    return;
  }

  const chips = activeFilters.filter((filter) => filter.name === payload.field);
  const currentValues = chips.flatMap((filter) => filter.values);
  const values = MERGED_FILTER_TYPES.includes(selectedFilter.value.type)
    ? [...currentValues, ...payload.values].filter(
        (value, index, all) =>
          all.findIndex((other) => other.toString() === value.toString()) ===
          index
      )
    : payload.values;

  if (
    chips.length === 1 &&
    values.length === currentValues.length &&
    values.every(
      (value, index) => value.toString() === currentValues[index].toString()
    )
  ) {
    isFilterMenuOpen.value = false;
    return;
  }

  // A new instance, hence a new id, so that the chip is rendered again with its new values.
  const filter = new LinPulsarFilter(
    payload.field,
    selectedFilter.value.type,
    selectedFilter.value.options,
    values,
    selectedFilter.value.dynamicLabelOptions
  );

  if (chips.length === 0) {
    activeFilters.push(filter);
  } else {
    activeFilters = activeFilters.flatMap((active) => {
      if (active.name !== payload.field) {
        return [active];
      }
      return active === chips[0] ? [filter] : [];
    });
  }

  emitFilters();
  isFilterMenuOpen.value = false;
}

/**
 * Called when the user removes a filter chip.
 * Clears all values for the corresponding filter.
 * @param filterId - The id of the filter whose values should be cleared.
 */
function onChipRemove(filterId: string): void {
  activeFilters = activeFilters.filter((filter) => filter.id !== filterId);
  emitFilters();
}

/**
 * Called when the user clears the whole search.
 * Removes every active filter at once.
 */
function onClearFilters(): void {
  activeFilters = [];
  emitFilters();
}

/**
 * Emits `update:filters` with all filters that currently have applied values.
 */
function emitFilters(): void {
  emit(
    'update:filters',
    activeFilters.filter((f) => f.values.length > 0)
  );
}
</script>

<style lang="scss" scoped></style>
