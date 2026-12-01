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
    v-bind="uiProps.card"
    class="q-mb-md q-px-md generic-editable-table-card"
    data-cy="generic-editable-table-card"
  >
    <q-card-section
      v-bind="uiProps.headerSection"
      class="row items-center justify-between"
    >
      <h4
        v-if="te('title')"
        class="q-my-none text-subtitle1 generic-editable-table-card--title"
        data-cy="generic-editable-table-card_title"
      >
        {{ t('title') }}
      </h4>
      <q-space />
      <ButtonsCard
        v-if="enableActions"
        :ui-namespace="localUiNamespace"
        :i18n-scope="localI18nScope"
        :show-confirm-button="false"
        :show-cancel-button="false"
      >
        <template #append-buttons>
          <slot name="prepend-header-actions" />
          <LinPulsarZoneRenderer
            :zone="`${localUiNamespace}.header-actions`"
            :entity="entity || {}"
            :instance-id="instanceId"
            :ui-namespace="`${localUiNamespace}.buttons-card`"
            :i18n-scope="`${localI18nScope}.ButtonsCard`"
          />
          <q-btn
            v-if="isCreateAllowed"
            v-bind="uiProps.addButton"
            :label="t('ButtonsCard.add')"
            class="buttons-card--add-button"
            data-cy="generic-editable-table-card_add-button"
            @click="openCreateDialog"
          />
          <slot name="append-header-actions" />
        </template>
      </ButtonsCard>
    </q-card-section>
    <q-card-section v-bind="uiProps.tableSection">
      <GenericEntityTable
        v-model:pagination="pagination"
        :ui-namespace="localUiNamespace"
        :i18n-scope="localI18nScope"
        :rows="items"
        :columns="columns"
        :loading="isLoading"
        :row-key="rowKey"
        @request="onRequest"
      >
        <template
          v-if="enableRowActions"
          #actions="{ row, rowKey: key }"
        >
          <slot
            name="prepend-row-actions"
            :row="row"
            :row-key="key"
          />
          <LinPulsarZoneRenderer
            :zone="`${localUiNamespace}.row-actions`"
            :entity="entity || {}"
            :row="row"
            :row-key="key"
            :instance-id="instanceId"
            :ui-namespace="localUiNamespace"
            :i18n-scope="localI18nScope"
          />
          <q-btn
            v-if="isUpdateAllowed"
            v-bind="uiProps.editButton"
            :label="t('editButton')"
            class="generic-editable-table-card--edit-button"
            :data-cy="`edit-button_${key}`"
            @click="openEditDialog(row)"
          />
          <q-btn
            v-if="isDeleteAllowed"
            v-bind="uiProps.deleteButton"
            :label="t('deleteButton')"
            class="generic-editable-table-card--delete-button"
            :data-cy="`delete-button_${key}`"
            @click="openDeleteDialog(row)"
          />
          <slot
            name="append-row-actions"
            :row="row"
            :row-key="key"
          />
        </template>
      </GenericEntityTable>
    </q-card-section>
  </q-card>
  <!-- v8 ignore stop -->
</template>

<script setup lang="ts">
import type {
  LinPulsarQBtnProps,
  LinPulsarQCardProps,
  LinPulsarQCardSectionProps,
  Page,
  QTableRequestEvent,
  QuasarPagination,
  UiEvent,
} from '@linagora/lin-pulsar-core';
import {
  getFieldTypes,
  getHttpClient,
  LinPulsarZoneRenderer,
  uiEventSubject,
  useNotify,
  useNunjucks,
  useLinPulsarZoneStore,
  usePagination,
  useScopedI18n,
  useUiDesign,
} from '@linagora/lin-pulsar-core';
import type { Subscription } from 'rxjs';
import { computed, onMounted, onUnmounted, ref, useSlots, watch } from 'vue';
import { DialogKey } from '../../types/dialog';
import type {
  GenericEditableTableCardOutputs,
  GenericEditableTableCardProps,
} from '../../types/genericEditableTableCard';
import type { GenericTableColumn } from '../../types/ModuleGenericTablePageOptions';
import GenericEntityTable from '../table/GenericEntityTable.vue';
import ButtonsCard from './ButtonsCard.vue';
import { useActionAcl } from '../../composables/useActionAcl';
import { convertFormData } from '../../services/fieldValueService';

/**
 * Name of the column hosting the per-row edit and delete buttons. It matches the action scope column
 * of the GenericEntityTable and is automatically appended when not declared in the columns prop.
 */
const ACTIONS_COLUMN_NAME = 'table_actions';

const props = withDefaults(defineProps<GenericEditableTableCardProps>(), {
  rowKey: 'id',
  readOnly: false,
  formFields: () => [],
  enableActions: true,
  enableRowActions: true,
});

const emit = defineEmits<GenericEditableTableCardOutputs>();

/**
 * Whether the entity owning the collection is resolved. A card hosted by a details page is rendered
 * before the page has loaded its entity, and receives an empty object in the meantime: rendering the
 * endpoints at that point would produce a malformed URL, so the load and the actions wait for it.
 * Cards configured without a parent entity are always considered resolved, so that their static
 * endpoints are loaded as usual.
 */
const isEntityResolved = computed(
  () => props.entity === undefined || Object.keys(props.entity).length > 0
);

/**
 * Form fields of the edition form dialog: `editFormFields`, or `formFields` when they are not configured.
 */
const editionFormFields = computed(
  () => props.editFormFields ?? props.formFields
);

const { can } = useActionAcl(
  () => props.acl,
  () => props.entity,
  isEntityResolved
);

/**
 * Whether the add button is displayed: the card is editable, has a create endpoint and its `create` ACL is allowed.
 */
const isCreateAllowed = computed(
  () => !props.readOnly && !!props.endpoints.create && can('create')
);

/**
 * Whether the edit button of the rows is displayed: the card is editable, has an update endpoint and its `update` ACL
 * is allowed.
 */
const isUpdateAllowed = computed(
  () => !props.readOnly && !!props.endpoints.update && can('update')
);

/**
 * Whether the delete button of the rows is displayed: the card is editable, has a delete endpoint and its `delete` ACL
 * is allowed.
 */
const isDeleteAllowed = computed(
  () => !props.readOnly && !!props.endpoints.delete && can('delete')
);

const localI18nScope = computed(
  () => `${props.i18nScope}.GenericEditableTableCard`
);
const localUiNamespace = computed(
  () => `${props.uiNamespace}.generic-editable-table-card`
);

const slots = useSlots();
const linPulsarZoneStore = useLinPulsarZoneStore();

/**
 * Whether a row can display an action: the edit or the delete button is allowed, a row actions slot is provided, or the
 * `row-actions` zone holds an entry allowed by its own ACL rule for the entity of the card. A component hiding itself
 * through its own `acl` prop still counts: its zone entry needs the rule to hide it.
 */
const hasRowActions = computed(
  () =>
    isUpdateAllowed.value ||
    isDeleteAllowed.value ||
    !!slots['prepend-row-actions'] ||
    !!slots['append-row-actions'] ||
    linPulsarZoneStore.hasAllowedZoneEntries(
      `${localUiNamespace.value}.row-actions`,
      props.entity
    )
);

const { t, te, translateOrDefault } = useScopedI18n(localI18nScope.value);
const { Notify } = useNotify();
const { render, renderString } = useNunjucks();
const { ui } = useUiDesign();
const { toPagination, toQuasarPagination } = usePagination();

const items = ref<Record<string, unknown>[]>([]);
const isLoading = ref<boolean>(false);

let eventSubscription: Subscription;

/**
 * Table pagination state, updated from each paginated response. Rows are sorted by the `defaultSort`
 * prop until the user sorts a column; without `defaultSort`, no sort is sent and the backend applies
 * its own default order.
 */
const pagination = ref<QuasarPagination>({
  page: 1,
  rowsPerPage: 10,
  rowsNumber: 0,
  sortBy: props.defaultSort?.sortBy ?? null,
  descending: props.defaultSort?.descending ?? false,
});

const nunjucksContext = computed(() => ({
  entity: props.entity ?? {},
}));

const columns = computed<GenericTableColumn[]>(() => {
  const translated: GenericTableColumn[] = props.columns.map((column) => ({
    ...column,
    label: t(column.label),
  }));

  // Without row action, an appended actions column would be an empty column: a user refused both buttons by the ACL,
  // or a read-only card, does not see it.
  if (
    props.enableRowActions &&
    hasRowActions.value &&
    !translated.some((column) => column.name === ACTIONS_COLUMN_NAME)
  ) {
    translated.push({
      name: ACTIONS_COLUMN_NAME,
      label: '',
      field: '',
      align: 'right',
    });
  }

  return translated;
});

const uiProps = computed(() => ({
  card: ui<LinPulsarQCardProps>(localUiNamespace.value, 'q-card'),
  headerSection: ui<LinPulsarQCardSectionProps>(
    `${localUiNamespace.value}.header-section`,
    'q-card-section'
  ),
  tableSection: ui<LinPulsarQCardSectionProps>(
    `${localUiNamespace.value}.table-section`,
    'q-card-section'
  ),
  addButton: ui<LinPulsarQBtnProps>(
    `${localUiNamespace.value}.buttons-card.add-button`,
    'q-btn'
  ),
  editButton: ui<LinPulsarQBtnProps>(
    `${localUiNamespace.value}.edit-button`,
    'q-btn'
  ),
  deleteButton: ui<LinPulsarQBtnProps>(
    `${localUiNamespace.value}.delete-button`,
    'q-btn'
  ),
}));

/**
 * Loads the current page of items from the find endpoint and updates the reactive items and
 * pagination states. The request carries the pagination converted by `usePagination`, and the
 * paginated response drives the table pagination through its `totalElements`.
 * On failure, clears the items and notifies the user.
 */
async function loadData(): Promise<void> {
  isLoading.value = true;
  try {
    const { data } = await getHttpClient().get<Page<Record<string, unknown>>>(
      renderString(props.endpoints.find, nunjucksContext.value),
      { params: toPagination(pagination.value) }
    );
    items.value = data.content;
    pagination.value = toQuasarPagination(data, pagination.value);
  } catch {
    items.value = [];
    Notify({ type: 'negative', message: t('loadError') });
  } finally {
    isLoading.value = false;
  }
}

/**
 * Applies the pagination requested by the table (page, rows per page, sort) and reloads the items.
 * @param event - Event emitted by the table with the requested pagination.
 * @returns A promise resolved once the items are reloaded.
 */
function onRequest(event: QTableRequestEvent): Promise<void> {
  pagination.value = event.pagination;
  return loadData();
}

/**
 * Opens the form dialog used to create a new item.
 */
function openCreateDialog(): void {
  uiEventSubject.next({
    key: DialogKey.Form,
    data: {
      type: 'open',
      title: t('CreateFormDialog.title'),
      content: translateOrDefault('', 'CreateFormDialog.content'),
      uiNamespace: localUiNamespace.value,
      i18nScope: `${localI18nScope.value}.CreateFormDialog`,
      instanceId: props.instanceId,
      formFields: props.formFields,
      onSubmit: createItem,
    },
  });
}

/**
 * Creates a new item by posting the submitted form data to the create endpoint, then notifies
 * the user, emits the `created` event with the sent data and reloads the items. The form data values
 * are converted to the `type` of their form field (see `convertFormData`).
 * @param formData - The submitted form data, sent as the request body.
 * @returns A promise that resolves when the creation handling is complete. The promise rejects
 * when the creation fails, so the form dialog stays open for correction.
 */
async function createItem(formData: Record<string, unknown>): Promise<void> {
  if (!props.endpoints.create) {
    return;
  }

  const body = convertFormData(formData, props.formFields);

  try {
    await getHttpClient().post(
      renderString(props.endpoints.create, nunjucksContext.value),
      body
    );
  } catch (error) {
    Notify({ type: 'negative', message: t('createError') });
    throw error;
  }

  Notify({ type: 'positive', message: t('createSuccess') });
  emit('created', body);
  await loadData();
}

/**
 * Opens the form dialog used to edit an existing item, pre-filled with its current values. The item
 * properties are available as named parameters in the dialog title and content translations.
 * @param item - The item to edit.
 */
function openEditDialog(item: Record<string, unknown>): void {
  uiEventSubject.next({
    key: DialogKey.Form,
    data: {
      type: 'open',
      title: t('EditFormDialog.title', item),
      content: translateOrDefault('', 'EditFormDialog.content', item),
      uiNamespace: localUiNamespace.value,
      i18nScope: `${localI18nScope.value}.EditFormDialog`,
      instanceId: props.instanceId,
      formFields: editionFormFields.value,
      initialFormData: item,
      onSubmit: (formData: Record<string, unknown>) =>
        updateItem(item, formData),
    },
  });
}

/**
 * Updates an item by sending the submitted form data to the update endpoint, then notifies the user,
 * emits the `updated` event with the updated item returned by the API and reloads the items.
 * Does nothing when the update endpoint is not configured.
 * When an `updateBody` template is configured, it is rendered with `entity`, `item` and `formData`
 * in the template context and sent as the request body instead of the form data, with the types of
 * the edition form fields and `extraUpdateBodyTypes`. Otherwise, the form data is sent with its values
 * converted to the `type` of their edition form field (see `convertFormData`).
 * @param item - The item being edited, available as `item` in the endpoint template context.
 * @param formData - The submitted form data, sent as the request body.
 * @returns A promise that resolves when the update handling is complete. The promise rejects when the
 * update fails, so the form dialog stays open for correction.
 */
async function updateItem(
  item: Record<string, unknown>,
  formData: Record<string, unknown>
): Promise<void> {
  if (!props.endpoints.update) {
    return;
  }

  const body = props.updateBody
    ? render(
        props.updateBody,
        { ...nunjucksContext.value, item, formData },
        {
          ...getFieldTypes(editionFormFields.value, 'formData'),
          ...props.extraUpdateBodyTypes,
        }
      )
    : convertFormData(formData, editionFormFields.value);

  let updated: Record<string, unknown>;

  try {
    const { data } = await getHttpClient().put(
      renderString(props.endpoints.update, {
        ...nunjucksContext.value,
        item,
      }),
      body
    );
    updated = data;
  } catch (error) {
    Notify({ type: 'negative', message: t('updateError') });
    throw error;
  }

  Notify({ type: 'positive', message: t('updateSuccess') });
  emit('updated', updated);
  await loadData();
}

/**
 * Opens a confirmation dialog before deleting an item. The item properties are available as
 * named parameters in the dialog title and content translations.
 * @param item - The item to delete.
 */
function openDeleteDialog(item: Record<string, unknown>): void {
  uiEventSubject.next({
    key: DialogKey.Confirmation,
    data: {
      type: 'open',
      title: t('DeleteConfirmationDialog.title', item),
      content: t('DeleteConfirmationDialog.content', item),
      uiNamespace: localUiNamespace.value,
      i18nScope: `${localI18nScope.value}.DeleteConfirmationDialog`,
      onConfirm: () => deleteItem(item),
    },
  });
}

/**
 * Deletes an item through the delete endpoint, then notifies the user, emits the `deleted`
 * event and reloads the items. On failure, notifies the user and keeps the items unchanged.
 * @param item - The item to delete, available as `item` in the endpoint template context.
 * @returns A promise that resolves when the deletion handling is complete.
 */
async function deleteItem(item: Record<string, unknown>): Promise<void> {
  if (!props.endpoints.delete) {
    return;
  }

  try {
    await getHttpClient().delete(
      renderString(props.endpoints.delete, {
        ...nunjucksContext.value,
        item,
      })
    );
  } catch {
    Notify({ type: 'negative', message: t('deleteError') });
    return;
  }

  Notify({ type: 'positive', message: t('deleteSuccess') });
  emit('deleted', item);
  await loadData();
}

watch(
  () =>
    isEntityResolved.value
      ? renderString(props.endpoints.find, nunjucksContext.value)
      : null,
  (endpoint) => {
    if (endpoint === null) {
      return;
    }

    loadData();
  },
  { immediate: true }
);

onMounted(() => {
  eventSubscription = uiEventSubject.subscribe((event: UiEvent) => {
    if (props.reloadOn?.includes(event.key)) {
      loadData();
    }
  });
});

onUnmounted(() => {
  eventSubscription?.unsubscribe();
});
</script>

<style scoped></style>
