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
  <q-field
    v-if="isAllowedByAcl"
    :model-value="localValue"
    :data-cy="`field_${definition.name}`"
    class="entity-attribute-checkbox-list-field"
    borderless
    v-bind="uiProps.field"
    :disable="definition.inputSettings?.disable || false"
    :label="translateOrDefault('', 'label')"
    stack-label
    :hint="translateOrDefault('', 'hint')"
    :rules="rules"
  >
    <template #control>
      <q-option-group
        :model-value="localValue"
        :aria-label="translateOrDefault('', 'label') || undefined"
        v-bind="uiProps.optionGroup"
        type="checkbox"
        :options="options"
        :disable="definition.inputSettings?.disable || false"
        @update:model-value="updateValue"
      >
        <template #label="option">
          <span :data-cy="`field_${definition.name}_${option.value}`">
            {{ option.label }}
          </span>
        </template>
      </q-option-group>
    </template>
  </q-field>
  <!-- v8 ignore stop -->
</template>

<script setup lang="ts">
import {
  getNestedValue,
  type LinPulsarQFieldProps,
  type LinPulsarQOptionGroupProps,
  setNestedValue,
  useQuasarRules,
  useScopedI18n,
  useUiDesign,
} from '@linagora/lin-pulsar-core';
import { computed } from 'vue';
import { useApiEndpointContext } from '../../composables/useApiEndpointContext';
import { useFieldDisplayAcl } from '../../composables/useFieldDisplayAcl';
import { toListValues, toTextList } from '../../services/fieldValueService';
import type {
  AttributeFieldProps,
  EntityAttributeFieldOutputs,
  FieldCheckboxListSettings,
  FieldListValue,
} from '../../types/field';

const props = withDefaults(
  defineProps<AttributeFieldProps<FieldCheckboxListSettings>>(),
  {
    ignoreRules: false,
  }
);

/**
 * Whether the field is displayed, according to its ACL rule and to the ACL rule of its attribute, evaluated with the
 * entity of the form.
 */
const isAllowedByAcl = useFieldDisplayAcl(props);
const emits = defineEmits<EntityAttributeFieldOutputs>();
const localI18nScope = `${props.i18nScope}.fields.${props.definition.name}`;

const { ui } = useUiDesign();
const { translateOrDefault } = useScopedI18n(localI18nScope);
const apiEndpointContext = useApiEndpointContext();

const settings = props.definition.inputSettings;
const values = toListValues(settings?.values);
const optionLabel = settings?.optionLabel ?? 'value';

/**
 * Checkbox options: the label is the `options.<value>` translation, or the `optionLabel` property of the value, and the
 * options of `disabledValues` cannot be changed.
 */
const options = computed(() =>
  values.map((option) => ({
    value: option.value,
    label: translateOrDefault(
      String(option[optionLabel as keyof FieldListValue] ?? option.value),
      `options.${option.value}`
    ),
    disable: settings?.disabledValues?.includes(option.value) ?? false,
  }))
);

/**
 * Values shown checked: those of the attribute, read as a list of strings holding each value once, since a checkbox
 * unchecks one occurrence only. The field writes the attribute when the user changes it, and the form writes its
 * initial value, its known default values included (`useFormEntity`): the boxes always show what the entity holds, an
 * update the parent refuses included.
 */
const localValue = computed(() => [
  ...new Set(toTextList(getNestedValue(props.entity, props.definition.name))),
]);

const uiProps = {
  field: ui<LinPulsarQFieldProps>(
    `${props.uiNamespace}.${props.definition.name}`,
    'q-field'
  ),
  optionGroup: ui<LinPulsarQOptionGroupProps>(
    `${props.uiNamespace}.${props.definition.name}`,
    'q-option-group'
  ),
};

const rules = computed(() =>
  !props.ignoreRules && !settings?.ignoreRules
    ? useQuasarRules(
        props.instanceId,
        props.definition,
        [],
        localI18nScope,
        apiEndpointContext
      )
    : []
);

/**
 * Emits an 'update:entity' event with the entity holding the selected values.
 * @param selected - The selected values.
 */
function updateValue(selected: string[]) {
  emits(
    'update:entity',
    setNestedValue(props.entity, props.definition.name, selected)
  );
}
</script>
