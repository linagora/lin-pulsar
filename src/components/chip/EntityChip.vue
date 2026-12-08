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
  <q-chip
    v-if="isAllowedByAcl"
    v-bind="uiProps"
    class="entity-chip"
    data-cy="entity-chip"
    :label="label"
  />
  <!-- v8 ignore stop -->
</template>

<script setup lang="ts">
import type { LinPulsarQChipProps } from '@linagora/lin-pulsar-core';
import {
  getNestedValue,
  getUiDesign,
  isObject,
  useNunjucks,
  useScopedI18n,
  useUiDesign,
} from '@linagora/lin-pulsar-core';
import { computed } from 'vue';
import type { EntityChipProps } from '../../types/entityChip';
import { useDisplayAcl } from '../../composables/useDisplayAcl';

/** Global design namespace of the chips, holding the design shared by all the types. */
const BASE_DESIGN_NAMESPACE = 'entity-chip';

// The hosting zone also injects attributes the chip does not use, such as `isLoading`: keep them off the chip element.
defineOptions({ inheritAttrs: false });

const props = defineProps<EntityChipProps>();

/** Whether the component is displayed, according to its ACL rule evaluated with its entity. */
const isAllowedByAcl = useDisplayAcl(
  () => props.acl,
  () => props.entity
);

const localI18nScope = computed(() => {
  const prefix = props.i18nScope || props.instanceId;
  return prefix ? `${prefix}.EntityChip` : 'EntityChip';
});

const { t, te, translateOrDefault } = useScopedI18n(localI18nScope.value);
const { renderString } = useNunjucks();
const { ui } = useUiDesign();

const renderedType = computed(() =>
  props.type ? renderString(props.type, { entity: props.entity }).trim() : ''
);

/**
 * Gives the design namespace of the type of the chip under a design namespace of the chips.
 * @param namespace - The design namespace of the chips, empty when there is none.
 * @returns The design namespace of the type, empty without a namespace or a type.
 */
function toTypeDesignNamespace(namespace: string): string {
  return namespace && renderedType.value
    ? `${namespace}.${renderedType.value}`
    : '';
}

/** The global design of the type is not scoped to the module, so that a type is styled once for the application. */
const globalTypeDesignNamespace = computed(() =>
  toTypeDesignNamespace(BASE_DESIGN_NAMESPACE)
);

/** The local design shared by all the chips of the module or the column, whatever their type. */
const localDesignNamespace = computed(() => {
  const prefix = props.uiNamespace || props.instanceId;
  return prefix ? `${prefix}.${BASE_DESIGN_NAMESPACE}` : '';
});

const localTypeDesignNamespace = computed(() =>
  toTypeDesignNamespace(localDesignNamespace.value)
);

/**
 * Reads the `q-chip` design of a namespace as is, because `ui()` would complete it with the `default` design, which
 * must not override a less specific design of the chip. The props without any value are left out, so that they do not
 * hide the value of a less specific design either.
 * @param namespace - The design namespace, empty when there is none.
 * @returns The props of the design, empty when the namespace has no design.
 */
function readDesign(namespace: string): Partial<LinPulsarQChipProps> {
  if (!namespace) {
    return {};
  }
  const design = getNestedValue(getUiDesign(), `${namespace}.q-chip`);
  if (!isObject(design)) {
    return {};
  }
  return Object.fromEntries(
    Object.entries(design).filter(([, value]) => value != null)
  ) as Partial<LinPulsarQChipProps>;
}

/**
 * Each prop is taken from the local design of the type, then from the local design shared by all the types, then from
 * the global design of the type, then from the global design shared by all the types, then from the `default` design.
 * The local designs come first, so that a module or a column can give all its chips one style, over the global style
 * of their types.
 */
const uiProps = computed(() =>
  ui<LinPulsarQChipProps>(BASE_DESIGN_NAMESPACE, 'q-chip', {
    ...readDesign(globalTypeDesignNamespace.value),
    ...readDesign(localDesignNamespace.value),
    ...readDesign(localTypeDesignNamespace.value),
  })
);

/** An object item gives its attributes, as in EntityLink. A primitive item has none, so it is given as `value`. */
const labelParameters = computed(() =>
  isObject(props.entity) ? props.entity : { value: props.entity }
);

/** The message of the type when there is one, otherwise the `label` message shared by all the types. */
const labelKey = computed(() => {
  const typeLabelKey = `${renderedType.value}.label`;
  return renderedType.value && te(typeLabelKey) ? typeLabelKey : 'label';
});

/**
 * Without any message, a primitive item is shown as is, so that a list of values needs no translation. An object item
 * shows the missing key instead, as in EntityLink, since none of its attributes can stand for it.
 */
const label = computed(() =>
  isObject(props.entity)
    ? t(labelKey.value, labelParameters.value)
    : translateOrDefault(
        String(props.entity ?? ''),
        labelKey.value,
        labelParameters.value
      )
);
</script>

<style scoped></style>
