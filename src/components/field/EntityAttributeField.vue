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
  <component
    :is="field"
    v-if="field"
    class="entity-attribute-field"
    :ui-namespace="`${uiNamespace}.EntityAttributeField`"
    :instance-id="instanceId"
    :i18n-scope="i18nScope"
    :definition="definition"
    :entity="entity"
    :ignore-rules="ignoreRules"
    :acl="acl"
    @update:entity="updateEntity"
  />
  <!-- v8 ignore stop -->
</template>

<script setup lang="ts">
import { uiEventSubject } from '@linagora/lin-pulsar-core';
import type { Component } from 'vue';
import { computed, defineAsyncComponent } from 'vue';
import type {
  AttributeFieldProps,
  EntityAttributeFieldOutputs,
} from '../../types/field';

/**
 * The field component of the input type is rendered whatever the ACL: it receives the `acl` rule, evaluates it with the
 * rule of its attribute (`definition.acl`), and renders nothing and loads nothing while it is refused. It stays
 * instantiated, so that it keeps the value of its attribute consistent while it is hidden, such as the selection of a
 * dynamic list dropped when its route changes.
 */
const props = withDefaults(defineProps<AttributeFieldProps>(), {
  ignoreRules: false,
});
const emits = defineEmits<EntityAttributeFieldOutputs>();

const fieldTypes: Record<string, Component> = {
  Boolean: defineAsyncComponent(
    () => import('./EntityAttributeBooleanField.vue')
  ),
  Number: defineAsyncComponent(
    () => import('./EntityAttributeNumberField.vue')
  ),
  Text: defineAsyncComponent(() => import('./EntityAttributeTextField.vue')),
  Date: defineAsyncComponent(() => import('./EntityAttributeDateField.vue')),
  List: defineAsyncComponent(() => import('./EntityAttributeListField.vue')),
  CheckboxList: defineAsyncComponent(
    () => import('./EntityAttributeCheckboxListField.vue')
  ),
  DynamicList: defineAsyncComponent(
    () => import('./EntityAttributeDynamicListField.vue')
  ),
  TextArea: defineAsyncComponent(
    () => import('./EntityAttributeTextAreaField.vue')
  ),
  TextList: defineAsyncComponent(
    () => import('./EntityAttributeTextListField.vue')
  ),
  Email: defineAsyncComponent(() => import('./EntityAttributeEmailField.vue')),
  Phone: defineAsyncComponent(() => import('./EntityAttributePhoneField.vue')),
  File: defineAsyncComponent(() => import('./EntityAttributeFileField.vue')),
  Tree: defineAsyncComponent(() => import('./EntityAttributeTreeField.vue')),
  GroupedDynamicList: defineAsyncComponent(
    () => import('./EntityAttributeGroupedDynamicListField.vue')
  ),
};

const field = computed<Component | undefined>(
  () => fieldTypes[props.definition.input]
);

/**
 * Emits an 'update:entity' event with the updated entity object when the toggle changes.
 * Updates the value of the attribute in the entity using the local reactive value.
 * @param entity - The updated entity object containing the new attribute values.
 */
function updateEntity(entity: Record<string, unknown>) {
  emits('update:entity', entity);
  if (props.emitOnUpdate) {
    uiEventSubject.next({
      key: props.emitOnUpdate,
      data: entity,
    });
  }
}
</script>
