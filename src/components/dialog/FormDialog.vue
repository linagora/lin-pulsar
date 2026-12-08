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
  <q-dialog
    :model-value="show"
    v-bind="uiProps.dialog"
    data-cy="form-dialog"
    @hide="onClose"
  >
    <q-card
      ref="dialogRef"
      v-bind="uiProps.card"
      data-cy="form-dialog_card"
    >
      <q-card-section
        v-bind="uiProps.titleSection"
        class="drag-handle"
      >
        <h3
          class="q-my-none form-dialog--title"
          data-cy="form-dialog_title"
        >
          {{ title }}
        </h3>
      </q-card-section>

      <!-- eslint-disable vue/no-v-text-v-html-on-component vue/no-v-html -->
      <q-card-section
        v-bind="uiProps.contentSection"
        data-cy="form-dialog_content"
        v-html="content"
      />
      <!-- eslint-enable vue/no-v-text-v-html-on-component vue/no-v-html -->

      <q-form
        class="form-dialog--form"
        @submit="handleSubmit"
      >
        <q-card-section
          v-for="field in formFields"
          v-show="allowedFormFields.includes(field)"
          :key="field.name"
          v-bind="uiProps.fieldSection"
          class="form-dialog--form-section--field"
          :data-cy="`form-dialog_field-container_${field.name}`"
        >
          <EntityAttributeField
            v-model:entity="formData"
            :i18n-scope="i18nScope"
            :ui-namespace="localUiNamespace"
            :instance-id="instanceId"
            :definition="field"
          />
        </q-card-section>
        <q-card-actions v-bind="uiProps.cardActions">
          <ButtonsCard
            :ui-namespace="localUiNamespace"
            :i18n-scope="i18nScope"
            :is-loading="isLoading"
            confirm-btn-type="submit"
            @cancel="onClose"
          />
        </q-card-actions>
      </q-form>
    </q-card>
  </q-dialog>
  <!-- v8 ignore stop -->
</template>

<script setup lang="ts">
import type {
  LinPulsarAttributeConfiguration,
  LinPulsarQCardActionsProps,
  LinPulsarQCardProps,
  LinPulsarQCardSectionProps,
  LinPulsarQDialogProps,
} from '@linagora/lin-pulsar-core';
import { useDialog, useUiDesign } from '@linagora/lin-pulsar-core';
import { computed, ref } from 'vue';
import { useAttributeAcl } from '../../composables/useAttributeAcl';
import { useFormEntity } from '../../composables/useFormEntity';
import type { FormDialogEvent } from '../../types/dialog';
import { DialogKey } from '../../types/dialog';
import ButtonsCard from '../card/ButtonsCard.vue';
import EntityAttributeField from '../field/EntityAttributeField.vue';

const { show, dialogRef } = useDialog<FormDialogEvent>(DialogKey.Form, onOpen);
void dialogRef.value;
const title = ref<string>('');
const content = ref<string>('');
const uiNamespace = ref<string>('');
const i18nScope = ref<string>('');
const instanceId = ref<string>('');
const formFields = ref<LinPulsarAttributeConfiguration[]>([]);
const isLoading = ref(false);
const { entity: formData } = useFormEntity(formFields);
const { isAttributeAllowed } = useAttributeAcl(formData);

/**
 * Fields displayed in the form: those whose attribute ACL rule is allowed for the form data. The section of a refused
 * field is hidden, so that it leaves no empty section, but not removed: its field component stays instantiated, so that
 * it keeps the value of its attribute consistent, such as the selection of a dynamic list dropped when its route
 * changes.
 */
const allowedFormFields = computed(() =>
  formFields.value.filter(isAttributeAllowed)
);
let onSubmit: (formData: Record<string, unknown>) => Promise<void>;
let afterClose: () => void;

const { ui } = useUiDesign();

const localUiNamespace = computed(() => `${uiNamespace.value}.form-dialog`);

const uiProps = computed(() => ({
  dialog: ui<LinPulsarQDialogProps>(localUiNamespace.value, 'q-dialog'),
  card: ui<LinPulsarQCardProps>(localUiNamespace.value, 'q-card'),
  titleSection: ui<LinPulsarQCardSectionProps>(
    `${localUiNamespace.value}.title-section`,
    'q-card-section'
  ),
  contentSection: ui<LinPulsarQCardSectionProps>(
    `${localUiNamespace.value}.content-section`,
    'q-card-section'
  ),
  fieldSection: ui<LinPulsarQCardSectionProps>(
    `${localUiNamespace.value}.field-section`,
    'q-card-section'
  ),
  cardActions: ui<LinPulsarQCardActionsProps>(
    localUiNamespace.value,
    'q-card-actions'
  ),
}));

/**
 * Handles the submit action.
 * Calls onSubmit with the current form data. Closes the dialog on success;
 * keeps it open if onSubmit rejects so the user can correct errors.
 * Errors from onSubmit are caught here to prevent unhandled promise rejections —
 * onSubmit is responsible for its own error handling and must re-throw to signal
 * failure (e.g. After displaying an error notification).
 */
async function handleSubmit() {
  isLoading.value = true;
  try {
    await onSubmit(formData.value);
    onClose();
  } catch {
    // onSubmit handles its own errors; keep the dialog open for correction
  } finally {
    isLoading.value = false;
  }
}

/**
 * Handles the close event. Closes the dialog.
 */
function onClose() {
  formData.value = {};
  isLoading.value = false;
  show.value = false;
  afterClose();
}

/**
 * Handles the open event.
 * Opens the dialog and sets the title and content based on the event data.
 * @param dialogData - The data for the form dialog.
 */
function onOpen(dialogData: FormDialogEvent) {
  uiNamespace.value = dialogData.uiNamespace;
  i18nScope.value = dialogData.i18nScope;
  instanceId.value = dialogData.instanceId || '';
  title.value = dialogData.title || '';
  content.value = dialogData.content || '';
  formFields.value = dialogData.formFields || [];
  formData.value = dialogData.initialFormData || {};
  onSubmit = dialogData.onSubmit || (() => Promise.resolve());
  afterClose = dialogData.afterClose || (() => {});
}
</script>

<style lang="scss" scoped>
.drag-handle {
  cursor: move;
  user-select: none;
}
</style>
