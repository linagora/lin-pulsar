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
    :model-value="entityValue"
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
        :tickeable="isMultiple"
        :ticked="selectedKeys"
        :expanded="expandedKeys"
        selected-icon
        :search-enabled="settings.searchEnabled"
        :ui-namespace="localUiNamespace"
        :i18n-scope="localI18nScope"
        @update:selected="updateValue"
        @update:ticked="updateTicked"
      >
        <template #before-tree>
          <q-chip
            v-for="chip in selectedChips"
            :key="chip.key"
            v-bind="uiChipProps"
            :label="chip.label"
            :removable="!isDisabled"
            :data-cy="`field_${definition.name}_chip_${chip.key}`"
            @remove="removeChip(chip.key)"
          />
        </template>
      </GenericTree>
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
  type LinPulsarQChipProps,
  type LinPulsarQFieldProps,
  setNestedValue,
  type TreeNode,
  useQuasarRules,
  useScopedI18n,
  useUiDesign,
} from '@linagora/lin-pulsar-core';
import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue';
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
 * hidden by its ACL, so entity edits do not reload an unchanged route. It outlives the loads, a failed one included:
 * `null` until the first route.
 */
let requestedRoute: string | null = null;
/** The route whose nodes are loaded or loading, `null` before the first load and after a failed one. */
let loadedRoute: string | null = null;
let abortController: AbortController | undefined;
/** The parent key of every loaded node, walked to expand the path to the selected node. */
let parentByKey = new Map<string, string | null>();
/** Every loaded node by its key, read to label the chips of the selected nodes. */
const nodesByKey = shallowRef(
  new Map<string, TreeNode<Record<string, unknown>>>()
);

/** The keys of the initially expanded nodes, handed to the tree. */
const expandedKeys = ref<string[]>([]);

/** Whether the value is an array of node keys rather than a single one. */
const isMultiple = computed(
  () => props.definition.inputSettings?.multiple ?? false
);

/**
 * Tells whether a value or an item selects no node: `null`, `undefined` or an empty string.
 * @param value - The value or item to test.
 * @returns True when it selects no node.
 */
function isEmpty(value: unknown): boolean {
  return value == null || value === '';
}

/**
 * Reads an entity value as the selected identifiers, each once and no empty item: the items of an
 * array in multiple mode, a single value from before the setting included, and the value itself in
 * single mode.
 * @param value - The entity value.
 * @returns The selected identifiers.
 */
function normalize(value: unknown): unknown[] {
  const items = isMultiple.value && Array.isArray(value) ? value : [value];
  const keys = new Set<string>();

  // `1` and `'1'` are one node: the first item is kept.
  return items.filter((item) => {
    const key = String(item);
    if (isEmpty(item) || keys.has(key)) {
      return false;
    }
    keys.add(key);
    return true;
  });
}

/** The selected identifiers, in single mode too. */
const localValue = ref<unknown[]>(
  normalize(getNestedValue(props.entity, props.definition.name))
);

/** The selection in the form the entity holds it: the array in multiple mode, its item or `null` otherwise. */
const entityValue = computed(() =>
  isMultiple.value ? localValue.value : (localValue.value[0] ?? null)
);

// A definition switching the setting reads the entity value again in the new form, writing nothing.
watch(isMultiple, () => {
  localValue.value = normalize(
    getNestedValue(props.entity, props.definition.name)
  );
});

const uiProps = ui<LinPulsarQFieldProps>(localUiNamespace, 'q-field');
const uiRetryProps = ui<LinPulsarQBtnProps>(
  `${localUiNamespace}.retry-button`,
  'q-btn'
);
const uiChipProps = ui<LinPulsarQChipProps>(
  `${localUiNamespace}.selected-chip`,
  'q-chip'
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

/** The keys of the selected nodes, as the tree expects them: strings. */
const selectedKeys = computed(() => localValue.value.map(String));

/**
 * The chips of the selected nodes, labelled as the tree labels them: an identifier missing from the
 * tree is labelled with itself, so its chip can still remove it.
 */
const selectedChips = computed(() =>
  selectedKeys.value.map((key) => {
    const node = nodesByKey.value.get(key);

    return {
      key,
      label: node
        ? t(`GenericTree.types.${node.type}.label`, { ...node.value })
        : key,
    };
  })
);

/** The selected node key handed to the tree, which ignores it in multiple mode, where nodes are ticked. */
const selectedKey = computed(() => selectedKeys.value[0] ?? '');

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
    const value = normalize(newValue);
    if (isSameValue(value, localValue.value)) {
      return;
    }

    // An external value, such as the entity an edition page finishes loading: select it and
    // expand its path. Selections made in the tree echo back unchanged and land in the guard.
    localValue.value = value;
    expandedKeys.value = initialExpansion();
  }
);

/**
 * Compares two selections by their items, as the entity echoes a ticked array back as a copy.
 * @param value - The selection read from the entity.
 * @param current - The selection held by the field.
 * @returns Whether both select the same nodes.
 */
function isSameValue(value: unknown[], current: unknown[]): boolean {
  return (
    value.length === current.length &&
    value.every((item, index) => item === current[index])
  );
}

/**
 * Follows the rendered route once its dependencies are satisfied. The selection belongs to the route: it is dropped
 * when the route changes, even while the field is hidden by its ACL, so that the entity never holds a node of another
 * tree. A route reading the entity must therefore declare its `routeDependencies`: rendered with the entity not loaded
 * yet, it would change once the entity is loaded and drop its value. The nodes of the route are then loaded when the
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
    nodesByKey.value = built.nodesByKey;
    parentByKey = built.parentByKey;
    expandedKeys.value = initialExpansion();
  } catch {
    if (controller.signal.aborted) {
      return;
    }

    // The nodes of the failed route are forgotten, so the next trigger of the route watcher, or
    // the next display of the field, loads them again. The selection still belongs to the route.
    loadedRoute = null;
    nodes.value = [];
    error.value = t('validation.tree.fetchError');
  } finally {
    if (abortController === controller) {
      isLoading.value = false;
    }
  }
}

/** Retries the failed load of the current route, which a static route cannot retrigger itself. */
function retry() {
  loadNodesIfDisplayed();
}

/**
 * Computes the nodes initially expanded: the paths to the selected nodes when the field holds a
 * value, as on an edition form, otherwise the root nodes alone, so the first level is visible.
 * @returns The keys of the nodes to expand.
 */
function initialExpansion(): string[] {
  const keys = new Set<string>();

  for (const selected of selectedKeys.value) {
    let key: string | null = selected;

    // A key already walked ends the walk: the rest of its path is expanded, or it is a cycle.
    while (key !== null && parentByKey.has(key) && !keys.has(key)) {
      keys.add(key);
      key = parentByKey.get(key) ?? null;
    }
  }

  return keys.size > 0 ? [...keys] : nodes.value.map((root) => root.key);
}

/**
 * Drops the selected value and the entity's: on clear when the design enables the q-field
 * `clearable` button, and when the route changes, since the value belongs to a tree that no
 * longer applies. An entity value selecting no node, such as `''`, is left as it is: it holds no
 * node of another tree.
 */
function clearSelection() {
  if (selectedKeys.value.length === 0) {
    return;
  }

  storeValue([]);
}

/**
 * Stores a selection on the field and on the entity, in the form the entity holds it, and emits
 * the 'update:entity' event.
 * @param selection - The selected identifiers.
 */
function storeValue(selection: unknown[]) {
  localValue.value = selection;
  emits(
    'update:entity',
    setNestedValue(props.entity, props.definition.name, entityValue.value)
  );
}

/**
 * Stores the selected node key on the entity and emits the 'update:entity' event.
 * @param key - The key of the selected node.
 */
function updateValue(key: string) {
  // With multiple, only ticking changes the value: a selection the tree reports is ignored.
  if (isMultiple.value || !key || key === selectedKey.value) {
    return;
  }

  storeValue([key]);
}

/**
 * Removes the node of a chip from the selection: in single mode, the selection is cleared.
 * @param key - The key of the node to remove.
 */
function removeChip(key: string) {
  storeValue(localValue.value.filter((value) => String(value) !== key));
}

/**
 * Stores the ticked node keys on the entity in multiple mode, keeping the order of the value and
 * appending the newly ticked nodes. The tree hands back the selected identifiers it does not
 * render, so only their chip removes them.
 * @param keys - The keys of the ticked nodes.
 */
function updateTicked(keys: string[]) {
  const ticked = new Set(keys);
  const kept = localValue.value.filter((value) => ticked.has(String(value)));
  const keptKeys = new Set(kept.map(String));

  storeValue([...kept, ...keys.filter((key) => !keptKeys.has(key))]);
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
