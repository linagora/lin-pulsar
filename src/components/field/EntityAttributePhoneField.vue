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
  <q-input
    v-if="isAllowedByAcl"
    v-model="localValue"
    :data-cy="`field_${definition.name}`"
    class="entity-attribute-phone-field"
    type="tel"
    v-bind="uiProps"
    :disable="definition.inputSettings?.disable || false"
    :label="translateOrDefault('', 'label')"
    :hint="translateOrDefault('', 'hint')"
    :prefix="translateOrDefault('', 'prefix')"
    :suffix="translateOrDefault('', 'suffix')"
    :rules="rules"
    @update:model-value="updateValue"
    @change="formatValue"
  />
  <!-- v8 ignore stop -->
</template>

<script setup lang="ts">
import type { LinPulsarQInputProps } from '@linagora/lin-pulsar-core';
import {
  formatPhone,
  getNestedValue,
  setNestedValue,
  useCommonMapper,
  useQuasarRules,
  useScopedI18n,
  useUiDesign,
} from '@linagora/lin-pulsar-core';
import type { ValidationRule } from 'quasar';
import { computed, ref, watch } from 'vue';
import { useApiEndpointContext } from '../../composables/useApiEndpointContext';
import type {
  AttributeFieldProps,
  EntityAttributeFieldOutputs,
  FieldPhoneSettings,
} from '../../types/field';
import { useFieldDisplayAcl } from '../../composables/useFieldDisplayAcl';

const props = withDefaults(
  defineProps<AttributeFieldProps<FieldPhoneSettings>>(),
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

const localValue = ref<string | null>(
  getNestedValue(props.entity, props.definition.name) as string | null
);

const uiProps = ui<LinPulsarQInputProps>(
  `${props.uiNamespace}.${props.definition.name}`,
  'q-input'
);
const { translateOrDefault } = useScopedI18n(localI18nScope);
const { toPhoneMasks } = useCommonMapper();

/** The masks of `maskI18NKey`, or `masks` when this key gives none. */
const masks = computed<string[]>(() => {
  const { maskI18NKey, masks = [] } = props.definition.inputSettings ?? {};

  if (!maskI18NKey) {
    return masks;
  }

  // `toPhoneMasks` returns an unknown key as is, and an empty message as an empty mask: neither is a mask.
  const translatedMasks = toPhoneMasks(maskI18NKey).filter(
    (mask) => mask && mask !== maskI18NKey
  );

  return translatedMasks.length > 0 ? translatedMasks : masks;
});

const apiEndpointContext = useApiEndpointContext();

const rules = computed<ValidationRule[]>(() =>
  !props.ignoreRules && !props.definition.inputSettings?.ignoreRules
    ? useQuasarRules(
        props.instanceId,
        props.definition,
        ['minLength', 'maxLength', 'pattern'],
        localI18nScope,
        apiEndpointContext
      ).map(toFormattedRule)
    : []
);

watch(
  () => getNestedValue(props.entity, props.definition.name),
  (newValue) => {
    localValue.value = (newValue as string) ?? null;
  }
);

/**
 * Makes a rule check the formatted number, so that a complete number is valid while it is typed. A value that no mask
 * fits is checked as typed.
 * @param rule - The rule to apply to the formatted number.
 * @returns The rule checking the formatted number.
 */
function toFormattedRule(rule: ValidationRule): ValidationRule {
  return typeof rule === 'string'
    ? rule
    : (value, rules) => rule(formatPhone(value, masks.value) ?? value, rules);
}

/** Emits an 'update:entity' event with the entity holding the value of the field. */
function updateValue() {
  emits(
    'update:entity',
    setNestedValue(props.entity, props.definition.name, localValue.value)
  );
}

/**
 * Formats the number once it is typed: when the field is left or Enter is pressed, if the user modified it. A value that
 * no mask fits is kept as typed.
 */
function formatValue() {
  const formatted = formatPhone(localValue.value, masks.value);

  if (formatted !== undefined) {
    localValue.value = formatted;
    updateValue();
  }
}
</script>
