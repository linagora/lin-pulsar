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
    class="q-mb-md q-px-md generic-tree-card"
    data-cy="generic-tree-card"
  >
    <q-card-section
      v-bind="uiProps.headerSection"
      class="row items-center justify-between"
    >
      <h4
        v-if="te('title')"
        class="q-my-none text-subtitle1 generic-tree-card--title"
        data-cy="generic-tree-card_title"
      >
        {{ t('title') }}
      </h4>
      <q-space />
      <ButtonsCard
        v-if="isActionsAllowed"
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
          <slot name="append-header-actions" />
        </template>
      </ButtonsCard>
    </q-card-section>
    <q-card-section v-bind="uiProps.treeSection">
      <div
        v-if="isLoading && nodes.length === 0"
        class="column q-gutter-sm"
        data-cy="generic-tree-card_loader"
      >
        <BlurLoader
          width="xl"
          height="sm"
        />
        <BlurLoader
          width="lg"
          height="sm"
        />
        <BlurLoader
          width="lg"
          height="sm"
        />
      </div>
      <GenericTree
        v-else
        :nodes="nodes"
        :node-types="nodeTypes"
        :search-enabled="searchEnabled"
        :lazy="lazy"
        :loaded-keys="loadedKeys"
        :filter-keys="filterKeys"
        :ui-namespace="localUiNamespace"
        :i18n-scope="localI18nScope"
        @update:selected="onNodeSelected"
        @lazy-load="onLazyLoad"
        @filter="onFilter"
      >
        <template #node-actions="{ node }">
          <LinPulsarZoneRenderer
            :zone="`${localUiNamespace}.node-actions.${node.type}`"
            :entity="node.value as Record<string, unknown>"
            :instance-id="instanceId"
            :ui-namespace="`${localUiNamespace}.node-actions`"
            :i18n-scope="`${localI18nScope}.NodeActions`"
          />
        </template>
      </GenericTree>
    </q-card-section>
  </q-card>
  <!-- v8 ignore stop -->
</template>

<script setup lang="ts">
import type {
  LinPulsarQCardProps,
  LinPulsarQCardSectionProps,
  TreeNode,
  UiEvent,
} from '@linagora/lin-pulsar-core';
import {
  LinPulsarZoneRenderer,
  uiEventSubject,
  useNotify,
  useNunjucks,
  useScopedI18n,
  useUiDesign,
} from '@linagora/lin-pulsar-core';
import type { Subscription } from 'rxjs';
import { computed, onMounted, onUnmounted, ref, shallowRef, watch } from 'vue';
import { useRouter } from 'vue-router';
import { fetchAllPages } from '../../services/paginationService';
import { toTreeNode, toTreeNodes } from '../../services/treeService';
import type { GenericTreeCardProps } from '../../types/genericTreeCard';
import type { TreeLazyLoadRequest } from '../../types/genericTree';
import ButtonsCard from './ButtonsCard.vue';
import { useActionAcl } from '../../composables/useActionAcl';
import BlurLoader from '../loader/BlurLoader.vue';
import GenericTree from '../tree/GenericTree.vue';

const props = withDefaults(defineProps<GenericTreeCardProps>(), {
  idKey: 'id',
  parentIdKey: 'parentId',
  typeKey: 'type',
  nodesQuerySize: 50,
  searchEnabled: false,
  enableActions: true,
  lazy: false,
  hierarchyPathsKey: 'hierarchyPaths',
  searchMinLength: 2,
});

/**
 * Whether the entity owning the tree is resolved. A card hosted by a details page is rendered
 * before the page has loaded its entity, and receives an empty object in the meantime: rendering
 * the endpoint at that point would produce a malformed URL, so the load and the actions wait for
 * it. Cards configured without a parent entity are always considered resolved, so that their
 * static endpoint is loaded as usual.
 */
const isEntityResolved = computed(
  () => props.entity === undefined || Object.keys(props.entity).length > 0
);

const { can } = useActionAcl(
  () => props.acl,
  () => props.entity,
  isEntityResolved
);

/** Whether the header actions are displayed: they are enabled and their `actions` ACL is allowed. */
const isActionsAllowed = computed(() => props.enableActions && can('actions'));

const localI18nScope = computed(() => `${props.i18nScope}.GenericTreeCard`);
const localUiNamespace = computed(
  () => `${props.uiNamespace}.generic-tree-card`
);

const { t, te } = useScopedI18n(localI18nScope.value);
const { Notify } = useNotify();
const { renderString } = useNunjucks();
const { ui } = useUiDesign();
const router = useRouter();

// Not deeply reactive: the lazy mode adds children in place, then assigns a new roots array so
// that GenericTree rebuilds its nodes.
const nodes = shallowRef<TreeNode<Record<string, unknown>>[]>([]);
const isLoading = ref<boolean>(false);

/**
 * Tree nodes indexed by their key, rebuilt on every load and used to resolve the node selected
 * in the tree.
 */
let nodesByKey = new Map<string, TreeNode<Record<string, unknown>>>();

/**
 * The load state of the children of every node in lazy mode: `loading` or `loaded`, absent while
 * they are not loaded.
 */
const loadStates = new Map<string, 'loading' | 'loaded'>();

/**
 * The keys of the nodes whose children are loaded, forwarded to GenericTree in lazy mode. Kept
 * apart from the load states so that a node starting to load does not rebuild the tree.
 */
const loadedKeys = ref<string[]>([]);

/**
 * The keys of the nodes found by the server search, displayed by the tree instead of its own
 * filter; undefined while no server search result applies.
 */
const filterKeys = ref<string[]>();

let eventSubscription: Subscription;
let abortController: AbortController | undefined;
let searchController: AbortController | undefined;
let searchTimer: ReturnType<typeof setTimeout> | undefined;

const nunjucksContext = computed(() => ({
  entity: props.entity ?? {},
}));

const uiProps = computed(() => ({
  card: ui<LinPulsarQCardProps>(localUiNamespace.value, 'q-card'),
  headerSection: ui<LinPulsarQCardSectionProps>(
    `${localUiNamespace.value}.header-section`,
    'q-card-section'
  ),
  treeSection: ui<LinPulsarQCardSectionProps>(
    `${localUiNamespace.value}.tree-section`,
    'q-card-section'
  ),
}));

/** The flat node properties holding the node identity and hierarchy. */
const treeKeys = computed(() => ({
  idKey: props.idKey,
  parentIdKey: props.parentIdKey,
  typeKey: props.typeKey,
}));

/**
 * Loads the tree from the rendered find endpoint and updates the reactive nodes state: the
 * complete tree, or in lazy mode its roots, every node returned being a root whatever its parent.
 * A load still in flight, children loads included, is aborted when a new one starts, so only the
 * latest one is applied. On failure, clears the nodes and notifies the user.
 */
async function loadData(): Promise<void> {
  cancelSearch();
  abortController?.abort();
  const controller = new AbortController();
  abortController = controller;
  isLoading.value = true;

  if (props.lazy) {
    // q-tree keeps the load state of the nodes it has rendered: emptying the tree unmounts it
    // until the roots are loaded, so that it starts again from the roots.
    nodes.value = [];
    loadStates.clear();
    loadedKeys.value = [];
  }

  try {
    const flatNodes = await fetchAllPages(
      renderString(props.url, nunjucksContext.value),
      props.nodesQuerySize,
      controller.signal
    );

    if (props.lazy) {
      nodesByKey = new Map(
        flatNodes.map((flatNode) => {
          const node = toTreeNode(flatNode, treeKeys.value);
          return [node.key, node];
        })
      );
      nodes.value = [...nodesByKey.values()];
    } else {
      const built = toTreeNodes(flatNodes, treeKeys.value);
      nodes.value = built.roots;
      nodesByKey = built.nodesByKey;
    }
  } catch {
    if (controller.signal.aborted) {
      return;
    }

    nodes.value = [];
    nodesByKey = new Map();
    Notify({ type: 'negative', message: t('loadError') });
  } finally {
    if (abortController === controller) {
      isLoading.value = false;
    }
  }
}

/**
 * Fetches the children of the given parents through the rendered children endpoint.
 * @param parentIds - The identifiers of the parents.
 * @param signal - The signal aborting the request.
 * @returns The flat children nodes.
 */
async function fetchChildren(
  parentIds: unknown[],
  signal: AbortSignal | undefined
): Promise<Record<string, unknown>[]> {
  if (!props.childrenUrl) {
    throw new Error('childrenUrl is required in lazy mode');
  }

  return fetchAllPages(
    renderString(props.childrenUrl, { ...nunjucksContext.value, parentIds }),
    props.nodesQuerySize,
    signal
  );
}

/**
 * Adds fetched nodes under their parent, whatever their order in the response: a node listed
 * before its parent is added once its parent is. A node already in the tree, or whose parent is
 * not in the tree, is ignored.
 * @param flatNodes - The fetched flat nodes.
 */
function addChildren(flatNodes: Record<string, unknown>[]): void {
  let pending = flatNodes;
  let pendingCount: number;

  do {
    pendingCount = pending.length;
    pending = pending.filter((flatNode) => {
      const node = toTreeNode(flatNode, treeKeys.value);
      const parentId = flatNode[props.parentIdKey];
      const parent =
        parentId == null ? undefined : nodesByKey.get(String(parentId));

      if (nodesByKey.has(node.key)) {
        return false;
      }

      if (!parent) {
        return true;
      }

      nodesByKey.set(node.key, node);
      parent.nodes.push(node);
      return false;
    });
  } while (pending.length > 0 && pending.length < pendingCount);
}

/**
 * Marks the children of the given nodes as loaded, and rebuilds the tree so that it renders them.
 * @param keys - The keys of the nodes whose children are loaded.
 */
function markLoaded(keys: string[]): void {
  keys.forEach((key) => loadStates.set(key, 'loaded'));
  loadedKeys.value = [...new Set([...loadedKeys.value, ...keys])];
  nodes.value = [...nodes.value];
}

/**
 * Cancels the pending and the in-flight server searches, and removes their results from the tree.
 */
function cancelSearch(): void {
  clearTimeout(searchTimer);
  searchController?.abort();
  filterKeys.value = undefined;
}

/**
 * Starts a server search on the typed filter, without its surrounding spaces, after a debounce and
 * from `searchMinLength` characters, in lazy mode with a `searchUrl`, once the tree has nodes. Any
 * previous search is cancelled, but its results stay displayed until the new ones arrive; below
 * `searchMinLength` characters, they are removed and the tree applies its own filter.
 * @param search - The typed filter.
 */
function onFilter(search: string): void {
  if (!props.lazy || !props.searchUrl) {
    return;
  }

  const text = search.trim();

  if (
    !text ||
    text.length < props.searchMinLength ||
    nodes.value.length === 0
  ) {
    cancelSearch();
    return;
  }

  clearTimeout(searchTimer);
  searchController?.abort();
  searchTimer = setTimeout(() => searchNodes(text), 300);
}

/**
 * Searches the nodes on the server, loads the children of their missing ancestors in a single
 * request, then displays only the results. The ancestors come from every hierarchy path of the
 * results, cut at the first root they contain; a result outside the roots' subtrees is dropped.
 * On failure, the tree is left unchanged and the user is notified.
 * @param search - The searched text.
 */
async function searchNodes(search: string): Promise<void> {
  searchController?.abort();
  const controller = new AbortController();
  searchController = controller;

  try {
    const results = await fetchAllPages(
      renderString(props.searchUrl ?? '', {
        ...nunjucksContext.value,
        search,
      }),
      props.nodesQuerySize,
      controller.signal
    );

    if (controller.signal.aborted) {
      return;
    }

    const rootKeys = new Set(nodes.value.map((node) => node.key));
    const ancestors = new Set<string>();
    const matches: string[] = [];

    for (const result of results) {
      const key = String(result[props.idKey]);
      const paths = result[props.hierarchyPathsKey];
      let reachable = rootKeys.has(key);

      for (const path of Array.isArray(paths) ? paths : []) {
        const ids = (path as unknown[]).map(String);
        const start = ids.findIndex((id) => rootKeys.has(id));

        if (start >= 0) {
          ids.slice(start).forEach((id) => ancestors.add(id));
          reachable = true;
        }
      }

      if (reachable) {
        matches.push(key);
      }
    }

    const missing = [...ancestors].filter(
      (id) => loadStates.get(id) !== 'loaded'
    );

    if (missing.length > 0) {
      const flatNodes = await fetchChildren(missing, controller.signal);

      if (controller.signal.aborted) {
        return;
      }

      addChildren(flatNodes);
      markLoaded(missing);
    }

    filterKeys.value = matches;
  } catch (error) {
    if (controller.signal.aborted) {
      return;
    }

    console.error('[GenericTreeCard] The search failed', error);
    Notify({ type: 'negative', message: t('searchError') });
  }
}

/**
 * Loads the children of an expanded node through the rendered children endpoint, once, and adds
 * them under it. A returned node already in the tree, or whose parent is not in the tree, is
 * ignored. On failure, the node goes back to not loaded, so that its next expansion requests its
 * children again, and the user is notified. A load ended by a reset of the tree is ignored.
 * @param request - The lazy-load request emitted by GenericTree.
 */
async function onLazyLoad(
  request: TreeLazyLoadRequest<unknown>
): Promise<void> {
  const { key } = request.node;
  const value = request.node.value as Record<string, unknown>;
  const signal = abortController?.signal;

  // Neither done nor fail: q-tree never requests a loading or loaded node again while it is
  // mounted, and a reset clears these states while it unmounts the tree.
  if (loadStates.has(key)) {
    return;
  }

  loadStates.set(key, 'loading');

  try {
    const flatNodes = await fetchChildren([value[props.idKey]], signal);

    if (signal?.aborted) {
      return;
    }

    addChildren(flatNodes);
    markLoaded([key]);
    request.done();
  } catch (error) {
    if (signal?.aborted) {
      return;
    }

    // A search loaded the same children meanwhile.
    if (loadStates.get(key) === 'loaded') {
      request.done();
      return;
    }

    console.error('[GenericTreeCard] Loading the children failed', error);
    loadStates.delete(key);
    Notify({ type: 'negative', message: t('loadError') });
    request.fail();
  }
}

/**
 * Navigates to the route configured for the type of the selected node, rendered with `entity` and
 * `item` (the selected node). Does nothing when no route is configured for the type.
 * @param key - The key of the selected node.
 */
function onNodeSelected(key: string): void {
  const node = nodesByKey.get(key);
  const route = node ? props.navigationRoutes?.[node.type] : undefined;

  if (!node || !route) {
    return;
  }

  router.push(
    renderString(route, { ...nunjucksContext.value, item: node.value })
  );
}

watch(
  () =>
    isEntityResolved.value
      ? renderString(props.url, nunjucksContext.value)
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
  abortController?.abort();
  cancelSearch();
});
</script>

<style scoped></style>
