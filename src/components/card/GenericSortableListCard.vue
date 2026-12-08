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
    class="q-mb-md q-px-md generic-sortable-list-card"
    data-cy="generic-sortable-list-card"
    @pointerdown.capture="onUserInput"
    @keydown.capture="onUserInput"
  >
    <q-card-section
      v-bind="uiProps.headerSection"
      class="row items-center justify-between"
    >
      <h4
        v-if="te('title')"
        class="q-my-none text-subtitle1 generic-sortable-list-card--title"
        data-cy="generic-sortable-list-card_title"
      >
        {{ t('title') }}
      </h4>
      <q-space />
      <ButtonsCard
        :ui-namespace="localUiNamespace"
        :i18n-scope="localI18nScope"
        :show-confirm-button="false"
        :show-cancel-button="false"
      >
        <template #prepend-buttons>
          <LinPulsarZoneRenderer
            :zone="`${localUiNamespace}.actions.prepend`"
            :entity="entity || {}"
            :instance-id="instanceId"
            :ui-namespace="`${localUiNamespace}.buttons-card`"
            :i18n-scope="`${localI18nScope}.ButtonsCard`"
          />
        </template>
        <template #append-buttons>
          <q-btn
            v-if="isCreateAllowed"
            v-bind="uiProps.addButton"
            :label="t('ButtonsCard.add')"
            :disable="isLoading"
            class="buttons-card--add-button"
            data-cy="generic-sortable-list-card_add-button"
            @click="openCreateDialog"
          />
          <q-btn
            v-if="isSaveAllowed"
            v-bind="uiProps.saveButton"
            :label="t('ButtonsCard.save')"
            :disable="isLoading || !hasUnsavedChanges"
            class="buttons-card--save-button"
            data-cy="generic-sortable-list-card_save-button"
            @click="saveChanges"
          />
        </template>
      </ButtonsCard>
    </q-card-section>
    <q-card-section
      v-if="hasUnsavedChanges"
      v-bind="uiProps.unsavedChangesSection"
      class="generic-sortable-list-card--unsaved-changes-hint"
      data-cy="generic-sortable-list-card_unsaved-changes-hint"
    >
      <span>{{ t('unsavedChangesHint') }}</span>
    </q-card-section>
    <q-card-section v-bind="uiProps.listSection">
      <q-list
        v-bind="uiProps.list"
        class="full-width col-auto generic-sortable-list-card--list"
        data-cy="generic-sortable-list-card_list"
      >
        <q-item
          v-bind="uiProps.headerItem"
          class="generic-sortable-list-card--header"
          data-cy="generic-sortable-list-card_header"
        >
          <q-item-section
            v-if="uiProps.icon?.name"
            avatar
            v-bind="uiProps.iconSection"
          />
          <q-item-section v-if="hasBeforeFieldsSection">
            <slot name="before-field-labels" />
            <LinPulsarZoneRenderer
              :zone="beforeFieldLabelsZoneName"
              :entity="entity || {}"
              :instance-id="instanceId"
              :ui-namespace="uiNamespace"
              :i18n-scope="i18nScope"
            />
          </q-item-section>
          <q-item-section
            v-for="field in resolvedFields"
            :key="field.name"
            v-bind="uiProps.fieldLabelSection"
            :data-cy="`generic-sortable-list-card_header-field_${field.name}`"
          >
            <slot
              :name="`header-${field.name}`"
              :field="field"
            >
              <TruncatedItemLabel
                v-bind="uiProps.fieldLabel"
                :label="field.label"
              />
            </slot>
          </q-item-section>
          <q-item-section v-if="hasAfterFieldsSection">
            <slot name="after-field-labels" />
            <LinPulsarZoneRenderer
              :zone="afterFieldLabelsZoneName"
              :entity="entity || {}"
              :instance-id="instanceId"
              :ui-namespace="uiNamespace"
              :i18n-scope="i18nScope"
            />
          </q-item-section>
          <q-item-section
            v-bind="uiProps.itemActionsSection"
            class="items-end"
            :style="{ width: itemActionsWidth }"
          />
        </q-item>
        <q-scroll-area
          class="generic-sortable-list-card--scroll-area"
          v-bind="uiProps.scrollArea"
        >
          <draggable
            v-model="items"
            v-bind="uiProps.draggable"
            :disabled="!isReorderAllowed"
            :item-key="itemKey"
          >
            <template #item="{ element: item, index }">
              <q-item
                v-bind="uiProps.item"
                :data-cy="`generic-sortable-list-card_item-${index}`"
              >
                <q-item-section
                  v-if="uiProps.icon?.name"
                  avatar
                  v-bind="uiProps.iconSection"
                  :class="[
                    'drag-handle',
                    { 'cursor-pointer': isReorderAllowed },
                  ]"
                >
                  <q-icon v-bind="uiProps.icon" />
                </q-item-section>
                <q-item-section v-if="hasBeforeFieldsSection">
                  <slot
                    name="before-field-values"
                    :item="item"
                    :index="index"
                  />
                  <LinPulsarZoneRenderer
                    :key="itemZonesRevision(item)"
                    :zone="beforeFieldValuesZoneName"
                    :entity="item || {}"
                    :instance-id="instanceId"
                    :ui-namespace="uiNamespace"
                    :i18n-scope="i18nScope"
                  />
                </q-item-section>
                <q-item-section
                  v-for="field in resolvedFields"
                  :key="field.name"
                  v-bind="uiProps.fieldValueSection"
                  :data-cy="`generic-sortable-list-card_item-field_${field.name}_${index}`"
                >
                  <slot
                    :name="`field-${field.name}`"
                    :item="item"
                    :field="field"
                    :value="formattedItems[index][field.name]"
                    :index="index"
                  >
                    <TruncatedItemLabel
                      v-bind="uiProps.fieldValue"
                      :label="String(formattedItems[index][field.name])"
                    />
                  </slot>
                </q-item-section>
                <q-item-section v-if="hasAfterFieldsSection">
                  <slot
                    name="after-field-values"
                    :item="item"
                    :index="index"
                  />
                  <LinPulsarZoneRenderer
                    :key="itemZonesRevision(item)"
                    :zone="afterFieldValuesZoneName"
                    :entity="item || {}"
                    :instance-id="instanceId"
                    :ui-namespace="uiNamespace"
                    :i18n-scope="i18nScope"
                  />
                </q-item-section>
                <q-item-section
                  ref="itemActionsSection"
                  v-bind="uiProps.itemActionsSection"
                  class="items-end"
                >
                  <div>
                    <slot
                      name="prepend-item-actions"
                      :item="item"
                      :index="index"
                    />
                    <LinPulsarZoneRenderer
                      :key="itemZonesRevision(item)"
                      :zone="`${localUiNamespace}.item.actions`"
                      :entity="item || {}"
                      :instance-id="instanceId"
                      :ui-namespace="uiNamespace"
                      :i18n-scope="i18nScope"
                    />
                    <q-btn
                      v-if="isUpdateAllowed"
                      v-bind="uiProps.editButton"
                      :label="translateOrDefault('', 'editButton')"
                      :disable="isLoading"
                      class="generic-sortable-list-card--edit-button"
                      :data-cy="`generic-sortable-list-card_button_edit_${index}`"
                      @click="openEditDialog(item)"
                    />
                    <q-btn
                      v-if="isDeleteAllowed"
                      v-bind="uiProps.deleteButton"
                      :label="translateOrDefault('', 'deleteButton')"
                      :disable="isLoading"
                      class="generic-sortable-list-card--delete-button"
                      :data-cy="`generic-sortable-list-card_button_delete_${index}`"
                      @click="deleteItemLocally(item, index)"
                    />
                    <slot
                      name="append-item-actions"
                      :item="item"
                      :index="index"
                    />
                  </div>
                </q-item-section>
              </q-item>
            </template>
          </draggable>

          <q-item
            v-if="items.length === 0"
            v-bind="uiProps.item"
          >
            <q-item-section
              v-if="uiProps.noDataIcon?.name"
              v-bind="uiProps.noDataIconSection"
              avatar
            >
              <q-icon v-bind="uiProps.noDataIcon" />
            </q-item-section>
            <q-item-section v-bind="uiProps.noDataLabelSection">
              {{ t('noData') }}
            </q-item-section>
          </q-item>
        </q-scroll-area>
      </q-list>
    </q-card-section>
  </q-card>
  <!-- v8 ignore stop -->
</template>

<script setup lang="ts">
import type {
  LinPulsarAttributeConfiguration,
  LinPulsarDraggableProps,
  LinPulsarQBtnProps,
  LinPulsarQCardProps,
  LinPulsarQCardSectionProps,
  LinPulsarQIconProps,
  LinPulsarQItemLabelProps,
  LinPulsarQItemProps,
  LinPulsarQItemSectionProps,
  LinPulsarQListProps,
  LinPulsarQScrollAreaProps,
  UiEvent,
} from '@linagora/lin-pulsar-core';
import {
  deepEqual,
  getHttpClient,
  getNestedValue,
  LinPulsarZoneRenderer,
  setNestedValue,
  uiEventSubject,
  useLinPulsarZoneStore,
  useNotify,
  useNunjucks,
  useScopedI18n,
  useUiDesign,
  useValueFormatter,
} from '@linagora/lin-pulsar-core';
import type { ResizeObserverEntry } from '@vueuse/core';
import { useResizeObserver } from '@vueuse/core';
import type { HTMLElement } from 'happy-dom';
import type { Subscription } from 'rxjs';
import type { ComponentPublicInstance } from 'vue';
import {
  computed,
  onMounted,
  onUnmounted,
  reactive,
  ref,
  toRaw,
  useSlots,
  useTemplateRef,
  watch,
} from 'vue';
import draggable from 'vuedraggable';
import { DialogKey } from '../../types/dialog';
import { fetchAllPages } from '../../services/paginationService';
import type {
  ChangedItem,
  GenericListField,
  GenericSortableListCardOutputs,
  GenericSortableListCardProps,
  GenericSortableListCardUIProps,
} from '../../types/genericSortableListCard';
import TruncatedItemLabel from '../label/TruncatedItemLabel.vue';
import ButtonsCard from './ButtonsCard.vue';
import { useAclRule } from '../../composables/useAclRule';
import { useActionAcl } from '../../composables/useActionAcl';

const props = withDefaults(defineProps<GenericSortableListCardProps>(), {
  itemKey: 'id',
  itemsQuerySize: 50,
  itemMapperFn: (item: Record<string, unknown>) => item,
});
const emits = defineEmits<GenericSortableListCardOutputs>();

/**
 * Whether the entity owning the list is resolved. A card hosted by a details page is rendered before the page has
 * loaded its entity, and receives an empty object in the meantime: the load and the actions wait for it. Cards
 * configured without a parent entity are always considered resolved.
 */
const isEntityResolved = computed(
  () => props.entity === undefined || Object.keys(props.entity).length > 0
);

const { can } = useActionAcl(
  () => props.acl,
  () => props.entity,
  isEntityResolved
);
const { isRuleAllowed } = useAclRule();

/** Whether the add button is displayed, according to the `create` ACL. */
const isCreateAllowed = computed(() => can('create'));

/** Whether the items can be edited and reordered, according to the `update` ACL. */
const isUpdateAllowed = computed(() => can('update'));

/** Whether the items can be deleted, according to the `delete` ACL. */
const isDeleteAllowed = computed(() => can('delete'));

/** Whether the save button is displayed: only the updates and the deletions of the items are saved by it. */
const isSaveAllowed = computed(
  () => isUpdateAllowed.value || isDeleteAllowed.value
);

const localI18nScope = computed(() => {
  const prefix = props.i18nScope || props.instanceId;
  return prefix
    ? `${prefix}.GenericSortableListCard`
    : 'GenericSortableListCard';
});

const localUiNamespace = computed(() => {
  const prefix = props.uiNamespace || props.instanceId;
  return prefix
    ? `${prefix}.generic-sortable-list-card`
    : 'generic-sortable-list-card';
});

const items = ref<Record<string, unknown>[]>([]);
const isLoading = ref<boolean>(false);
const pendingDeletions = ref<Record<string, unknown>[]>([]);
let eventSubscription: Subscription;

const nunjucksContext = computed(() => ({
  entity: props.entity ?? {},
}));

const { t, te, translateOrDefault } = useScopedI18n(localI18nScope.value);
const { Notify } = useNotify();
const { renderString } = useNunjucks();
const { ui } = useUiDesign();
const { formatValue } = useValueFormatter();

const resolvedFields = computed<GenericListField[]>(() =>
  props.fields.map((field) => ({ ...field, label: t(field.label) }))
);

const formattedItems = computed(() =>
  items.value.map((item) =>
    Object.fromEntries(
      resolvedFields.value.map((field) => [
        field.name,
        formatValue(
          getNestedValue(item, field.name),
          field.formatter,
          field.formatOptions
        ) ?? '',
      ])
    )
  )
);

let initialItems: Record<string, unknown>[] = [];

const uiProps = computed<GenericSortableListCardUIProps>(() => ({
  card: ui<LinPulsarQCardProps>(localUiNamespace.value, 'q-card'),
  headerSection: ui<LinPulsarQCardSectionProps>(
    `${localUiNamespace.value}.header-section`,
    'q-card-section'
  ),
  unsavedChangesSection: ui<LinPulsarQCardSectionProps>(
    `${localUiNamespace.value}.unsaved-changes-section`,
    'q-card-section'
  ),
  listSection: ui<LinPulsarQCardSectionProps>(
    `${localUiNamespace.value}.list-section`,
    'q-card-section'
  ),
  scrollArea: ui<LinPulsarQScrollAreaProps>(
    localUiNamespace.value,
    'q-scroll-area'
  ),
  list: ui<LinPulsarQListProps>(localUiNamespace.value, 'q-list'),
  item: ui<LinPulsarQItemProps>(localUiNamespace.value, 'q-item'),
  draggable: ui<LinPulsarDraggableProps>(localUiNamespace.value, 'draggable'),
  iconSection: ui<LinPulsarQItemSectionProps>(
    `${localUiNamespace.value}.icon-section`,
    'q-item-section'
  ),
  icon: ui<LinPulsarQIconProps>(
    `${localUiNamespace.value}.icon-section`,
    'q-icon'
  ),
  headerItem: ui<LinPulsarQItemProps>(
    `${localUiNamespace.value}.header-item`,
    'q-item'
  ),
  fieldLabelSection: ui<LinPulsarQItemSectionProps>(
    `${localUiNamespace.value}.field-label-section`,
    'q-item-section'
  ),
  fieldLabel: ui<LinPulsarQItemLabelProps>(
    `${localUiNamespace.value}.field-label`,
    'q-item-label'
  ),
  fieldValueSection: ui<LinPulsarQItemSectionProps>(
    `${localUiNamespace.value}.field-value-section`,
    'q-item-section'
  ),
  fieldValue: ui<LinPulsarQItemLabelProps>(
    `${localUiNamespace.value}.field-value`,
    'q-item-label'
  ),
  noDataIconSection: ui<LinPulsarQItemSectionProps>(
    `${localUiNamespace.value}.no-data-icon-section`,
    'q-item-section'
  ),
  noDataIcon: ui<LinPulsarQIconProps>(
    `${localUiNamespace.value}.no-data-icon-section`,
    'q-icon'
  ),
  noDataLabelSection: ui<LinPulsarQItemSectionProps>(
    `${localUiNamespace.value}.no-data-label-section`,
    'q-item-section'
  ),
  itemActionsSection: ui<LinPulsarQItemSectionProps>(
    `${localUiNamespace.value}.item-actions-section`,
    'q-item-section'
  ),
  editButton: ui<LinPulsarQBtnProps>(
    `${localUiNamespace.value}.item-actions-section.edit-button`,
    'q-btn'
  ),
  deleteButton: ui<LinPulsarQBtnProps>(
    `${localUiNamespace.value}.item-actions-section.delete-button`,
    'q-btn'
  ),
  addButton: ui<LinPulsarQBtnProps>(
    `${localUiNamespace.value}.add-button`,
    'q-btn'
  ),
  saveButton: ui<LinPulsarQBtnProps>(
    `${localUiNamespace.value}.save-button`,
    'q-btn'
  ),
}));

/**
 * Whether the items can be reordered: their `update` ACL is allowed and the design does not disable the dragging.
 */
const isReorderAllowed = computed(
  () => isUpdateAllowed.value && !uiProps.value.draggable.disabled
);

/**
 * Items whose value and/or effective position (current index, as a 1-based `orderKey`) diverges
 * from the last loaded state — dragging is just another way that can happen, so it needs no
 * separate tracking. Both sides are compared at their effective position, not their raw stored
 * `orderKey`, so non-contiguous stored values (e.g. 5/10/15) don't flag every item as changed
 * right after load. Items missing from `initialItems`, such as one dragged in from another list
 * sharing the same `group`, are excluded: there is no baseline to diff them against.
 * Empty when the `update` ACL is refused: deleting an item shifts the position of the following
 * ones, which must not be saved against that ACL.
 */
const pendingUpdates = computed<ChangedItem[]>(() => {
  if (!isUpdateAllowed.value) {
    return [];
  }

  return items.value
    .map((item, index) => ({ item, index }))
    .filter(({ item, index }) => {
      const initialIndex = initialItems.findIndex(
        (initial) => initial[props.itemKey] === item[props.itemKey]
      );

      if (initialIndex === -1) {
        return false;
      }

      return !deepEqual(
        { ...item, [props.orderKey]: index + 1 },
        { ...initialItems[initialIndex], [props.orderKey]: initialIndex + 1 }
      );
    });
});

const hasUnsavedChanges = computed<boolean>(
  () => pendingUpdates.value.length > 0 || pendingDeletions.value.length > 0
);

watch(
  () =>
    isEntityResolved.value
      ? renderString(props.endpoints.find, nunjucksContext.value)
      : null,
  async (endpoint) => {
    if (endpoint === null) {
      return;
    }
    await loadData();
  },
  { immediate: true }
);

/**
 * Fetches all items from the find endpoint, sorts them by order key, and updates the local state.
 * The loaded items become the new baseline, so any pending local change is discarded.
 * On failure, resets the item list and notifies the user.
 */
async function loadData() {
  isLoading.value = true;
  try {
    const data: Record<string, unknown>[] = await fetchAllPages(
      renderString(props.endpoints.find, nunjucksContext.value),
      props.itemsQuerySize
    );

    items.value = data
      .map((item) => props.itemMapperFn(item))
      .sort(
        (a, b) => (a[props.orderKey] as number) - (b[props.orderKey] as number)
      );
    initialItems = items.value.map((item) => structuredClone(toRaw(item)));
  } catch {
    items.value = [];
    initialItems = [];
    Notify({ type: 'negative', message: t('loadError') });
  } finally {
    pendingDeletions.value = [];
    isLoading.value = false;
  }
}

/**
 * Order of a created item: after every stored item. The stored orders can have gaps, such as stored values like
 * 5/10/15, or a deletion saved while the `update` ACL is refused, which keeps the order of the following items: the
 * count of the items would then give an order already taken. The stored items are the loaded ones, without the pending
 * changes: the creation reloads the list, which discards them.
 * @returns The order of the created item, 1 when no stored item has a numeric order.
 */
function nextStoredOrder(): number {
  const lastOrder = initialItems.reduce((max, item) => {
    const order = Number(item[props.orderKey]);
    return Number.isFinite(order) ? Math.max(max, order) : max;
  }, 0);

  return lastOrder + 1;
}

/**
 * Initial data of the creation form: the order of the created item and the default value of the given fields. The form
 * dialog hides a field whose ACL rule (`acl` of its configuration) is refused with the data of the form: the default
 * value of such a field is left out, so that the form never sends a value that the user has not seen. A rule can read
 * the default value of another field, which can be left out in turn: the rules are evaluated again without it, until
 * every field that keeps its default value is allowed with the data of the form.
 * @param order - The order of the created item, kept whatever the ACL: it is computed by the card, not entered.
 * @param prefilledFields - The fields, other than the order field, whose default value is still in the data.
 * @returns The initial data of the creation form.
 */
function creationFormData(
  order: number,
  prefilledFields: LinPulsarAttributeConfiguration[]
): Record<string, unknown> {
  const formData = prefilledFields.reduce<Record<string, unknown>>(
    (data, field) =>
      setNestedValue(data, field.name, field.inputSettings?.defaultValue),
    { [props.orderKey]: order }
  );
  const allowedFields = prefilledFields.filter((field) =>
    isRuleAllowed(field.acl, formData)
  );

  return allowedFields.length === prefilledFields.length
    ? formData
    : creationFormData(order, allowedFields);
}

/**
 * Opens the form dialog used to create a new item, its order following every stored item (`nextStoredOrder`), and its
 * fields displayed to the user holding their default value (`creationFormData`).
 */
function openCreateDialog(): void {
  const initialFormData = creationFormData(
    nextStoredOrder(),
    props.formFields.filter(
      (field) =>
        field.name !== props.orderKey &&
        field.inputSettings?.defaultValue !== undefined
    )
  );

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
      initialFormData,
      onSubmit: createItem,
    },
  });
}

/**
 * Creates a new item by posting the submitted form data to the create endpoint, then notifies
 * the user, emits the `created` event, reloads the items, and publishes `emitOnCreate` if
 * configured.
 * @param formData - The submitted form data, sent as the request body.
 * @returns A promise that resolves when the creation handling is complete. The promise rejects
 * when the creation fails, so the form dialog stays open for correction.
 */
async function createItem(formData: Record<string, unknown>): Promise<void> {
  try {
    const { data } = await getHttpClient().post(
      renderString(props.endpoints.create, nunjucksContext.value),
      formData
    );
    const createdItem = props.itemMapperFn(data);

    Notify({ type: 'positive', message: t('createSuccess') });
    emits('created', createdItem);
    await loadData();

    if (props.emitOnCreate) {
      uiEventSubject.next({ key: props.emitOnCreate, data: createdItem });
    }
  } catch (error) {
    Notify({ type: 'negative', message: t('createError') });
    throw error;
  }
}

/**
 * Marks an item for deletion and removes it from the local list immediately, without any
 * confirmation step. Nothing is sent to the server until the pending changes are saved.
 * @param item - The item to delete.
 * @param index - The position of the item in the current list, used to remove it locally.
 */
function deleteItemLocally(item: Record<string, unknown>, index: number): void {
  pendingDeletions.value.push(item);
  items.value.splice(index, 1);
}

/**
 * Opens the form dialog used to edit an item, pre-filling the form with the item's current values.
 * @param item - The item to edit, whose properties are used as the initial form data.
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
      formFields: props.formFields,
      initialFormData: item,
      onSubmit: (formData: Record<string, unknown>) =>
        updateItemLocally({ ...item, ...formData }),
    },
  });
}

/**
 * Revision of the components rendered in the zones of each item, keyed by the item key, incremented when an update of
 * the item is refused (`renderItemZonesAgain`): the zones of that item only are then rendered again from it. A component of these zones keeps
 * the value it published, such as a toggle field, which watches its item only: without this, it would display a value
 * that the list does not hold.
 */
const itemZonesRevisions = reactive(new Map<unknown, number>());

/**
 * Revision of the components rendered in the zones of an item, used as their key.
 * @param item - The item of the zones.
 * @returns The number of refused updates of the item, 0 when none was refused.
 */
function itemZonesRevision(item: Record<string, unknown>): number {
  return itemZonesRevisions.get(item[props.itemKey]) ?? 0;
}

/**
 * Keys of the items whose zones were rendered again after a refused update, until the next user input on the card. A
 * refused update of such an item comes from the mount of its zones, not from the user: an `EntityAttributeListField`
 * writing its `defaultValue` into an attribute without value, or an `EntityAttributeTextListField` initializing its
 * attribute. Rendering the zones again would mount the field again, and it would write again, forever. The end of the
 * mount is not used instead: the zones load their components asynchronously, and a field may write once its options
 * are loaded.
 */
const itemsRenderedAgain = new Set<unknown>();

/**
 * Ends the rendering again of the zones of every item: the next refused update follows a user input, such as a toggle
 * switched again, and renders the zones of its item again. Called on every pointer or key press on the card, before
 * the pressed component handles it.
 */
function onUserInput(): void {
  itemsRenderedAgain.clear();
}

/**
 * Renders again the zones of the item of a refused update, so that the component that published it displays the value
 * of the item again. Nothing is rendered again for an item of another list, nor for an item whose zones were rendered
 * again since the last user input on the card (`itemsRenderedAgain`).
 * @param key - The key of the item of the refused update.
 */
function renderItemZonesAgain(key: unknown): void {
  if (
    itemsRenderedAgain.has(key) ||
    !items.value.some((item) => item[props.itemKey] === key)
  ) {
    return;
  }

  itemZonesRevisions.set(key, (itemZonesRevisions.get(key) ?? 0) + 1);
  itemsRenderedAgain.add(key);
}

/**
 * Replaces the item matching `updatedItem` on `itemKey` in the local list, without persisting
 * anything — used by the edit dialog (pre-merged with the original item) and by
 * `listenToItemUpdate` events such as a toggle field. Ignored when the `update` ACL is refused:
 * `pendingUpdates` is then empty, so the change would be displayed but never saved. The zones of
 * the item are then rendered again (`renderItemZonesAgain`), so that the component that published
 * the change displays the value of its item again.
 * @param updatedItem - The updated item, matched against the local list on the item key.
 */
function updateItemLocally(updatedItem: Record<string, unknown>): void {
  if (!isUpdateAllowed.value) {
    renderItemZonesAgain(updatedItem[props.itemKey]);
    return;
  }

  items.value = items.value.map((item) =>
    updatedItem[props.itemKey] === item[props.itemKey] ? updatedItem : item
  );
}

/**
 * Persists every pending change: a `DELETE` per item queued for deletion and a `PUT` per item in
 * `pendingUpdates`, in parallel. On any success, emits `deleted` (if any) and `updated`, reloads
 * the items, and publishes `emitOnSave` if configured. Notifies success, partial failure, or
 * failure.
 */
async function saveChanges() {
  if (!hasUnsavedChanges.value) {
    return;
  }

  const deletions = [...pendingDeletions.value];

  const [deleteResults, updateResults] = await Promise.all([
    submitPendingDeletions(),
    submitPendingUpdates(),
  ]);
  const results = [...deleteResults, ...updateResults];

  if (!results.includes('fulfilled')) {
    Notify({ type: 'negative', message: t('saveChangesError') });
    return;
  }

  if (results.includes('rejected')) {
    Notify({ type: 'negative', message: t('saveChangesPartially') });
  } else {
    Notify({ type: 'positive', message: t('saveChangesSuccess') });
  }

  const deletedItems = deletions.filter(
    (_, index) => deleteResults[index] === 'fulfilled'
  );
  if (deletedItems.length > 0) {
    emits('deleted', deletedItems);
  }

  await loadData();

  emits('updated', items.value);

  if (props.emitOnSave) {
    uiEventSubject.next({ key: props.emitOnSave, data: items.value });
  }
}

/**
 * Sends a `DELETE` request for every item marked for deletion, in parallel.
 * @returns The settlement status of each request, in the same order as `pendingDeletions`.
 */
async function submitPendingDeletions(): Promise<('fulfilled' | 'rejected')[]> {
  const results = await Promise.allSettled(
    pendingDeletions.value.map((item) =>
      getHttpClient().delete(
        renderString(props.endpoints.delete, {
          ...nunjucksContext.value,
          item,
        })
      )
    )
  );

  return results.map((r) => r.status);
}

/**
 * Sends a `PUT` request for every item in `pendingUpdates`, in parallel, assigning each one its
 * current 1-based position as the `orderKey`.
 * @returns The settlement status of each request, in the same order as `pendingUpdates`.
 */
async function submitPendingUpdates(): Promise<('fulfilled' | 'rejected')[]> {
  const results = await Promise.allSettled(
    pendingUpdates.value.map(({ item, index }) =>
      getHttpClient().put(
        renderString(props.endpoints.update, {
          ...nunjucksContext.value,
          item,
        }),
        {
          ...item,
          [props.orderKey]: index + 1,
        }
      )
    )
  );

  return results.map((r) => r.status);
}

onMounted(() => {
  if (!props.listenToItemUpdate) {
    return;
  }

  eventSubscription = uiEventSubject.subscribe((event: UiEvent) => {
    if (
      event.key === props.listenToItemUpdate &&
      typeof event.data === 'object' &&
      event.data != null
    ) {
      updateItemLocally(event.data as Record<string, unknown>);
    }
  });
});

onUnmounted(() => {
  eventSubscription?.unsubscribe();
});

/********************************
 * Slots and LinPulsarZoneRenderer.
 *******************************/

const beforeFieldLabelsZoneName = computed(
  () => `${localUiNamespace.value}.field-labels.before`
);

const afterFieldLabelsZoneName = computed(
  () => `${localUiNamespace.value}.field-labels.after`
);

const beforeFieldValuesZoneName = computed(
  () => `${localUiNamespace.value}.field-values.before`
);

const afterFieldValuesZoneName = computed(
  () => `${localUiNamespace.value}.field-values.after`
);

const slots = useSlots();
const { hasZoneEntries } = useLinPulsarZoneStore();

const hasBeforeFieldsSection = computed<boolean>(
  () =>
    Boolean(slots['before-field-labels'] || slots['before-field-values']) ||
    hasZoneEntries(beforeFieldLabelsZoneName.value) ||
    hasZoneEntries(beforeFieldValuesZoneName.value)
);

const hasAfterFieldsSection = computed<boolean>(
  () =>
    Boolean(slots['after-field-labels'] || slots['after-field-values']) ||
    hasZoneEntries(afterFieldLabelsZoneName.value) ||
    hasZoneEntries(afterFieldValuesZoneName.value)
);

/******************************
 * Item actions section width.
 *****************************/

const defaultWidth = '100px';
const itemActionsWidth = ref(defaultWidth);

const itemActionsSection =
  useTemplateRef<ComponentPublicInstance>('itemActionsSection');

useResizeObserver(itemActionsSection, (entries: ResizeObserverEntry[]) => {
  const entry = entries[0];

  if (entry?.target == null) {
    itemActionsWidth.value = defaultWidth;
    return;
  }

  const { offsetWidth } = entry.target as unknown as HTMLElement;

  itemActionsWidth.value =
    offsetWidth != null ? `${offsetWidth}px` : defaultWidth;
});
</script>
