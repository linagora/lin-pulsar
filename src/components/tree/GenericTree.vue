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
  <div
    v-if="isAllowedByAcl"
    class="generic-tree-container"
    :class="containerClass"
  >
    <q-input
      v-if="props.searchEnabled"
      v-model="filter"
      type="text"
      :data-cy="`organizational-unit-filter-input`"
      class="generic-tree-filter-input"
      :label="t('filterLabel')"
      :hint="t('filterHint')"
      v-bind="uiProps.filterInput"
    />

    <slot name="before-tree" />

    <q-tree
      :selected="treeSelected"
      class="tree"
      :nodes="quasarNodes"
      node-key="key"
      :filter="filter"
      :filter-method="activeFilterMethod"
      :expanded="expandedNodes"
      v-bind="uiProps.tree"
      no-selection-unset
      :no-nodes-label="t('noNodesLabel')"
      :no-results-label="t('noResultsLabel')"
      data-cy="generic-tree"
      @update:selected="onSelectedUpdate"
      @update:expanded="onExpandedUpdate"
      @lazy-load="onLazyLoad"
    >
      <template #default-header="prop">
        <div
          :class="`row items-center full-width tree-header-type-${prop.node.type} tree-header-key-${prop.node.key}`"
          @click="toggleNodeSelection(prop.node.key, $event)"
        >
          <q-checkbox
            v-if="isTickable(prop.node.type)"
            :model-value="tickedNodes.includes(prop.node.key)"
            v-bind="uiProps.checkbox"
            class="tree-header-checkbox"
            :data-cy="`generic-tree-checkbox-${prop.node.key}`"
            @update:model-value="toggleNodeSelection(prop.node.key)"
          />
          <q-icon
            v-if="uiProps.types[prop.node.type]?.icon?.name"
            v-bind="uiProps.types[prop.node.type].icon"
            class="q-mr-sm tree-header-icon"
          />
          <div
            class="text-weight-bold col-grow tree-header-title"
            :data-cy="`generic-tree-node-${prop.node.key}`"
          >
            {{ t(`types.${prop.node.type}.label`, { ...prop.node.value }) }}
            <q-icon
              v-if="props.selectedIcon && prop.node.key === treeSelected"
              v-bind="uiProps.selectedIcon"
              class="q-ml-xs tree-header-selected-icon"
              :data-cy="`tree-selected-icon-${prop.node.key}`"
            />
          </div>
          <q-btn
            v-if="resolvedActionsByNode[prop.node.key]"
            v-bind="uiProps.buttonActions"
            class="tree-header-actions-btn"
            :data-cy="`tree-actions-btn-${prop.node.key}`"
            @click.stop
          >
            <q-menu>
              <q-list>
                <q-item
                  v-for="action in resolvedActionsByNode[prop.node.key]"
                  :key="action"
                  v-close-popup
                  clickable
                  :data-cy="`tree-actions-btn-${prop.node.key}-${action}`"
                  @click="emit(`click:${action}`, prop.node)"
                >
                  <q-item-section avatar>
                    <q-icon
                      v-if="
                        uiProps.types[prop.node.type]?.actions?.[action]?.icon
                          ?.name
                      "
                      v-bind="
                        uiProps.types[prop.node.type].actions[action].icon
                      "
                      class="q-mr-sm tree-header-action-icon"
                    />
                  </q-item-section>
                  <q-item-section>
                    {{ t(`types.${prop.node.type}.actions.${action}`) }}
                  </q-item-section>
                </q-item>
              </q-list>
            </q-menu>
          </q-btn>
          <!-- The actions open their own dialogs or menus, so their clicks must not select the
            node, which would navigate away from the tree. -->
          <div
            class="tree-header-node-actions"
            @click.stop
          >
            <slot
              name="node-actions"
              :node="prop.node"
            />
          </div>
        </div>
      </template>
    </q-tree>
  </div>
  <!-- v8 ignore stop -->
</template>

<script setup lang="ts">
import type {
  LinPulsarQBtnProps,
  LinPulsarQCheckboxProps,
  LinPulsarQIconProps,
  LinPulsarQInputProps,
  LinPulsarQTreeProps,
  TreeNode,
} from '@linagora/lin-pulsar-core';
import { useScopedI18n, useTree, useUiDesign } from '@linagora/lin-pulsar-core';
import type { QTreeNode, QTreeProps } from 'quasar';
import type { Ref } from 'vue';
import { computed, ref, toRaw, watch, watchEffect } from 'vue';
import type {
  TreeOutputs,
  TreeProps,
  UiPropsAction,
  UiPropsTypes,
} from '../../types/genericTree';
import { useDisplayAcl } from '../../composables/useDisplayAcl';

const props = defineProps<TreeProps<unknown>>();

/** Whether the component is displayed, according to its ACL rule evaluated with its entity. */
const isAllowedByAcl = useDisplayAcl(
  () => props.acl,
  () => props.entity
);

/**
 * Classes of the tree container: `generic-tree-container--selectable` gives the selected node the hover feedback in the
 * trees where the selection is a value (`selectedIcon`), such as the tree form field.
 */
const containerClass = computed(() => ({
  'generic-tree-container--selectable': props.selectedIcon,
}));

const filter = ref<string>('');
const tickedNodes = ref<string[]>([]);

const emit = defineEmits<TreeOutputs<unknown>>();

const { ui } = useUiDesign();
const { t } = useScopedI18n(`${props.i18nScope}.GenericTree`);
const { toQTreeNodes } = useTree();

/**
 * Toggles the selection state of a node. A node of a non-selectable type is never ticked: its click
 * reaches the tree, which expands it.
 * @param nodeKey The key of the node to toggle.
 * @param event The click on the node header, stopped so that q-tree does not handle it too; none
 * from the checkbox, which stops its own events, nor when q-tree reports the node as selected.
 */
function toggleNodeSelection(nodeKey: string, event?: Event): void {
  if (!isTickable(treeNodeRecord.value[nodeKey]?.type)) {
    return;
  }
  event?.stopPropagation();
  const index = tickedNodes.value.indexOf(nodeKey);
  if (index > -1) {
    tickedNodes.value.splice(index, 1);
  } else {
    tickedNodes.value.push(nodeKey);
  }
  emit('update:ticked', [...tickedNodes.value]);
}

/**
 * Tells whether the nodes of a type carry a checkbox: in a tickeable tree, unless the type is
 * declared non-selectable.
 * @param type - The type of the node.
 * @returns Whether the node can be ticked.
 */
function isTickable(type: string | undefined): boolean {
  return !!props.tickeable && !nonSelectableTypes.value.has(type ?? '');
}

/**
 * Applies the selection q-tree reports on Enter or on a click outside the header slot. A tickeable
 * tree ticks or unticks the node instead: it still binds the selection, so that q-tree renders its
 * selectable nodes as links (cursor, hover and focus).
 * @param key - The key of the node q-tree selects.
 */
function onSelectedUpdate(key: string): void {
  if (props.tickeable) {
    toggleNodeSelection(key);
    return;
  }

  selectedNode.value = key;
}

/**
 * Filters a node on its translated label, as the q-tree default method relies on a label property
 * the nodes do not carry: labels are rendered through the i18n system from the node type and value.
 * Used when no filter method is provided.
 * @param node - The filtered node.
 * @param filter - The filter input value.
 * @returns Whether the translated node label contains the filter, ignoring case.
 */
function defaultFilterMethod(node: TreeNode<unknown>, filter: string): boolean {
  return t(`types.${node.type}.label`, {
    ...(node.value as Record<string, unknown>),
  })
    .toLowerCase()
    .includes(filter.toLowerCase());
}

/**
 * The filter method q-tree applies: the server matches, by key, once the parent gives them, so the
 * labels never hide one of them; otherwise the configured or default method.
 */
const activeFilterMethod = computed(() => {
  const keys = props.filterKeys && new Set(props.filterKeys);

  return keys
    ? (node: TreeNode<unknown>) => keys.has(node.key)
    : (props.filterMethod ?? defaultFilterMethod);
});

/** The node types declared non-selectable in the node-type definitions. */
const nonSelectableTypes = computed(
  () =>
    new Set(
      props.nodeTypes
        .filter((nodeType) => nodeType.selectable === false)
        .map((nodeType) => nodeType.type)
    )
);

/** The keys of the nodes whose children are loaded, in a lazy tree. */
const loadedKeySet = computed(() => new Set(props.loadedKeys));

/**
 * Marks the nodes of a non-selectable type, so q-tree renders them expandable but not selectable,
 * and, in a lazy tree, the nodes whose children are not loaded, so q-tree renders them expandable
 * and requests their children when they are expanded.
 * @param nodes - The Quasar nodes to mark.
 * @returns The nodes with the selectable and lazy flags set.
 */
function markNodes(nodes: QTreeNode[]): QTreeNode[] {
  if (nonSelectableTypes.value.size === 0 && !props.lazy) {
    return nodes;
  }

  return nodes.map((node) => ({
    ...node,
    ...(nonSelectableTypes.value.size > 0 && {
      selectable: !nonSelectableTypes.value.has(String(node.type)),
    }),
    ...(props.lazy && { lazy: !loadedKeySet.value.has(node.key) }),
    children: markNodes(node.children ?? []),
  }));
}

/**
 * Forwards the children request q-tree emits when a lazy node is expanded, with the tree node
 * instead of the Quasar one. The children are not handed to q-tree: they reach it through the
 * `nodes` prop, which must be updated before `done` is called.
 * @param details - The q-tree lazy-load event details.
 * @param details.key - The key of the expanded node.
 * @param details.done - Marks the node as loaded.
 * @param details.fail - Marks the node as not loaded, so the next expansion requests it again.
 */
function onLazyLoad({
  key,
  done,
  fail,
}: Parameters<NonNullable<QTreeProps['onLazyLoad']>>[0]): void {
  emit('lazy-load', {
    node: treeNodeRecord.value[key],
    done: () => done([]),
    fail,
  });
}

const quasarNodes = computed(() => markNodes(toQTreeNodes(props.nodes)));
const nodeTypesMap = computed(
  () => new Map(props.nodeTypes.map((nodeType) => [nodeType.type, nodeType]))
);

const resolvedActionsByNode: Ref<Record<string, string[]>> = ref({});
const resolvedActionsByType: Ref<Record<string, string[]>> = ref({});
const treeNodeRecord: Ref<Record<string, TreeNode<unknown>>> = ref({});
const selectedNode = ref<string>(props.selected || '');
const expandedNodes = ref<string[]>(props.expanded ? [...props.expanded] : []);

/**
 * The node q-tree shows as selected: none in a tickeable tree, where selecting a node ticks it, so
 * that q-tree, which reports no selection of its selected node, reports every node on Enter.
 */
const treeSelected = computed(() =>
  props.tickeable ? '' : selectedNode.value
);

/**
 * Keeps the controlled expansion in sync with the user folding and unfolding nodes.
 * @param keys - The keys of the expanded nodes reported by the tree.
 */
function onExpandedUpdate(keys: readonly string[]) {
  expandedNodes.value = [...keys];
}

/**
 * Recursively builds indexes for quick lookup of actions by node key and type.
 * @param nodes The tree nodes to index.
 */
function buildIndexes(nodes: TreeNode<unknown>[]) {
  // toRaw prevents tracking the object's property reads, avoiding a reactive cycle in watchEffect.
  const rawResolvedActionsByType = toRaw(resolvedActionsByType.value);

  for (const node of nodes) {
    treeNodeRecord.value[node.key] = node;
    const nodeActions = [
      ...new Set([
        ...(nodeTypesMap.value.get(node.type)?.actions || []),
        ...(node.extraActions || []),
      ]),
    ];

    if (nodeActions.length > 0) {
      // Union of all actions ever seen for this type, used to build icon lookups in uiProps.types.
      const typeActions = [
        ...new Set([
          ...(rawResolvedActionsByType[node.type] || []),
          ...nodeActions,
        ]),
      ];

      resolvedActionsByType.value[node.type] = typeActions;
      resolvedActionsByNode.value[node.key] = nodeActions;
    }

    if (node.nodes.length > 0) {
      buildIndexes(node.nodes);
    }
  }
}

watchEffect(() => {
  resolvedActionsByType.value = {};
  resolvedActionsByNode.value = {};
  treeNodeRecord.value = {};
  buildIndexes(props.nodes);
});

/** The controlled expansion to restore when the filter is cleared. */
let preFilterExpansion: string[] | null = null;

// A filtered tree only shows the matching branches, but q-tree keeps the expansion state: the
// whole tree expands while a filter is typed so every match is visible, and the previous
// expansion comes back once the filter is cleared.
watch(filter, (value: string | null, previous: string | null) => {
  // The clearable input sets the filter to null.
  emit('filter', value ?? '');

  if (value) {
    preFilterExpansion ??= [...expandedNodes.value];
    expandedNodes.value = Object.keys(treeNodeRecord.value);
  } else if (previous) {
    expandedNodes.value = preFilterExpansion ?? [];
    preFilterExpansion = null;
  }
});

// The nodes added while a filter is active, such as the branches loaded by a server search, are
// expanded too; the nodes the user folded meanwhile stay folded.
watch(treeNodeRecord, (record, previous) => {
  if (preFilterExpansion !== null) {
    expandedNodes.value = [
      ...expandedNodes.value,
      ...Object.keys(record).filter((key) => !(key in previous)),
    ];
  }
});

watch(selectedNode, (key: string) => {
  emit('update:selected', key);
});

watch(
  () => props.selected,
  (key: string | undefined) => {
    selectedNode.value = key || '';
  }
);

watch(
  () => props.expanded,
  (keys: string[] | undefined) => {
    const next = keys ? [...keys] : [];

    // While a filter is active, the tree stays fully expanded: the new expansion becomes the
    // state restored when the filter is cleared.
    if (preFilterExpansion !== null) {
      preFilterExpansion = next;
      return;
    }

    expandedNodes.value = next;
  }
);

watch(
  () => props.ticked,
  (newTicked: string[] | undefined) => {
    // The keys missing from the tree are kept: the ticked keys belong to the parent.
    tickedNodes.value = newTicked ? [...newTicked] : [];
  },
  { immediate: true }
);

const uiProps = computed(() => ({
  filterInput: ui<LinPulsarQInputProps>(
    `${props.uiNamespace}.GenericTree`,
    'q-input'
  ),
  // A controlled expansion owns the expanded state: a defaultExpandAll coming from the design,
  // including a global default, would override it with every node on first render.
  tree: {
    ...ui<LinPulsarQTreeProps>(`${props.uiNamespace}.GenericTree`, 'q-tree'),
    ...(props.expanded === undefined ? {} : { defaultExpandAll: false }),
  },
  selectedIcon: {
    name: 'check',
    color: 'positive',
    ...ui<LinPulsarQIconProps>(
      `${props.uiNamespace}.GenericTree.selected-icon`,
      'q-icon'
    ),
  },
  buttonActions: ui<LinPulsarQBtnProps>(
    `${props.uiNamespace}.GenericTree.ButtonActions`,
    'q-btn'
  ),
  checkbox: ui<LinPulsarQCheckboxProps>(
    `${props.uiNamespace}.GenericTree`,
    'q-checkbox'
  ),
  // Every node type gets its icon lookup, whether it is declared, carried by a rendered node or
  // resolved from the actions, so every node displays the icon its type provides.
  types: [
    ...new Set([
      ...props.nodeTypes.map((nodeType) => nodeType.type),
      ...Object.values(treeNodeRecord.value).map((node) => node.type),
      ...Object.keys(resolvedActionsByType.value),
    ]),
  ].reduce<UiPropsTypes>((acc, type) => {
    acc[type] = {
      icon: ui<LinPulsarQIconProps>(
        `${props.uiNamespace}.GenericTree.types.${type}`,
        'q-icon'
      ),
      actions: (resolvedActionsByType.value[type] || []).reduce<UiPropsAction>(
        (actionsAcc, action) => {
          actionsAcc[action] = {
            icon: ui<LinPulsarQIconProps>(
              `${props.uiNamespace}.GenericTree.types.${type}.actions.${action}`,
              'q-icon'
            ),
          };
          return actionsAcc;
        },
        {}
      ),
    };
    return acc;
  }, {}),
}));
</script>

<style>
.generic-tree-container {
  padding: 1rem;
}

/* Mirrors the hover feedback on the selected node, with the selection color of the tree, in the
   trees where the selection is a value, such as the tree form field. */
.generic-tree-container--selectable
  .q-tree__node-header.q-tree__node--selected {
  background-color: color-mix(in srgb, currentColor 10%, transparent);
}
</style>
