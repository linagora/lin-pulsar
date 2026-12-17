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
  <div
    class="number-search-filter-panel"
    data-cy="number-search-filter-panel"
  >
    <q-input
      v-model="inputValue"
      v-bind="uiProps.input"
      type="number"
      :label="translateOrDefault('', 'inputLabel')"
      :hint="translateOrDefault('', 'inputHint')"
      :prefix="translateOrDefault('', 'inputPrefix')"
      :suffix="translateOrDefault('', 'inputSuffix')"
      data-cy="number-search-filter-panel_input"
      autofocus
      @keyup.enter="onSearch"
    />

    <q-checkbox
      v-model="isNegation"
      v-bind="uiProps.checkbox"
      :label="t('negateLabel')"
      data-cy="number-search-filter-panel_negate"
    />

    <q-option-group
      v-model="selectedOperatorKey"
      v-bind="uiProps.optionGroup"
      :options="operators"
      type="radio"
      data-cy="number-search-filter-panel_operators"
    />

    <q-btn
      v-bind="uiProps.searchButton"
      :label="t('searchButton')"
      data-cy="number-search-filter-panel_search"
      class="q-mt-sm float-right number-search-filter-panel_search"
      @click="onSearch"
    />
  </div>
</template>

<script setup lang="ts">
import type {
  LinPulsarFilterOperator,
  LinPulsarQBtnProps,
  LinPulsarQCheckboxProps,
  LinPulsarQInputProps,
  LinPulsarQOptionGroupProps,
} from '@linagora/lin-pulsar-core';
import {
  LinPulsarFilterValue,
  useScopedI18n,
  useUiDesign,
} from '@linagora/lin-pulsar-core';
import { computed, ref } from 'vue';
import type { LinPulsarFilterPanelSearchOutputs } from '../../types/linPulsarFilterPanel';
import type {
  NumberFilterOperatorKey,
  NumberSearchFilterPanelProps,
  NumberSearchFilterPanelUIProps,
} from '../../types/numberSearchFilterPanel';

const OPERATOR_KEYS: NumberFilterOperatorKey[] = [
  'inferior',
  'superior',
  'equals',
];

const OPERATOR_MAP: Record<NumberFilterOperatorKey, LinPulsarFilterOperator> = {
  inferior: 'lt_',
  superior: 'gt_',
  equals: '',
};

const props = defineProps<NumberSearchFilterPanelProps>();
const emit = defineEmits<LinPulsarFilterPanelSearchOutputs>();

const { t, translateOrDefault } = useScopedI18n(
  `${props.i18nScope}.NumberSearchFilterPanel`
);
const { ui } = useUiDesign();

const localUiNamespace = `${props.uiNamespace}.number-search-filter-panel`;

const uiProps: NumberSearchFilterPanelUIProps = {
  input: ui<LinPulsarQInputProps>(localUiNamespace, 'q-input'),
  checkbox: ui<LinPulsarQCheckboxProps>(localUiNamespace, 'q-checkbox'),
  optionGroup: ui<LinPulsarQOptionGroupProps>(
    localUiNamespace,
    'q-option-group'
  ),
  searchButton: ui<LinPulsarQBtnProps>(localUiNamespace, 'q-btn'),
};

const inputValue = ref<string | null>('');
const isNegation = ref(false);
const selectedOperatorKey = ref<NumberFilterOperatorKey>('equals');

const operators = computed(() =>
  OPERATOR_KEYS.map((key) => ({
    value: key,
    label: isNegation.value
      ? t(`operators.not${key.charAt(0).toUpperCase()}${key.slice(1)}`)
      : t(`operators.${key}`),
  }))
);

/**
 * Builds the LinPulsarFilterValue for the current form state.
 * @returns The constructed filter value.
 */
function buildFilterValue(): LinPulsarFilterValue {
  return new LinPulsarFilterValue(
    isNegation.value,
    OPERATOR_MAP[selectedOperatorKey.value],
    inputValue.value ?? ''
  );
}

/**
 * Emits the search event with the constructed filter value.
 * No-ops when the input is empty or holds only spaces, so that an empty search never creates or changes a chip.
 */
function onSearch(): void {
  if (!inputValue.value?.trim()) {
    return;
  }

  emit('search', {
    field: props.fieldName,
    values: [buildFilterValue()],
  });
}
</script>
