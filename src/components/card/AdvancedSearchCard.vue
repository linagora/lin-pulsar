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
  <q-card
    v-if="isAllowedByAcl"
    v-bind="uiProps.card"
    class="advanced-search-card"
    data-cy="advanced-search-card"
  >
    <q-card-section
      v-if="te('title')"
      v-bind="uiProps.titleSection"
      class="row justify-start items-center q-pa-sm"
    >
      <q-icon
        v-if="uiProps.icon.name"
        v-bind="uiProps.icon"
        class="q-mr-sm"
        size="sm"
      />
      <span class="text-italic advanced-search-card--title">
        {{ t('title') }}
      </span>
    </q-card-section>

    <q-card-section
      v-bind="uiProps.defaultFiltersSection"
      class="q-pb-md advanced-search-card--default-filters"
    >
      <div class="row q-gutter-md">
        <div
          v-for="field in defaultFieldsDefinitions"
          :key="field.name"
          class="col-auto"
        >
          <EntityAttributeField
            :ui-namespace="`${localUiNamespace}.default-filters.fields.${field.name}`"
            :i18n-scope="localI18n"
            :instance-id="instanceId"
            :definition="field"
            :entity="localFilters"
            :ignore-rules="true"
            @update:entity="onFilterChange"
          />
        </div>

        <div
          v-if="advancedFieldsDefinitions.length > 0"
          class="col-auto"
        >
          <q-btn
            v-bind="uiProps.toggleButton"
            :icon="isExpanded ? 'expand_less' : 'expand_more'"
            :label="isExpanded ? t('lessFilters') : t('moreFilters')"
            data-cy="advanced-search-card--toggle-button"
            @click="toggleExpanded"
          />
        </div>
      </div>
    </q-card-section>

    <q-slide-transition>
      <div v-show="isAdvancedSectionDisplayed">
        <q-separator />
        <q-card-section
          v-bind="uiProps.advancedFiltersSection"
          class="q-pt-md advanced-search-card--advanced-filters"
          data-cy="advanced-search-card--advanced-section"
        >
          <div class="row q-gutter-md">
            <div
              v-for="field in advancedFieldsDefinitions"
              :key="field.name"
              class="col-auto"
            >
              <EntityAttributeField
                :ui-namespace="`${localUiNamespace}.advanced-filters.fields.${field.name}`"
                :i18n-scope="localI18n"
                :instance-id="instanceId"
                :definition="field"
                :entity="localFilters"
                :ignore-rules="true"
                @update:entity="onFilterChange"
              />
            </div>
          </div>
        </q-card-section>
      </div>
    </q-slide-transition>
  </q-card>
  <!-- v8 ignore stop -->
</template>

<script setup lang="ts">
import type {
  LinPulsarAttributeConfiguration,
  LinPulsarQBtnProps,
  LinPulsarQCardProps,
  LinPulsarQCardSectionProps,
  LinPulsarQIconProps,
} from '@linagora/lin-pulsar-core';
import {
  fromDot,
  getNestedValue,
  useScopedI18n,
  useUiDesign,
} from '@linagora/lin-pulsar-core';
import { computed, ref, watch } from 'vue';
import type {
  AdvancedSearchCardOutputs,
  AdvancedSearchCardProps,
} from '../../types/advancedSearchCard';
import EntityAttributeField from '../field/EntityAttributeField.vue';
import { useAclRule } from '../../composables/useAclRule';
import { useAttributeAcl } from '../../composables/useAttributeAcl';
import { useDisplayAcl } from '../../composables/useDisplayAcl';

const props = defineProps<AdvancedSearchCardProps>();

/** Whether the component is displayed, according to its ACL rule evaluated with its entity. */
const isAllowedByAcl = useDisplayAcl(
  () => props.acl,
  () => props.entity
);
const emit = defineEmits<AdvancedSearchCardOutputs>();

const localUiNamespace = `${props.uiNamespace}.advanced-search-card`;
const localI18n = `${props.i18nScope}.AdvancedSearchCard`;
const { t, te } = useScopedI18n(localI18n);
const { ui } = useUiDesign();

const uiProps = {
  card: ui<LinPulsarQCardProps>(localUiNamespace, 'q-card'),
  icon: ui<LinPulsarQIconProps>(localUiNamespace, 'q-icon'),
  titleSection: ui<LinPulsarQCardSectionProps>(
    `${localUiNamespace}.title-section`,
    'q-card-section'
  ),
  defaultFiltersSection: ui<LinPulsarQCardSectionProps>(
    `${localUiNamespace}.default-filters-section`,
    'q-card-section'
  ),
  advancedFiltersSection: ui<LinPulsarQCardSectionProps>(
    `${localUiNamespace}.advanced-filters-section`,
    'q-card-section'
  ),
  toggleButton: ui<LinPulsarQBtnProps>(
    `${localUiNamespace}.toggle-button`,
    'q-btn'
  ),
};

const isExpanded = ref(false);
/** The filters nested as the fields read them, set from the `filters` of the host by `receiveFilters`. */
const localFilters = ref<Record<string, unknown>>({});

const { isAttributeAllowed } = useAttributeAcl(localFilters);
const { isRuleAllowed } = useAclRule();

/**
 * Fields whose filter does not apply, since the user could neither see nor clear it: every field when the card is
 * refused by its ACL rule, otherwise those whose attribute ACL rule is refused for some filters.
 * @param filters - The filters, nested as the fields read them, the attribute ACL rules are evaluated with.
 * @returns The refused fields.
 */
function refusedFields(
  filters: Record<string, unknown>
): LinPulsarAttributeConfiguration[] {
  if (!isAllowedByAcl.value) {
    return props.fields;
  }

  return props.fields.filter((field) => !isRuleAllowed(field.acl, filters));
}

/**
 * Default filter fields, rendered in their configured order: those whose attribute ACL rule is allowed, so that a
 * hidden field leaves no empty column.
 */
const defaultFieldsDefinitions = computed(() =>
  props.fields.filter(
    (field) =>
      props.defaultFieldsNames.includes(field.name) && isAttributeAllowed(field)
  )
);

/**
 * Advanced filter fields: those whose attribute ACL rule is allowed. The toggle button is hidden when none is.
 */
const advancedFieldsDefinitions = computed(() =>
  props.fields.filter(
    (field) =>
      props.advancedFieldsNames.includes(field.name) &&
      isAttributeAllowed(field)
  )
);

/**
 * Whether the advanced section is displayed: it is expanded and holds a field. When a filter change refuses every
 * advanced field, the toggle button is hidden: an expanded section would stay open and empty, with no way to collapse
 * it. It opens again, still expanded, when one of its fields is allowed again.
 */
const isAdvancedSectionDisplayed = computed(
  () => isExpanded.value && advancedFieldsDefinitions.value.length > 0
);

const nestedFieldNames = computed(() =>
  props.fields.map((field) => field.name).filter((name) => name.includes('.'))
);

/**
 * Toggle the expanded state of the advanced filters section.
 */
function toggleExpanded(): void {
  isExpanded.value = !isExpanded.value;
}

/**
 * Flattens the nested values written by the fields back to dot-notation
 * filter keys, so the emitted filters stay keyed by field name. The filter of a field refused by
 * its attribute ACL rule, evaluated with these filters, is left out (`refusedFields`).
 * @param entity - The entity object updated by the field components.
 * @returns The filters object keyed by field name.
 */
function toFilters(entity: Record<string, unknown>): Record<string, unknown> {
  const filters = { ...entity };
  const roots = new Set(
    nestedFieldNames.value.map((name) => name.split('.')[0])
  );

  roots.forEach((root) => delete filters[root]);
  nestedFieldNames.value.forEach((name) => {
    const value = getNestedValue(entity, name);

    if (value !== undefined) {
      filters[name] = value;
    }
  });
  refusedFields(entity).forEach((field) => delete filters[field.name]);

  return filters;
}

/**
 * Receives the filters of the host, and receives them again when the ACL rule of the card changes. When a refused field
 * (`refusedFields`) holds a value, such as a filter the host restored from the URL, the filters are emitted at once
 * without it: it would otherwise filter the results without being displayed nor cleared. A card refused by its ACL rule
 * thus clears every filter of its fields.
 * @param filters - The filters of the host, keyed by field name.
 */
function receiveFilters(filters: Record<string, unknown>): void {
  localFilters.value = fromDot({ ...filters });

  const holdsRefusedFilter = refusedFields(localFilters.value).some(
    (field) => getNestedValue(localFilters.value, field.name) != null
  );
  if (holdsRefusedFilter) {
    emit('update:filters', toFilters(localFilters.value));
  }
}

watch(() => props.filters, receiveFilters, { deep: true, immediate: true });
watch(isAllowedByAcl, () => receiveFilters(props.filters));

/**
 * Handle filter changes from field components.
 * @param updatedFilters - The updated filters object from the field component.
 */
function onFilterChange(updatedFilters: Record<string, unknown>): void {
  localFilters.value = updatedFilters;
  emit('update:filters', toFilters(updatedFilters));
}
</script>
