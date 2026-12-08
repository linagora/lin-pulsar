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
  <q-file
    v-if="isAllowedByAcl"
    v-model="localValue"
    :data-cy="`field_${definition.name}`"
    class="entity-attribute-file-field"
    clearable
    v-bind="uiProps"
    :accept="accept"
    :disable="definition.inputSettings?.disable || false"
    :label="translateOrDefault('', 'label')"
    :hint="translateOrDefault('', 'hint')"
    :rules="rules"
    @update:model-value="updateValue"
  />
  <!-- v8 ignore stop -->
</template>

<script setup lang="ts">
import type { LinPulsarQFileProps } from '@linagora/lin-pulsar-core';
import {
  getNestedValue,
  setNestedValue,
  useQuasarRules,
  useScopedI18n,
  useUiDesign,
} from '@linagora/lin-pulsar-core';
import { computed, ref, watch } from 'vue';
import { useApiEndpointContext } from '../../composables/useApiEndpointContext';
import type {
  AttributeFieldProps,
  EntityAttributeFieldOutputs,
  FieldFileSettings,
} from '../../types/field';
import { useFieldDisplayAcl } from '../../composables/useFieldDisplayAcl';

const props = withDefaults(
  defineProps<AttributeFieldProps<FieldFileSettings>>(),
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

const localValue = ref<File | null>(
  (getNestedValue(props.entity, props.definition.name) as File | null) ?? null
);

const uiProps = ui<LinPulsarQFileProps>(
  `${props.uiNamespace}.${props.definition.name}`,
  'q-file'
);
const { translateOrDefault } = useScopedI18n(localI18nScope);

/** Allowed extensions normalized to lowercase without the leading dot. */
const allowedExtensions = computed(() =>
  (props.definition.inputSettings?.allowedExtensions ?? []).map((extension) =>
    extension.toLowerCase().replace(/^\./, '')
  )
);

/** Value of the native `accept` attribute, restricting the file picker to the allowed extensions. */
const accept = computed(() =>
  allowedExtensions.value.length > 0
    ? allowedExtensions.value.map((extension) => `.${extension}`).join(',')
    : undefined
);

const apiEndpointContext = useApiEndpointContext();

const rules = computed(() =>
  !props.ignoreRules && !props.definition.inputSettings?.ignoreRules
    ? useQuasarRules(
        props.instanceId,
        props.definition,
        ['maxFileSize', 'allowedExtensions'],
        localI18nScope,
        apiEndpointContext
      )
    : []
);

watch(
  () => getNestedValue(props.entity, props.definition.name),
  (newValue) => {
    localValue.value = (newValue as File) ?? null;
  }
);

/**
 * Emits an 'update:entity' event with the updated entity object when the selected file changes.
 * Updates the value of the attribute in the entity using the local reactive value.
 */
function updateValue() {
  emits(
    'update:entity',
    setNestedValue(props.entity, props.definition.name, localValue.value)
  );
}
</script>
