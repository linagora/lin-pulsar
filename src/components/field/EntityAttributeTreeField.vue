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
    class="entity-attribute-tree-field"
    stack-label
    v-bind="uiProps"
    :disable="isDisabled"
    :label="translateOrDefault('', 'label')"
    :hint="translateOrDefault('', 'hint')"
    :rules="rules"
    :loading="isLoading"
    :error="displayedError ? true : undefined"
    :error-message="displayedError ?? undefined"
    no-error-icon
    @clear="clearSelection"
  >
    <template #control>
      <!-- The tree only renders once the nodes are loaded, so its first render holds them. -->
      <GenericTree
        v-if="!displayedError && !isLoading"
        class="full-width"
        :inert="isDisabled"
        :nodes="nodes"
        :node-types="settings.nodeTypes"
        :selected="selectedKey"
        :expanded="expandedKeys"
        selected-icon
        :search-enabled="settings.searchEnabled"
        :ui-namespace="localUiNamespace"
        :i18n-scope="localI18nScope"
        @update:selected="updateValue"
      />
      <q-btn
        v-else-if="error && !isLoading"
        v-bind="uiRetryProps"
        :label="t('validation.tree.retry')"
        :data-cy="`field_${definition.name}_retry`"
        @click="retry"
      />
    </template>
  </q-field>
  <!-- v8 ignore stop -->
</template>

<script setup lang="ts">
import {
  getNestedValue,
  type LinPulsarQBtnProps,
  type LinPulsarQFieldProps,
  setNestedValue,
  type TreeNode,
  useQuasarRules,
  useScopedI18n,
  useUiDesign,
} from '@linagora/lin-pulsar-core';
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { useApiEndpointContext } from '../../composables/useApiEndpointContext';
import { fetchAllPages } from '../../services/paginationService';
import { useTemplatedRoute } from '../../composables/useTemplatedRoute';
import { toTreeNodes } from '../../services/treeService';
import type {
  AttributeFieldProps,
  EntityAttributeFieldOutputs,
  FieldTreeSettings,
} from '../../types/field';
import GenericTree from '../tree/GenericTree.vue';
import { useFieldDisplayAcl } from '../../composables/useFieldDisplayAcl';

const props = withDefaults(
  defineProps<AttributeFieldProps<FieldTreeSettings>>(),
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
const localUiNamespace = `${props.uiNamespace}.${props.definition.name}`;

const { ui } = useUiDesign();
const { translateOrDefault, t } = useScopedI18n(localI18nScope);

const nodes = ref<TreeNode<Record<string, unknown>>[]>([]);
const isLoading = ref(false);
/** The failure of the last load, cleared by the next one. */
const error = ref<string | null>(null);
/**
 * The route the selection belongs to: the last route rendered with its dependencies, followed even while the field is
 * hidden by its ACL, so entity edits do not reload an unchanged route. `null` before the first route and after a failed
 * load.
 */
let requestedRoute: string | null = null;
/** The route whose nodes are loaded or loading, `null` before the first load and after a failed one. */
let loadedRoute: string | null = null;
let abortController: AbortController | undefined;
/** The parent key of every loaded node, walked to expand the path to the selected node. */
let parentByKey = new Map<string, string | null>();

/** The keys of the initially expanded nodes, handed to the tree. */
const expandedKeys = ref<string[]>([]);

const localValue = ref(
  getNestedValue(props.entity, props.definition.name) ?? null
);

const uiProps = ui<LinPulsarQFieldProps>(localUiNamespace, 'q-field');
const uiRetryProps = ui<LinPulsarQBtnProps>(
  `${localUiNamespace}.retry-button`,
  'q-btn'
);

/** The input settings with their default values applied. */
const settings = computed(() => ({
  route: props.definition.inputSettings?.route ?? '',
  nodeTypes: props.definition.inputSettings?.nodeTypes ?? [],
  idKey: props.definition.inputSettings?.idKey ?? 'id',
  parentIdKey: props.definition.inputSettings?.parentIdKey ?? 'parentId',
  typeKey: props.definition.inputSettings?.typeKey ?? 'type',
  searchEnabled: props.definition.inputSettings?.searchEnabled ?? false,
  nodesQuerySize: props.definition.inputSettings?.nodesQuerySize ?? 50,
  routeDependencies: props.definition.inputSettings?.routeDependencies ?? [],
  disable: props.definition.inputSettings?.disable ?? false,
  ignoreRules: props.definition.inputSettings?.ignoreRules ?? false,
}));

/** The selected node key handed to the tree, which expects a string key. */
const selectedKey = computed(() =>
  localValue.value == null ? '' : String(localValue.value)
);

const apiEndpointContext = useApiEndpointContext();

const rules = computed(() =>
  !props.ignoreRules && !settings.value.ignoreRules
    ? useQuasarRules(
        props.instanceId,
        props.definition,
        [],
        localI18nScope,
        apiEndpointContext
      )
    : []
);

const {
  renderedRoute,
  areRouteDependenciesSatisfied: areDependenciesSatisfied,
} = useTemplatedRoute(
  () => ({ entity: props.entity ?? {} }),
  () => settings.value.route,
  () => settings.value.routeDependencies
);

/** No `route` in the configuration: read from the setting, not from what it rendered to. */
const configurationError = computed(() =>
  settings.value.route ? null : t('validation.tree.missingRoute')
);

/** What the field displays in place of the tree: a broken configuration outranks a failed load. */
const displayedError = computed(() => configurationError.value ?? error.value);

/** Whether the field is non-interactive: either explicitly disabled, or missing a dependency. */
const isDisabled = computed(
  () => settings.value.disable || !areDependenciesSatisfied.value
);

watch(
  () => getNestedValue(props.entity, props.definition.name),
  (newValue) => {
    const value = newValue ?? null;
    if (value === localValue.value) {
      return;
    }

    // An external value, such as the entity an edition page finishes loading: select it and
    // expand its path. Selections made in the tree echo back unchanged and land in the guard.
    localValue.value = value;
    expandedKeys.value = initialExpansion();
  }
);

/**
 * Follows the rendered route once its dependencies are satisfied. The selection belongs to the route: it is dropped
 * when the route changes, even while the field is hidden by its ACL, so that the entity never holds a node of another
 * tree, unless the load of the previous route failed (see `loadNodes`). The nodes of the route are then loaded when the
 * field is displayed (`loadNodesIfDisplayed`).
 */
function followRoute() {
  const nextRoute = renderedRoute.value;
  if (!areDependenciesSatisfied.value || !nextRoute) {
    return;
  }

  if (requestedRoute !== nextRoute) {
    if (requestedRoute !== null) {
      clearSelection();
    }
    requestedRoute = nextRoute;
  }
  loadNodesIfDisplayed();
}

watch([areDependenciesSatisfied, renderedRoute], followRoute, {
  immediate: true,
});

// A field hidden by its ACL loads nothing: its nodes are loaded once it is displayed, the failed
// route included.
watch(isAllowedByAcl, followRoute);

/**
 * Loads the nodes of the route of the selection when the field is displayed, unless they are loaded or loading
 * already.
 */
function loadNodesIfDisplayed() {
  if (
    isAllowedByAcl.value &&
    requestedRoute !== null &&
    loadedRoute !== requestedRoute
  ) {
    loadNodes(requestedRoute);
  }
}

onBeforeUnmount(() => abortController?.abort());

/**
 * Loads the complete flat node list from the route and builds the tree. A load still in flight
 * is aborted when a new one starts, so only the latest one is applied.
 * @param route - The rendered route to load the nodes from.
 */
async function loadNodes(route: string): Promise<void> {
  abortController?.abort();
  const controller = new AbortController();
  abortController = controller;
  loadedRoute = route;
  isLoading.value = true;
  error.value = null;

  try {
    const built = toTreeNodes(
      await fetchAllPages(
        route,
        settings.value.nodesQuerySize,
        controller.signal
      ),
      {
        idKey: settings.value.idKey,
        parentIdKey: settings.value.parentIdKey,
        typeKey: settings.value.typeKey,
      }
    );
    nodes.value = built.roots;
    parentByKey = built.parentByKey;
    expandedKeys.value = initialExpansion();
  } catch {
    if (controller.signal.aborted) {
      return;
    }

    // The failed route is forgotten, so the next trigger of the route watcher retries it. The
    // selection is kept on the next route change, since no tree of the failed route was shown:
    // an edition page renders the route with its empty entity before loading it, and that route
    // usually fails; dropping the selection then would drop the value of the loaded entity.
    requestedRoute = null;
    loadedRoute = null;
    nodes.value = [];
    error.value = t('validation.tree.fetchError');
  } finally {
    if (abortController === controller) {
      isLoading.value = false;
    }
  }
}

/**
 * Retries the failed load of the current route, which a static route cannot retrigger itself. The selection belongs to
 * the retried route again, so that a later route change drops it.
 */
function retry() {
  requestedRoute = renderedRoute.value;
  loadNodes(renderedRoute.value);
}

/**
 * Computes the nodes initially expanded: the path to the selected node when the field holds a
 * value, as on an edition form, otherwise the root nodes alone, so the first level is visible.
 * @returns The keys of the nodes to expand.
 */
function initialExpansion(): string[] {
  const keys: string[] = [];
  let key: string | null = selectedKey.value || null;

  while (key !== null && parentByKey.has(key) && !keys.includes(key)) {
    keys.push(key);
    key = parentByKey.get(key) ?? null;
  }

  return keys.length > 0 ? keys : nodes.value.map((root) => root.key);
}

/**
 * Drops the selected value and the entity's: on clear when the design enables the q-field
 * `clearable` button, and when the route changes, since the value belongs to a tree that no
 * longer applies.
 */
function clearSelection() {
  if (localValue.value === null) {
    return;
  }

  localValue.value = null;
  emits(
    'update:entity',
    setNestedValue(props.entity, props.definition.name, null)
  );
}

/**
 * Stores the selected node key on the entity and emits the 'update:entity' event.
 * @param key - The key of the selected node.
 */
function updateValue(key: string) {
  if (!key || key === selectedKey.value) {
    return;
  }

  localValue.value = key;
  emits(
    'update:entity',
    setNestedValue(props.entity, props.definition.name, key)
  );
}
</script>

<style lang="scss">
// The required error belongs to the field, not to the embedded filter input, which only filters
// the loaded tree: keep its hint out of the error color cascade of the wrapping q-field.
.entity-attribute-tree-field.q-field--error .generic-tree-filter-input {
  .q-field__bottom {
    color: rgba(0, 0, 0, 0.54);
  }

  &.q-field--dark .q-field__bottom {
    color: rgba(255, 255, 255, 0.7);
  }
}
</style>
