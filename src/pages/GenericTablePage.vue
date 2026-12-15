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
  <q-page
    data-cy="generics-table-page"
    class="q-pa-md flex column items-center generics-table-page"
  >
    <LinPulsarZoneRenderer
      :zone="`${instanceId}.header.before`"
      :instance-id="instanceId"
      :ui-namespace="uiNamespace"
      :i18n-scope="i18nScope"
    />

    <div class="row items-center generics-table-page--header">
      <LinPulsarZoneRenderer
        :zone="`${instanceId}.header.prefix`"
        :instance-id="instanceId"
        :ui-namespace="uiNamespace"
        :i18n-scope="i18nScope"
      />
      <h1
        v-if="te('title')"
        class="generics-table-page--title"
        data-cy="generics-table-page-title"
      >
        {{ t('title') }}
      </h1>
      <LinPulsarZoneRenderer
        :zone="`${instanceId}.header.suffix`"
        :instance-id="instanceId"
        :ui-namespace="uiNamespace"
        :i18n-scope="i18nScope"
      />
    </div>

    <div class="row relative-position justify-center full-width q-mb-md">
      <LinPulsarSmartFilter
        v-if="options.filters?.length"
        :filters="filters"
        :options="{ filters: options.filters, filterSets: favorites }"
        :ui-namespace="uiNamespace"
        :i18n-scope="i18nScope"
        @update:filters="onFiltersChange"
        @apply:favorite="onFavoriteApply"
        @rename:favorite="openRenameFavoriteDialog"
        @delete:favorite="openDeleteFavoriteDialog"
        @override:favorite="openOverrideFavoriteDialog"
        @create:favorite="openCreateFavoriteDialog"
      />
      <ButtonsCard
        v-if="options.enableActions"
        class="absolute-right generics-table-page--actions"
        :ui-namespace="uiNamespace"
        :i18n-scope="i18nScope"
        :show-confirm-button="false"
        :show-cancel-button="false"
      >
        <template #append-buttons>
          <LinPulsarZoneRenderer
            :zone="`${instanceId}.header.actions`"
            :ui-namespace="`${uiNamespace}.buttons-card`"
            :i18n-scope="`${i18nScope}.ButtonsCard`"
            :instance-id="instanceId"
          />
          <q-btn
            v-if="isCreateAllowed"
            v-bind="uiProps.createButton"
            :label="t('ButtonsCard.create')"
            class="buttons-card--create-button"
            data-cy="button_create"
            :to="creationRoute"
          />
        </template>
      </ButtonsCard>
    </div>
    <LinPulsarZoneRenderer
      :zone="`${instanceId}.header.after`"
      :instance-id="instanceId"
      :ui-namespace="uiNamespace"
      :i18n-scope="i18nScope"
    />

    <LinPulsarZoneRenderer
      :zone="`${instanceId}.content.before`"
      :instance-id="instanceId"
      :ui-namespace="uiNamespace"
      :i18n-scope="i18nScope"
      :is-loading="isLoading"
    />

    <GenericEntityTable
      v-model:pagination="pagination"
      :ui-namespace="uiNamespace"
      :i18n-scope="i18nScope"
      :rows="items"
      :columns="columns"
      :loading="isLoading"
      :row-key="options.idKey"
      @request="onRequest"
    >
      <template #body="props">
        <q-tr
          :props="props"
          data-cy="item-row"
        >
          <q-td
            v-for="col in props.cols"
            :key="col.name"
            :props="props"
            :data-cy="`cell-${col.name}_${props.row[options.idKey]}`"
          >
            <template v-if="col.name === ACTIONS_COLUMN_NAME">
              <div class="flex justify-end q-gutter-x-sm">
                <LinPulsarZoneRenderer
                  :zone="rowActionsZone"
                  :entity="props.row"
                  :row="props.row"
                  :row-key="props.row[options.idKey]"
                  :instance-id="instanceId"
                  :ui-namespace="uiNamespace"
                  :i18n-scope="i18nScope"
                />
                <q-btn
                  v-if="seeAllowedItems.get(props.row[options.idKey])"
                  :label="t('seeButton')"
                  :data-cy="`see-button_${props.row[options.idKey]}`"
                  v-bind="uiProps.seeButton"
                  :to="detailPagePaths.get(props.row[options.idKey])"
                />
              </div>
            </template>
            <template v-else-if="hasColumnZone(col.name)">
              <LinPulsarZoneRenderer
                v-for="(item, index) in columnEntities(col, props.row)"
                :key="index"
                :zone="columnZone(col.name)"
                :entity="item"
                :instance-id="instanceId"
                :ui-namespace="uiNamespace"
                :i18n-scope="i18nScope"
              />
            </template>
            <template v-else>
              {{ col.value }}
            </template>
          </q-td>
        </q-tr>
      </template>
    </GenericEntityTable>
    <LinPulsarZoneRenderer
      :zone="`${instanceId}.content.after`"
      :instance-id="instanceId"
      :ui-namespace="uiNamespace"
      :i18n-scope="i18nScope"
      :is-loading="isLoading"
    />
  </q-page>
  <!-- v8 ignore stop -->
</template>

<script setup lang="ts">
import type {
  LinPulsarFilter,
  LinPulsarFilterSetUserPreference,
  LinPulsarQBtnProps,
  QTableRequestEvent,
  QuasarPagination,
  QueryFilter,
  UiEvent,
} from '@linagora/lin-pulsar-core';
import {
  getEntities,
  getModuleHostConfiguration,
  LIN_PULSAR_FILTER_OR_SEPARATOR,
  LinPulsarFilterSet,
  LinPulsarZoneRenderer,
  resolveAcl,
  uiEventSubject,
  useLinPulsarFilterUrl,
  useLinPulsarUserPreference,
  useLinPulsarZoneStore,
  useNotify,
  useNunjucks,
  usePagination,
  useScopedI18n,
  useUiDesign,
} from '@linagora/lin-pulsar-core';
import type { Subscription } from 'rxjs';
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import ButtonsCard from '../components/card/ButtonsCard.vue';
import LinPulsarSmartFilter from '../components/smart-filter/LinPulsarSmartFilter.vue';
import GenericEntityTable from '../components/table/GenericEntityTable.vue';
import { useApiEndpointContext } from '../composables/useApiEndpointContext';
import { useRoutePathContext } from '../composables/useRoutePathContext';
import { useColumnZones } from '../composables/useColumnZones';
import { useActionAcl } from '../composables/useActionAcl';
import type {
  GenericTableColumn,
  ModuleGenericTablePageOptions,
} from '../types/ModuleGenericTablePageOptions';

/**
 * Default value of the `dateFormat` query parameter, matching the values built by the date filter
 * panel with its default mask.
 */
const DATE_FORMAT = 'yyyy/MM/dd HH:mm:ss';

/**
 * Name of the column hosting the row actions and the see button of each row. It matches the action scope column of
 * the GenericEntityTable.
 */
const ACTIONS_COLUMN_NAME = 'table_actions';

/**
 * Pattern a favorite name must match: at least one non-whitespace character, so that a blank name
 * is rejected by the form instead of being saved as an empty label.
 */
const FAVORITE_NAME_PATTERN = '\\S';

const router = useRouter();
const route = useRoute();
const apiEndpointContext = useApiEndpointContext();
const routePathContext = useRoutePathContext();
const instanceId = computed<string>(() => route.meta.instanceId as string);
const linPulsarZoneStore = useLinPulsarZoneStore();
/**
 * Zone of the row actions, rendered in the actions column of each row with the row as entity.
 */
const rowActionsZone = computed(() => `${instanceId.value}.row-actions`);
const { renderString } = useNunjucks();
/**
 * Path of the parent route of the page, with the parameters of the current route, such as
 * `/structures/7/hierarchies` for the route `/structures/:structureId/hierarchies`. Each parameter
 * value is URI-encoded.
 */
const parentPath = computed(() =>
  (route.matched[0]?.path ?? '').replace(/:(\w+)/g, (_, name: string) =>
    encodeURIComponent(String(route.params[name] ?? ''))
  )
);
const i18nScope = computed<string>(() => `${instanceId.value}`);
const uiNamespace = computed(() => `${instanceId.value}`);
const options = computed(
  () =>
    getModuleHostConfiguration<ModuleGenericTablePageOptions>(instanceId.value)!
      .options
);

const { can } = useActionAcl(() => options.value.acl, undefined);

/**
 * Whether the create button is displayed: a creation page path is set and the `create` ACL is allowed, evaluated
 * without entity.
 */
const isCreateAllowed = computed(
  () => !!options.value.creationPagePath && can('create')
);

/**
 * Whether the see button of a row is displayed: it is not disabled by `enableSeeButton` and the `see` ACL is allowed
 * for the row.
 * @param row - The row of the table.
 * @returns Whether the see button of the row is displayed.
 */
function isSeeAllowed(row: Record<string, unknown>): boolean {
  return options.value.enableSeeButton !== false && can('see', row);
}

/**
 * Whether every row has its see button, whatever the row: it is not disabled by `enableSeeButton`, and no ACL rule
 * applies to `see`, so that the `see` ACL evaluated without row gives the answer of every row. An invalid ACL refuses
 * it, as it refuses the see button of each row.
 */
const hasSeeButtonOnEveryRow = computed(
  () =>
    options.value.enableSeeButton !== false &&
    !resolveAcl(options.value.acl, 'see')?.length &&
    can('see')
);
/**
 * Route of the creation page, bound to the create button. `creationPagePath` is rendered as a
 * Nunjucks template with the parameters of the current route (`params`) and the current query
 * string (`query`) as context, so a nested resource can build it from its parent identifier
 * (e.g. `"/structures/{{ params.structureId }}/hierarchies/new"`); a plain path is used as is.
 * Undefined when no `creationPagePath` is configured, the button not being rendered in that case.
 */
const creationRoute = computed(() =>
  options.value.creationPagePath
    ? renderString(options.value.creationPagePath, {
        ...routePathContext.value,
      })
    : undefined
);

const { t, te } = useScopedI18n(i18nScope.value);
const { userPreferenceStore, deleteUserPreference, saveUserPreference } =
  useLinPulsarUserPreference();
const items = ref<Record<string, unknown>[]>([]);
const isLoading = ref<boolean>(false);
let eventSubscription: Subscription;
const { Notify } = useNotify();
const { setFiltersInUrl, getFiltersFromUrl } = useLinPulsarFilterUrl(
  router,
  route
);
const filters = ref<LinPulsarFilter[]>(
  getFiltersFromUrl(options.value.filters ?? [])
);
const favoritesBaseConfigurationKey = computed(
  () => `ui.${instanceId.value}.favorites.`
);
const favorites = computed<LinPulsarFilterSet[]>(() =>
  Object.keys(userPreferenceStore.userPreferences)
    .filter((key) => key.indexOf(favoritesBaseConfigurationKey.value) === 0)
    .map((key) => parseFavorite(userPreferenceStore.userPreferences[key]))
    .filter((data) => data !== null)
    .map((data) =>
      LinPulsarFilterSet.fromString(
        data.id,
        data.label,
        data.value,
        options.value.filters ?? []
      )
    )
);

const { toPagination, toQuasarPagination } = usePagination();
/**
 * Table pagination state, updated from each paginated response. Rows are sorted by the configured
 * `defaultSort` until the user sorts a column; without `defaultSort`, no sort is sent and the backend
 * applies its own default order.
 */
const pagination = ref<QuasarPagination>({
  page: 1,
  rowsNumber: 0,
  sortBy: options.value.defaultSort?.sortBy ?? null,
  rowsPerPage: 10,
  descending: options.value.defaultSort?.descending ?? false,
});
/**
 * Columns of the table, with their translated label. The actions column is left out when no row has an action to
 * display, so that the table has no empty column.
 */
const columns = computed<GenericTableColumn[]>(() =>
  options.value.columns
    .filter(
      (column) => column.name !== ACTIONS_COLUMN_NAME || hasRowActions.value
    )
    .map((column) => ({
      ...column,
      label: t(column.label),
    }))
);

const { columnZone, hasColumnZone, columnEntities } = useColumnZones(
  () => uiNamespace.value
);
const { ui } = useUiDesign();
const uiProps = computed(() => ({
  seeButton: ui<LinPulsarQBtnProps>(`${uiNamespace.value}.see-button`, 'q-btn'),
  createButton: ui<LinPulsarQBtnProps>(
    `${uiNamespace.value}.buttons-card.create-button`,
    'q-btn'
  ),
}));

/**
 * Detail page path of each loaded item, relative to the parent route and keyed by the item
 * identifier read from `options.idKey`. Bound to the see button link of each row so that the router
 * handles a click while the browser keeps its link controls, such as opening the route in a new tab.
 */
const detailPagePaths = computed(
  () =>
    new Map(
      items.value.map((item) => [
        item[options.value.idKey],
        `${parentPath.value}/${item[options.value.idKey] as string}`,
      ])
    )
);

/**
 * Whether the see button of each loaded item is displayed, keyed by the item identifier read from `options.idKey`.
 * The `see` ACL of the rows is evaluated once per change of the items or of the ACL state, not at each rendering of
 * the rows: an unknown ACL function is reported once per row.
 */
const seeAllowedItems = computed(
  () =>
    new Map(
      items.value.map((item) => [item[options.value.idKey], isSeeAllowed(item)])
    )
);

/**
 * Whether a row has an action to display. When every row has its see button, it does even before the first load and
 * without row, so that the header of the table does not change when the rows are loaded or filtered. Otherwise, one
 * loaded row has its see button, or an entry of the `row-actions` zone allowed by its own ACL rule for the row. A
 * component hiding itself through its own `acl` prop still counts: its zone entry needs the rule to hide it.
 */
const hasRowActions = computed(
  () =>
    hasSeeButtonOnEveryRow.value ||
    items.value.some(
      (item) =>
        seeAllowedItems.value.get(item[options.value.idKey]) ||
        linPulsarZoneStore.hasAllowedZoneEntries(rowActionsZone.value, item)
    )
);

/**
 * Updates pagination state when the table page or rows-per-page change
 * and reloads the items data accordingly.
 * @param props - Event object containing the new pagination info.
 * @returns A promise that resolves when the data has been loaded and the loading state has been updated.
 */
async function onRequest(props: QTableRequestEvent) {
  pagination.value = props.pagination;
  return loadData();
}

/**
 * Handles filter changes emitted by the smart filter. Resets pagination to
 * the first page, reflects the new filters in the URL, and reloads data.
 * @param newFilters - The updated list of active filters.
 * @returns A promise that resolves when the data has been loaded.
 */
function onFiltersChange(newFilters: LinPulsarFilter[]): Promise<void> {
  filters.value = newFilters;
  pagination.value.page = 1;
  setFiltersInUrl(newFilters, options.value.keepQueryParams ?? []);
  return loadData();
}

/**
 * Converts the active filters into a query filter object, ready to be sent
 * to the entities API.
 *
 * The values of several filters on the same field, such as those restored from a URL or from a
 * favorite, are all sent. Those of the `list` and `tree` filters are joined with
 * `LIN_PULSAR_FILTER_OR_SEPARATOR`, so that a row matches any of them. Those of the `text`, `number`
 * and `date` filters are sent as the same parameter repeated, so that a row matches all of them.
 *
 * The `dateFormat` parameter, telling the backend how to parse the values of the date filters, is
 * added only when at least one active filter is of type `date`.
 * @returns A query filter built from the active filters.
 */
function toQueryFilter(): QueryFilter {
  const queryFilter: QueryFilter = {};
  filters.value.forEach((filter) => {
    const value = filter.toString();
    const previous = queryFilter[filter.name];
    if (value === '' && previous !== undefined) {
      return;
    }
    if (previous === undefined || previous === '') {
      queryFilter[filter.name] = value;
    } else if (filter.type === 'list' || filter.type === 'tree') {
      queryFilter[filter.name] =
        `${previous}${LIN_PULSAR_FILTER_OR_SEPARATOR}${value}`;
    } else {
      queryFilter[filter.name] = Array.isArray(previous)
        ? [...previous, value]
        : [String(previous), value];
    }
  });
  if (filters.value.some((filter) => filter.type === 'date')) {
    queryFilter.dateFormat = DATE_FORMAT;
  }
  return queryFilter;
}

/**
 * Applies a saved favorite filter set by forwarding its filters to the global filter change handler.
 * @param favorite - The selected filter set to apply.
 */
function onFavoriteApply(favorite: LinPulsarFilterSet) {
  onFiltersChange(favorite.filters);
}

/**
 * Opens a confirmation dialog to delete a saved favorite filter set.
 *
 * If the user confirms the action, the corresponding favorite is removed from
 * the user preferences store using its identifier.
 * @param favorite - The favorite filter set to delete.
 */
function openDeleteFavoriteDialog(favorite: LinPulsarFilterSet): void {
  uiEventSubject.next({
    key: 'confirmation',
    data: {
      type: 'open',
      title: t('DeleteFavoriteDialog.title'),
      content: t('DeleteFavoriteDialog.content', {
        label: favorite.label,
      }),
      uiNamespace: `${uiNamespace.value}.delete-favorite-dialog`,
      i18nScope: `${i18nScope.value}.DeleteFavoriteDialog`,
      onConfirm: () => {
        deleteUserPreference(favoriteKey(favorite.id));
        Notify({
          type: 'positive',
          message: t('RemoveFavoriteNotifyMessage', { name: favorite.label }),
        });
      },
    },
  });
}

/**
 * Opens a form dialog to rename a favorite filter set.
 * @param favorite - The favorite filter set to rename.
 */
function openRenameFavoriteDialog(favorite: LinPulsarFilterSet): void {
  uiEventSubject.next({
    key: 'form',
    data: {
      type: 'open',
      title: t('RenameFavoriteDialog.title'),
      content: t('RenameFavoriteDialog.content'),
      uiNamespace: `${uiNamespace.value}.rename-favorite-dialog`,
      i18nScope: `${i18nScope.value}.RenameFavoriteDialog`,
      formFields: [
        {
          name: 'favoriteName',
          type: 'String',
          input: 'Text',
          required: true,
          inputSettings: { pattern: FAVORITE_NAME_PATTERN },
        },
      ],
      // eslint-disable-next-line jsdoc/require-jsdoc
      onSubmit: (formData: { favoriteName: string }) => {
        const trimmedFavoriteName = formData.favoriteName.trim();
        if (
          favorites.value.some(
            (fav) => fav.id !== favorite.id && fav.label === trimmedFavoriteName
          )
        ) {
          Notify({
            type: 'negative',
            message: t('RenameFavoriteDialog.duplicateName', {
              name: trimmedFavoriteName,
            }),
          });
          // Rejecting keeps the form dialog open so that the user can pick another name.
          throw new Error('Duplicate favorite name');
        }

        const storedFavorite = parseFavorite(
          userPreferenceStore.userPreferences[favoriteKey(favorite.id)]
        );
        if (!storedFavorite) {
          // Unreachable from the UI: the favorites list is built from the same parsed preferences.
          return;
        }

        saveUserPreference(
          favoriteKey(favorite.id),
          JSON.stringify({ ...storedFavorite, label: trimmedFavoriteName })
        );
        Notify({
          type: 'positive',
          message: t('RenameFavoriteNotifyMessage', {
            name: trimmedFavoriteName,
          }),
        });
      },
    },
  });
}

/**
 * Opens a confirmation dialog to override an existing favorite filter set with the current filters.
 * @param favorite - The favorite filter set to override.
 */
function openOverrideFavoriteDialog(favorite: LinPulsarFilterSet): void {
  uiEventSubject.next({
    key: 'confirmation',
    data: {
      type: 'open',
      title: t('OverrideFavoriteDialog.title'),
      content: t('OverrideFavoriteDialog.content', {
        label: favorite.label,
      }),
      uiNamespace: `${uiNamespace.value}.override-favorite-dialog`,
      i18nScope: `${i18nScope.value}.OverrideFavoriteDialog`,
      onConfirm: () => {
        saveUserPreference(
          favoriteKey(favorite.id),
          JSON.stringify({
            id: favorite.id,
            label: favorite.label,
            value: new LinPulsarFilterSet(
              favorite.id,
              favorite.label,
              filters.value
            ).toString(),
          })
        );
        Notify({
          type: 'positive',
          message: t('OverrideFavoriteNotifyMessage', {
            name: favorite.label,
          }),
        });
      },
    },
  });
}

/**
 * Builds the user preference key of a favorite filter set.
 * @param id - The identifier of the favorite.
 * @returns The user preference key storing the favorite.
 */
function favoriteKey(id: string): string {
  return `${favoritesBaseConfigurationKey.value}${id}`;
}

/**
 * Generates a unique favorite ID by looping on crypto.randomUUID until an ID is found.
 * @returns A unique UUID string that is not already used in favorites.
 */
function generateUniqueFavoriteId(): string {
  let newId = crypto.randomUUID();
  while (favorites.value.some((fav) => fav.id === newId)) {
    newId = crypto.randomUUID();
  }
  return newId;
}

/**
 * Opens a form dialog to create a favorite filter set with the current filters.
 */
function openCreateFavoriteDialog(): void {
  uiEventSubject.next({
    key: 'form',
    data: {
      type: 'open',
      title: t('CreateFavoriteDialog.title'),
      content: t('CreateFavoriteDialog.content'),
      uiNamespace: `${uiNamespace.value}.create-favorite-dialog`,
      i18nScope: `${i18nScope.value}.CreateFavoriteDialog`,
      formFields: [
        {
          name: 'favoriteName',
          type: 'String',
          input: 'Text',
          required: true,
          inputSettings: { pattern: FAVORITE_NAME_PATTERN },
        },
      ],
      // eslint-disable-next-line jsdoc/require-jsdoc
      onSubmit: (formData: { favoriteName: string }) => {
        const trimmedFavoriteName = formData.favoriteName.trim();
        if (favorites.value.some((fav) => fav.label === trimmedFavoriteName)) {
          Notify({
            type: 'negative',
            message: t('CreateFavoriteDialog.duplicateName', {
              name: trimmedFavoriteName,
            }),
          });
          // Rejecting keeps the form dialog open so that the user can pick another name.
          throw new Error('Duplicate favorite name');
        }

        const favoriteId = generateUniqueFavoriteId();
        saveUserPreference(
          favoriteKey(favoriteId),
          JSON.stringify({
            id: favoriteId,
            label: trimmedFavoriteName,
            value: new LinPulsarFilterSet(
              favoriteId,
              trimmedFavoriteName,
              filters.value
            ).toString(),
          })
        );
        Notify({
          type: 'positive',
          message: t('CreateFavoriteNotifyMessage', {
            name: trimmedFavoriteName,
          }),
        });
      },
    },
  });
}

/**
 * Parses a serialized favorite filter set from a JSON string and validates its structure.
 *
 * The function expects a JSON string representing a `LinPulsarFilterSetUserPreference`-like object.
 * It performs both deserialization and structural validation, ensuring that the value is valid JSON,
 * that the result is a non-null object, that it contains `id`, `label`, and `value` properties,
 * and that all of these properties are non-empty strings after trimming whitespace.
 *
 * If the input is valid, the parsed object is returned. Otherwise, the function returns `null`.
 * @param value - JSON string representing a saved favorite filter set.
 * @returns A validated `LinPulsarFilterSetUserPreference` object, or `null` if invalid or unparsable.
 */
function parseFavorite(value: string): LinPulsarFilterSetUserPreference | null {
  let obj;
  try {
    obj = JSON.parse(value);
  } catch {
    return null;
  }

  if (
    typeof obj === 'object' &&
    obj !== null &&
    'id' in obj &&
    'label' in obj &&
    'value' in obj &&
    typeof obj.id === 'string' &&
    typeof obj.label === 'string' &&
    typeof obj.value === 'string' &&
    obj.id.trim().length > 0 &&
    obj.label.trim().length > 0 &&
    obj.value.trim().length > 0
  ) {
    return obj;
  }

  return null;
}

/**
 * Loads a paginated list of entities and updates the reactive items state.
 * @returns A promise that resolves when the data has been loaded and the loading state has been updated.
 */
function loadData(): Promise<void> {
  isLoading.value = true;

  return getEntities<Record<string, unknown>>(
    instanceId.value,
    toQueryFilter(),
    toPagination(pagination.value),
    apiEndpointContext.value
  )
    .then((data) => {
      items.value = data.content;
      pagination.value = toQuasarPagination(data, pagination.value);
    })
    .catch(() => {
      items.value = [];
      Notify({
        type: 'negative',
        message: t('error'),
      });
    })
    .finally(() => {
      isLoading.value = false;
    });
}

onMounted(async () => {
  eventSubscription = uiEventSubject.subscribe((event: UiEvent) => {
    if (options.value?.reloadTableOn?.includes(event.key)) {
      loadData();
    }
  });
  await loadData();
});

onUnmounted(() => {
  eventSubscription.unsubscribe();
});
</script>

<style lang="scss" scoped>
.lin-pulsar-smart-filter {
  width: 50%;
  min-width: 50%;
}
.generics-table-page--actions > :first-child {
  padding-right: 0;
}
</style>
