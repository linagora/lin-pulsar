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
  <q-select
    v-if="isAllowedByAcl"
    v-model="localValue"
    :data-cy="`field_${definition.name}`"
    class="entity-attribute-text-list-field"
    v-bind="uiProps"
    :disable="definition.inputSettings?.disable || false"
    :label="translateOrDefault('', 'label')"
    :hint="translateOrDefault('', 'hint')"
    :prefix="translateOrDefault('', 'prefix')"
    :suffix="translateOrDefault('', 'suffix')"
    multiple
    use-input
    use-chips
    hide-dropdown-icon
    input-debounce="0"
    :rules="rules"
    @new-value="addValue"
    @input-value="pendingValue = $event"
    @focusout="addPendingValue"
    @update:model-value="updateValue"
  />
  <!-- v8 ignore stop -->
</template>

<script setup lang="ts">
import {
  getNestedValue,
  type LinPulsarQSelectProps,
  setNestedValue,
  useQuasarRules,
  useScopedI18n,
  useUiDesign,
} from '@linagora/lin-pulsar-core';
import { computed, ref, watch } from 'vue';
import { useApiEndpointContext } from '../../composables/useApiEndpointContext';
import { toTextList } from '../../services/fieldValueService';
import type {
  AttributeFieldProps,
  EntityAttributeFieldOutputs,
  FieldTextListSettings,
} from '../../types/field';
import { useFieldDisplayAcl } from '../../composables/useFieldDisplayAcl';

const props = withDefaults(
  defineProps<AttributeFieldProps<FieldTextListSettings>>(),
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

// Set at once by the `immediate` watcher of the attribute.
const localValue = ref<string[]>([]);
const pendingValue = ref('');

const uiProps = ui<LinPulsarQSelectProps>(
  `${props.uiNamespace}.${props.definition.name}`,
  'q-select'
);
const { translateOrDefault } = useScopedI18n(localI18nScope);

const apiEndpointContext = useApiEndpointContext();

const rules = computed(() =>
  !props.ignoreRules && !props.definition.inputSettings?.ignoreRules
    ? useQuasarRules(
        props.instanceId,
        props.definition,
        [],
        localI18nScope,
        apiEndpointContext
      )
    : []
);

// The attribute is only read here: the field writes it when the user changes it, and the form writes its initial
// value (`useFormEntity`).
watch(
  () => getNestedValue(props.entity, props.definition.name),
  (newValue) => {
    localValue.value = toTextList(newValue);
  },
  { immediate: true }
);

/**
 * Adds the typed value to the list when the user presses Enter. The value is trimmed, a blank value is ignored, and a
 * value already in the list is not added twice.
 * @param inputValue - The text typed in the field.
 * @param done - The Quasar callback that adds the value to the model and clears the input.
 */
function addValue(
  inputValue: string,
  done: (item?: string, mode?: 'add' | 'add-unique' | 'toggle') => void
): void {
  const value = inputValue.trim();

  if (value) {
    done(value, 'add-unique');
  } else {
    done();
  }
}

/**
 * Adds the text typed but not confirmed with Enter when the focus leaves the field, so that submitting the form does
 * not lose it. It listens to the native focusout, which precedes the click on a submit button, and not to the Quasar
 * blur event, which comes after a timer and then clears the text. The value is trimmed, a blank value is ignored, and
 * a value already in the list is not added twice.
 *
 * The focus moving inside the field, for example to the remove icon of a chip, keeps the text: Quasar leaves it in the
 * input then, so adding it would show it both as a chip and in the input.
 * @param event - The native focusout event, whose related target is the element receiving the focus, if any.
 */
function addPendingValue(event?: FocusEvent): void {
  const field = event?.currentTarget;
  const focused = event?.relatedTarget;

  if (
    field instanceof Node &&
    focused instanceof Node &&
    field.contains(focused)
  ) {
    return;
  }

  const value = pendingValue.value.trim();

  pendingValue.value = '';

  if (!value || localValue.value.includes(value)) {
    return;
  }

  localValue.value = [...localValue.value, value];
  updateValue();
}

/**
 * Emits an 'update:entity' event with the updated entity object when a value is added or removed. An empty list is
 * kept as an empty list, so that the request can clear the attribute.
 */
function updateValue() {
  emits(
    'update:entity',
    setNestedValue(props.entity, props.definition.name, localValue.value)
  );
}
</script>
