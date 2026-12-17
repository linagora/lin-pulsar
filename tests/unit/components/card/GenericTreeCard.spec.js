/*
 * Copyright (C) 2026 Linagora
 *
 * This program is free software: you can redistribute it and/or modify it under the terms of the GNU Affero General
 * Public License as published by the Free Software Foundation, either version 3 of the License, or (at your option)
 * any later version, provided you comply with the Additional Terms applicable for LinOpenFactory software by
 * LINAGORA pursuant to Section 7 of the GNU Affero General Public License, subsections (b), (c), and (e), pursuant to
 * which these Appropriate Legal Notices must notably (i) retain the display of the "LinOpenFactory™" trademark/logo at the top
 * of the interface window, the display of the “You are using the Open Source and free version of LinOpenFactory™, powered by
 * Linagora © 2009–2026. Contribute to LinOpenFactory R&D by subscribing to an Enterprise offer!” infobox and in the e-mails
 * sent with the Program, notice appended to any type of outbound messages (e.g. e-mail and meeting requests) as well
 * as in the LinOpenFactory user interface, (ii) retain all hypertext links between LinOpenFactory
 * and https://linid.org/, as well as between LINAGORA and LINAGORA.com, and (iii) refrain from infringing LINAGORA
 * intellectual property rights over its trademarks and commercial brands. Other Additional Terms apply, see
 * <http://www.linagora.com/licenses/> for more details.
 *
 * This program is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY; without even the implied
 * warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the GNU Affero General Public License for more
 * details.
 *
 * You should have received a copy of the GNU Affero General Public License and its applicable Additional Terms for
 * LinOpenFactory along with this program. If not, see <http://www.gnu.org/licenses/> for the GNU Affero
 * General Public License version 3 and <http://www.linagora.com/licenses/> for the Additional Terms applicable to the
 * LinOpenFactory software.
 */

import { flushPromises, shallowMount } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import GenericTreeCard from '../../../../src/components/card/GenericTreeCard.vue';

const mockNotify = vi.fn();
const mockHttpGet = vi.fn();
const mockT = vi.fn((key) => key);
const mockTranslateOrDefault = vi.fn((defaultValue) => defaultValue);
const mockRouterPush = vi.fn();
const mockSubscription = { unsubscribe: vi.fn() };
const mockSubscribe = vi.fn(() => mockSubscription);

/**
 * Resolves the rule of an ACL type as lin-pulsar-core does, then refuses the rules containing `refused`.
 */
const mockIsActionAllowed = vi.fn((acl, type) => {
  const rule = !acl || Array.isArray(acl) ? acl : (acl[type] ?? acl.default);
  return !rule?.includes('refused');
});

vi.mock('@linagora/lin-pulsar-core', () => ({
  useLinPulsarAcl: () => ({ isActionAllowed: mockIsActionAllowed }),
  LinPulsarZoneRenderer: { template: '<div />' },
  getHttpClient: () => ({
    get: mockHttpGet,
  }),
  useScopedI18n: () => ({
    t: mockT,
    te: vi.fn(() => false),
    translateOrDefault: mockTranslateOrDefault,
  }),
  useNotify: () => ({
    Notify: mockNotify,
  }),
  useUiDesign: () => ({ ui: () => ({}) }),
  useNunjucks: () => {
    function render(value, context) {
      if (typeof value === 'string') {
        return value
          .replace('{{ entity.id }}', context.entity?.id ?? '')
          .replace('{{ item.id }}', context.item?.id ?? '')
          .replace('{{ search }}', context.search ?? '')
          .replace(
            "{{ parentIds | join('|') }}",
            context.parentIds?.join('|') ?? ''
          );
      }
      if (value && typeof value === 'object') {
        return Object.fromEntries(
          Object.entries(value).map(([key, nested]) => [
            key,
            render(nested, context),
          ])
        );
      }
      return value;
    }
    return { render, renderString: render };
  },
  uiEventSubject: {
    next: vi.fn(),
    subscribe: (callback) => mockSubscribe(callback),
  },
}));

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mockRouterPush }),
}));

/**
 * Builds a paginated response holding the given flat nodes.
 * @param content - The flat nodes of the page.
 * @param last - Whether the page is the last one.
 * @returns The paginated response.
 */
function buildPage(content, last = true) {
  return Promise.resolve({ data: { content, last } });
}

const flatNodes = [
  { id: 's1', parentId: null, type: 'STRUCTURE', label: 'Structure 1' },
  { id: 'h1', parentId: 's1', type: 'HIERARCHY', label: 'Hierarchy 1' },
  { id: 'h2', parentId: 'h1', type: 'HIERARCHY', label: 'Hierarchy 2' },
  { id: 's2', parentId: null, type: 'STRUCTURE', label: 'Structure 2' },
];

describe('Test component: GenericTreeCard', () => {
  let wrapper;

  const defaultProps = {
    uiNamespace: 'test-namespace',
    i18nScope: 'test-scope',
    instanceId: 'test-instance',
    url: '/api/structure-tree',
    nodeTypes: [
      { type: 'STRUCTURE' },
      { type: 'HIERARCHY', actions: ['edit'] },
    ],
    navigationRoutes: {
      STRUCTURE: '/structures/{{ item.id }}',
      HIERARCHY: '/hierarchies/{{ item.id }}',
    },
  };

  /**
   * Mounts the component with the default props merged with the given overrides.
   * @param props - Props overriding the default ones.
   * @returns The mounted wrapper.
   */
  function mountComponent(props = {}) {
    return shallowMount(GenericTreeCard, {
      props: { ...defaultProps, ...props },
    });
  }

  beforeEach(async () => {
    vi.clearAllMocks();
    mockHttpGet.mockImplementation(() => buildPage(flatNodes));
    wrapper = mountComponent();
    await flushPromises();
  });

  describe('Test computed: localI18nScope', () => {
    it('should append .GenericTreeCard to the provided i18nScope', () => {
      expect(wrapper.vm.localI18nScope).toBe('test-scope.GenericTreeCard');
    });
  });

  describe('Test computed: localUiNamespace', () => {
    it('should append .generic-tree-card to the provided uiNamespace', () => {
      expect(wrapper.vm.localUiNamespace).toBe(
        'test-namespace.generic-tree-card'
      );
    });
  });

  describe('Test function: loadData', () => {
    it('should fetch the first page with the configured page size', () => {
      expect(mockHttpGet).toHaveBeenCalledWith('/api/structure-tree', {
        params: { page: 0, size: 50 },
        signal: expect.any(AbortSignal),
      });
    });

    it('should fetch every page until the last one', async () => {
      mockHttpGet
        .mockImplementationOnce(() => buildPage([flatNodes[0]], false))
        .mockImplementationOnce(() => buildPage([flatNodes[1]], true));

      await wrapper.vm.loadData();

      expect(mockHttpGet).toHaveBeenCalledWith('/api/structure-tree', {
        params: { page: 0, size: 50 },
        signal: expect.any(AbortSignal),
      });
      expect(mockHttpGet).toHaveBeenCalledWith('/api/structure-tree', {
        params: { page: 1, size: 50 },
        signal: expect.any(AbortSignal),
      });
      expect(wrapper.vm.nodes).toHaveLength(1);
      expect(wrapper.vm.nodes[0].nodes).toHaveLength(1);
    });

    it('should build the tree from the flat nodes, keeping every root', () => {
      expect(wrapper.vm.nodes).toHaveLength(2);
      expect(wrapper.vm.nodes[0].key).toBe('s1');
      expect(wrapper.vm.nodes[1].key).toBe('s2');
    });

    it('should nest the children under their parent node', () => {
      const [structure] = wrapper.vm.nodes;

      expect(structure.nodes).toHaveLength(1);
      expect(structure.nodes[0].key).toBe('h1');
      expect(structure.nodes[0].type).toBe('HIERARCHY');
      expect(structure.nodes[0].nodes[0].key).toBe('h2');
    });

    it('should rebuild the tree from scratch on reload', async () => {
      await wrapper.vm.loadData();

      expect(wrapper.vm.nodes).toHaveLength(2);
      expect(wrapper.vm.nodes[0].nodes).toHaveLength(1);
    });

    it('should clear the nodes and notify the user on failure', async () => {
      mockHttpGet.mockImplementation(() => Promise.reject(new Error('fail')));

      await wrapper.vm.loadData();

      expect(wrapper.vm.nodes).toEqual([]);
      expect(mockNotify).toHaveBeenCalledWith({
        type: 'negative',
        message: 'loadError',
      });
    });

    it('should not fetch the nodes while the entity is not resolved', async () => {
      mockHttpGet.mockClear();

      mountComponent({ entity: {} });
      await flushPromises();

      expect(mockHttpGet).not.toHaveBeenCalled();
    });

    it('should load the tree once the entity is resolved', async () => {
      mockHttpGet.mockClear();
      wrapper = mountComponent({ entity: {} });
      await flushPromises();
      expect(mockHttpGet).not.toHaveBeenCalled();

      await wrapper.setProps({ entity: { id: 'e1' } });
      await flushPromises();

      expect(mockHttpGet).toHaveBeenCalledTimes(1);
    });

    it('should clear the node index on failure', async () => {
      expect(wrapper.vm.nodesByKey.size).toBeGreaterThan(0);
      mockHttpGet.mockImplementation(() => Promise.reject(new Error('fail')));

      await wrapper.vm.loadData();

      expect(wrapper.vm.nodesByKey.size).toBe(0);
    });

    it('should abort the previous load when a new one starts', () => {
      const signals = [];
      mockHttpGet.mockImplementation((url, { signal }) => {
        signals.push(signal);
        return new Promise(() => undefined);
      });

      wrapper.vm.loadData();
      wrapper.vm.loadData();

      expect(signals[0].aborted).toBe(true);
      expect(signals[1].aborted).toBe(false);
    });

    it('should ignore an aborted load without notifying the user or ending the loading state', async () => {
      mockHttpGet
        .mockImplementationOnce(
          (url, { signal }) =>
            new Promise((_, reject) => {
              signal.addEventListener('abort', () =>
                reject(new Error('canceled'))
              );
            })
        )
        .mockImplementationOnce(() => new Promise(() => undefined));

      const first = wrapper.vm.loadData();
      wrapper.vm.loadData();
      await first;

      expect(mockNotify).not.toHaveBeenCalled();
      expect(wrapper.vm.nodes).toHaveLength(2);
      expect(wrapper.vm.isLoading).toBe(true);
    });

    it('should build the tree from the configured identifier, parent and type properties', async () => {
      mockHttpGet.mockImplementation(() =>
        buildPage([
          { uuid: 'a', father: null, kind: 'STRUCTURE' },
          { uuid: 'b', father: 'a', kind: 'HIERARCHY' },
        ])
      );
      wrapper = mountComponent({
        idKey: 'uuid',
        parentIdKey: 'father',
        typeKey: 'kind',
      });
      await flushPromises();

      expect(wrapper.vm.nodes).toHaveLength(1);
      expect(wrapper.vm.nodes[0].type).toBe('STRUCTURE');
      expect(wrapper.vm.nodes[0].nodes[0].key).toBe('b');
      expect(wrapper.vm.nodes[0].nodes[0].type).toBe('HIERARCHY');
    });
  });

  describe('Test function: onNodeSelected', () => {
    it('should navigate to the route configured for the node type', () => {
      wrapper.vm.onNodeSelected('h1');

      expect(mockRouterPush).toHaveBeenCalledWith('/hierarchies/h1');
    });

    it('should not navigate when no route is configured for the node type', async () => {
      wrapper = mountComponent({
        navigationRoutes: { STRUCTURE: '/structures/{{ item.id }}' },
      });
      await flushPromises();

      wrapper.vm.onNodeSelected('h1');

      expect(mockRouterPush).not.toHaveBeenCalled();
    });

    it('should not navigate when the selected node is unknown', () => {
      wrapper.vm.onNodeSelected('unknown');

      expect(mockRouterPush).not.toHaveBeenCalled();
    });
  });

  describe('Test hook: onMounted', () => {
    it('should reload the tree when a configured event is emitted', async () => {
      wrapper = mountComponent({ reloadOn: ['structure-updated'] });
      await flushPromises();
      mockHttpGet.mockClear();

      const callback = mockSubscribe.mock.calls.at(-1)[0];
      callback({ key: 'structure-updated' });
      await flushPromises();

      expect(mockHttpGet).toHaveBeenCalled();
    });

    it('should ignore events that are not configured', async () => {
      wrapper = mountComponent({ reloadOn: ['structure-updated'] });
      await flushPromises();
      mockHttpGet.mockClear();

      const callback = mockSubscribe.mock.calls.at(-1)[0];
      callback({ key: 'other-event' });
      await flushPromises();

      expect(mockHttpGet).not.toHaveBeenCalled();
    });
  });

  describe('Test hook: onUnmounted', () => {
    it('should unsubscribe from the UI event bus on unmount', () => {
      wrapper.unmount();

      expect(mockSubscription.unsubscribe).toHaveBeenCalled();
    });

    it('should abort the pending load on unmount', () => {
      const signals = [];
      mockHttpGet.mockImplementation((url, { signal }) => {
        signals.push(signal);
        return new Promise(() => undefined);
      });
      wrapper.vm.loadData();

      wrapper.unmount();

      expect(signals.at(-1).aborted).toBe(true);
    });
  });
  describe('Test ACL', () => {
    it.each([
      ['no ACL', undefined, true],
      ['an allowed rule', ['allowed'], true],
      ['a refused rule', ['refused'], false],
      ['a refused default rule', { default: ['refused'] }, false],
      [
        'an allowed actions type overriding the default',
        { default: ['refused'], actions: ['allowed'] },
        true,
      ],
      [
        'an empty actions rule lifting the default',
        { default: ['refused'], actions: [] },
        true,
      ],
    ])('should allow the actions with %s: %s', (_, acl, expected) => {
      wrapper = mountComponent({ acl });

      expect(wrapper.vm.isActionsAllowed).toBe(expected);
    });

    it('should evaluate the ACL with the entity of the card', () => {
      wrapper = mountComponent({ acl: ['allowed'] });

      expect(wrapper.vm.isActionsAllowed).toBe(true);
      expect(mockIsActionAllowed).toHaveBeenCalledWith(
        ['allowed'],
        'actions',
        defaultProps.entity ?? {}
      );
    });

    it('should hide the actions while the entity of the card is not loaded, then display them once it is', async () => {
      wrapper = mountComponent({ entity: {} });

      expect(wrapper.vm.isActionsAllowed).toBe(false);
      expect(mockIsActionAllowed).not.toHaveBeenCalled();

      await wrapper.setProps({ entity: { id: 'parent-1' } });

      expect(wrapper.vm.isActionsAllowed).toBe(true);
    });

    it('should hide the actions when they are disabled, even when allowed', () => {
      wrapper = mountComponent({ acl: ['allowed'], enableActions: false });

      expect(wrapper.vm.isActionsAllowed).toBe(false);
    });
  });

  describe('Test lazy mode', () => {
    const rootNodes = [
      { id: 'h1', parentId: 's1', type: 'HIERARCHY', label: 'Hierarchy 1' },
      { id: 'h2', parentId: 'h1', type: 'HIERARCHY', label: 'Hierarchy 2' },
    ];
    const childNodes = [
      { id: 'h3', parentId: 'h1', type: 'HIERARCHY', label: 'Hierarchy 3' },
      { id: 'h4', parentId: 'h1', type: 'HIERARCHY', label: 'Hierarchy 4' },
    ];
    const childrenUrl = "/api/children?parentId={{ parentIds | join('|') }}";

    /**
     * Answers the roots request with the root nodes and the children request with the given nodes.
     * @param children - The nodes returned by the children request, or an error to reject.
     */
    function mockResponses(children = childNodes) {
      mockHttpGet.mockImplementation((url) => {
        if (url.startsWith('/api/children')) {
          return children instanceof Error
            ? Promise.reject(children)
            : buildPage(children);
        }
        return buildPage(rootNodes);
      });
    }

    /**
     * Builds the lazy-load request GenericTree emits for a node.
     * @param key - The key of the expanded node.
     * @returns The request, with mocked callbacks.
     */
    function lazyLoadRequest(key) {
      return {
        node: wrapper.vm.nodesByKey.get(key),
        done: vi.fn(),
        fail: vi.fn(),
      };
    }

    beforeEach(async () => {
      mockResponses();
      wrapper = mountComponent({
        url: '/api/roots',
        lazy: true,
        childrenUrl,
        reloadOn: ['structure-updated'],
      });
      await flushPromises();
    });

    it('should only fetch the nodes returned by url on first render', () => {
      expect(mockHttpGet.mock.calls.map(([url]) => url)).toEqual([
        '/api/structure-tree',
        '/api/roots',
      ]);
      expect(wrapper.vm.loadedKeys).toEqual([]);
    });

    it('should render every node returned by url as a root, even when it has a parent', () => {
      expect(wrapper.vm.nodes.map((node) => node.key)).toEqual(['h1', 'h2']);
      expect(wrapper.vm.nodes.every((node) => node.nodes.length === 0)).toBe(
        true
      );
    });

    it('should not duplicate a node returned twice by url', async () => {
      mockHttpGet.mockImplementation(() =>
        buildPage([rootNodes[0], rootNodes[0]])
      );

      await wrapper.vm.loadData();

      expect(wrapper.vm.nodes.map((node) => node.key)).toEqual(['h1']);
    });

    it('should fetch the children of an expanded node through childrenUrl and nest them under it', async () => {
      const request = lazyLoadRequest('h1');

      await wrapper.vm.onLazyLoad(request);

      expect(mockHttpGet).toHaveBeenLastCalledWith(
        '/api/children?parentId=h1',
        {
          params: { page: 0, size: 50 },
          signal: expect.any(AbortSignal),
        }
      );
      expect(wrapper.vm.nodes[0].nodes.map((node) => node.key)).toEqual([
        'h3',
        'h4',
      ]);
      expect(wrapper.vm.loadedKeys).toEqual(['h1']);
      expect(request.done).toHaveBeenCalled();
      expect(request.fail).not.toHaveBeenCalled();
    });

    it('should keep the loaded keys unchanged while the children are loading, so the tree is not rebuilt', () => {
      mockHttpGet.mockImplementation(() => new Promise(() => undefined));
      const previous = wrapper.vm.loadedKeys;

      wrapper.vm.onLazyLoad(lazyLoadRequest('h1'));

      expect(wrapper.vm.loadedKeys).toBe(previous);
    });

    it('should pass a new nodes array to the tree once the children are loaded', async () => {
      const previous = wrapper.vm.nodes;

      await wrapper.vm.onLazyLoad(lazyLoadRequest('h1'));

      expect(wrapper.vm.nodes).not.toBe(previous);
    });

    it('should make the loaded children selectable', async () => {
      await wrapper.vm.onLazyLoad(lazyLoadRequest('h1'));

      wrapper.vm.onNodeSelected('h3');

      expect(mockRouterPush).toHaveBeenCalledWith('/hierarchies/h3');
    });

    it('should fetch the children of a node once, even when it is expanded again while loading', async () => {
      const first = wrapper.vm.onLazyLoad(lazyLoadRequest('h1'));
      const second = lazyLoadRequest('h1');
      wrapper.vm.onLazyLoad(second);
      await first;

      const childrenCalls = mockHttpGet.mock.calls.filter(([url]) =>
        url.startsWith('/api/children')
      );
      expect(childrenCalls).toHaveLength(1);
      expect(second.done).not.toHaveBeenCalled();
      expect(wrapper.vm.nodes[0].nodes).toHaveLength(2);
    });

    it('should mark a node without children as loaded, so it is rendered as a leaf', async () => {
      mockResponses([]);
      const request = lazyLoadRequest('h2');

      await wrapper.vm.onLazyLoad(request);

      expect(wrapper.vm.nodes[1].nodes).toEqual([]);
      expect(wrapper.vm.loadedKeys).toEqual(['h2']);
      expect(request.done).toHaveBeenCalled();
    });

    it('should not duplicate the children already present in the tree', async () => {
      mockResponses([rootNodes[1], childNodes[0], childNodes[0]]);

      await wrapper.vm.onLazyLoad(lazyLoadRequest('h1'));

      expect(wrapper.vm.nodes.map((node) => node.key)).toEqual(['h1', 'h2']);
      expect(wrapper.vm.nodes[0].nodes.map((node) => node.key)).toEqual(['h3']);
      expect(wrapper.vm.nodesByKey.size).toBe(3);
    });

    it('should ignore the children whose parent is not in the tree', async () => {
      mockResponses([
        { id: 'x1', parentId: 'unknown', type: 'HIERARCHY' },
        { id: 'x2', parentId: null, type: 'HIERARCHY' },
      ]);

      await wrapper.vm.onLazyLoad(lazyLoadRequest('h1'));

      expect(wrapper.vm.nodesByKey.has('x1')).toBe(false);
      expect(wrapper.vm.nodesByKey.has('x2')).toBe(false);
      expect(wrapper.vm.nodes).toHaveLength(2);
    });

    it('should notify the user and allow a retry when the children load fails', async () => {
      mockResponses(new Error('fail'));
      const failed = lazyLoadRequest('h1');

      await wrapper.vm.onLazyLoad(failed);

      expect(mockNotify).toHaveBeenCalledWith({
        type: 'negative',
        message: 'loadError',
      });
      expect(failed.fail).toHaveBeenCalled();
      expect(failed.done).not.toHaveBeenCalled();
      expect(wrapper.vm.loadedKeys).toEqual([]);

      mockResponses();
      const retried = lazyLoadRequest('h1');
      await wrapper.vm.onLazyLoad(retried);

      expect(retried.done).toHaveBeenCalled();
      expect(wrapper.vm.nodes[0].nodes).toHaveLength(2);
    });

    it('should notify the user and log the cause when childrenUrl is missing', async () => {
      const consoleError = vi
        .spyOn(console, 'error')
        .mockImplementation(() => {});
      wrapper = mountComponent({ url: '/api/roots', lazy: true });
      await flushPromises();
      const request = lazyLoadRequest('h1');
      mockHttpGet.mockClear();

      await wrapper.vm.onLazyLoad(request);

      expect(mockHttpGet).not.toHaveBeenCalled();
      expect(mockNotify).toHaveBeenCalledWith({
        type: 'negative',
        message: 'loadError',
      });
      expect(request.fail).toHaveBeenCalled();
      expect(consoleError).toHaveBeenCalledWith(
        '[GenericTreeCard] Loading the children failed',
        new Error('childrenUrl is required in lazy mode')
      );
      consoleError.mockRestore();
    });

    it('should reset the tree to its roots and clear the load states on a reload event', async () => {
      await wrapper.vm.onLazyLoad(lazyLoadRequest('h1'));

      mockSubscribe.mock.calls.at(-1)[0]({ key: 'structure-updated' });
      await flushPromises();

      expect(wrapper.vm.nodes.map((node) => node.key)).toEqual(['h1', 'h2']);
      expect(wrapper.vm.nodes[0].nodes).toEqual([]);
      expect(wrapper.vm.nodesByKey.size).toBe(2);
      expect(wrapper.vm.loadedKeys).toEqual([]);
    });

    it('should reset the tree to its roots and clear the load states when the endpoint changes', async () => {
      await wrapper.vm.onLazyLoad(lazyLoadRequest('h1'));
      mockHttpGet.mockClear();

      await wrapper.setProps({ url: '/api/other-roots' });
      await flushPromises();

      expect(mockHttpGet).toHaveBeenCalledWith('/api/other-roots', {
        params: { page: 0, size: 50 },
        signal: expect.any(AbortSignal),
      });
      expect(wrapper.vm.nodes.map((node) => node.key)).toEqual(['h1', 'h2']);
      expect(wrapper.vm.nodes[0].nodes).toEqual([]);
      expect(wrapper.vm.loadedKeys).toEqual([]);
    });

    it('should empty the tree while the roots are reloaded, so the tree is rendered again from its roots', async () => {
      mockHttpGet.mockImplementation(() => new Promise(() => undefined));

      wrapper.vm.loadData();

      expect(wrapper.vm.nodes).toEqual([]);
      expect(wrapper.vm.isLoading).toBe(true);
    });

    it('should ignore a children load ended by a reset', async () => {
      mockHttpGet.mockImplementation(
        (url, { signal }) =>
          new Promise((_, reject) => {
            signal.addEventListener('abort', () =>
              reject(new Error('canceled'))
            );
          })
      );
      const request = lazyLoadRequest('h1');
      const pending = wrapper.vm.onLazyLoad(request);

      wrapper.vm.loadData();
      await pending;

      expect(mockNotify).not.toHaveBeenCalled();
      expect(request.fail).not.toHaveBeenCalled();
      expect(request.done).not.toHaveBeenCalled();
      expect(wrapper.vm.loadedKeys).toEqual([]);
    });

    it('should ignore children received after a reset', async () => {
      let resolveChildren;
      mockHttpGet.mockImplementation((url) =>
        url.startsWith('/api/children')
          ? new Promise((resolve) => {
              resolveChildren = resolve;
            })
          : new Promise(() => undefined)
      );
      const request = lazyLoadRequest('h1');
      const pending = wrapper.vm.onLazyLoad(request);

      wrapper.vm.loadData();
      resolveChildren({ data: { content: childNodes, last: true } });
      await pending;

      expect(request.done).not.toHaveBeenCalled();
      expect(wrapper.vm.loadedKeys).toEqual([]);
      expect(wrapper.vm.nodes).toEqual([]);
    });
  });

  describe('Test server-side search', () => {
    const roots = [
      { id: 'r1', parentId: 'top', type: 'STRUCTURE', label: 'Root 1' },
      { id: 'r2', parentId: null, type: 'STRUCTURE', label: 'Root 2' },
    ];
    // m is displayed under b, its parentIdKey parent, and is also reachable through r2 > c.
    const match = {
      id: 'm',
      parentId: 'b',
      type: 'HIERARCHY',
      hierarchyPaths: [
        ['top', 'r1', 'a', 'b'],
        ['r2', 'c'],
      ],
    };
    // Listed before their parents, as a response sorted by name may do. m is returned once, with its
    // parentIdKey parent, although it is also a child of c.
    const ancestorChildren = [
      { id: 'm', parentId: 'b', type: 'HIERARCHY' },
      { id: 'b', parentId: 'a', type: 'HIERARCHY' },
      { id: 'a', parentId: 'r1', type: 'HIERARCHY' },
      { id: 'c', parentId: 'r2', type: 'HIERARCHY' },
    ];
    const searchProps = {
      url: '/api/roots',
      lazy: true,
      childrenUrl: "/api/children?parentId={{ parentIds | join('|') }}",
      searchEnabled: true,
      searchUrl: '/api/search?name={{ search }}',
    };

    /**
     * Answers the roots, search and children requests.
     * @param options - The responses.
     * @param options.results - The search results, or an error to reject.
     * @param options.children - The nodes returned by any children request.
     */
    function mockResponses({
      results = [match],
      children = ancestorChildren,
    } = {}) {
      mockHttpGet.mockImplementation((url) => {
        if (url.startsWith('/api/search')) {
          return results instanceof Error
            ? Promise.reject(results)
            : buildPage(results);
        }
        if (url.startsWith('/api/children')) {
          return buildPage(children);
        }
        return buildPage(roots);
      });
    }

    /**
     * Lists the URLs requested since the tree was mounted.
     * @returns The requested URLs, the roots request excluded.
     */
    function requestedUrls() {
      return mockHttpGet.mock.calls
        .map(([url]) => url)
        .filter((url) => url !== '/api/roots');
    }

    /**
     * Lists the keys of the children of a node.
     * @param key - The node key.
     * @returns The keys of its children.
     */
    function childKeys(key) {
      return wrapper.vm.nodesByKey.get(key).nodes.map((node) => node.key);
    }

    beforeEach(async () => {
      mockResponses();
      wrapper = mountComponent(searchProps);
      await flushPromises();
      mockHttpGet.mockClear();
    });

    it('should search on the server after the debounce, from the minimum length', async () => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

      try {
        wrapper.vm.onFilter('m');
        vi.advanceTimersByTime(300);
        expect(mockHttpGet).not.toHaveBeenCalled();

        wrapper.vm.onFilter('mm');
        vi.advanceTimersByTime(299);
        expect(mockHttpGet).not.toHaveBeenCalled();

        vi.advanceTimersByTime(1);
        expect(requestedUrls()).toEqual(['/api/search?name=mm']);
      } finally {
        vi.useRealTimers();
      }
    });

    it('should send one request for two keystrokes within the debounce', () => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

      try {
        wrapper.vm.onFilter('mm');
        vi.advanceTimersByTime(299);
        wrapper.vm.onFilter('mmm');
        vi.advanceTimersByTime(300);

        expect(requestedUrls()).toEqual(['/api/search?name=mmm']);
      } finally {
        vi.useRealTimers();
      }
    });

    it('should keep the current results while the text changes, until the new ones arrive', async () => {
      await wrapper.vm.searchNodes('mm');
      mockHttpGet.mockImplementation(() => new Promise(() => undefined));
      mockHttpGet.mockClear();

      wrapper.vm.searchNodes('mm');
      const { signal } = mockHttpGet.mock.calls[0][1];
      wrapper.vm.onFilter('mmm');

      expect(signal.aborted).toBe(true);
      expect(wrapper.vm.filterKeys).toEqual(['m']);
    });

    it('should remove the server filter when the text gets shorter than the minimum length', async () => {
      await wrapper.vm.searchNodes('mm');

      wrapper.vm.onFilter('m');

      expect(wrapper.vm.filterKeys).toBeUndefined();
    });

    it('should not search on the server while the tree has no node', () => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

      try {
        mockHttpGet.mockImplementation(() => new Promise(() => undefined));
        wrapper = mountComponent(searchProps);
        mockHttpGet.mockClear();

        wrapper.vm.onFilter('mm');
        vi.advanceTimersByTime(300);

        expect(mockHttpGet).not.toHaveBeenCalled();
      } finally {
        vi.useRealTimers();
      }
    });

    it('should end a failed expand without error when a search has loaded the same node', async () => {
      let rejectExpand;
      mockHttpGet.mockImplementationOnce(
        () =>
          new Promise((_, reject) => {
            rejectExpand = reject;
          })
      );
      const request = {
        node: wrapper.vm.nodesByKey.get('r1'),
        done: vi.fn(),
        fail: vi.fn(),
      };
      const expand = wrapper.vm.onLazyLoad(request);

      await wrapper.vm.searchNodes('mm');
      rejectExpand(new Error('fail'));
      await expand;

      expect(request.done).toHaveBeenCalled();
      expect(request.fail).not.toHaveBeenCalled();
      expect(mockNotify).not.toHaveBeenCalled();
      expect(wrapper.vm.loadedKeys).toContain('r1');
      expect(childKeys('r1')).toEqual(['a']);
    });

    it('should search the typed text without its surrounding spaces', () => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

      try {
        wrapper.vm.onFilter(' m ');
        vi.advanceTimersByTime(300);
        expect(mockHttpGet).not.toHaveBeenCalled();

        wrapper.vm.onFilter(' mm ');
        vi.advanceTimersByTime(300);
        expect(requestedUrls()).toEqual(['/api/search?name=mm']);
      } finally {
        vi.useRealTimers();
      }
    });

    it('should honour the configured minimum length', async () => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

      try {
        wrapper = mountComponent({ ...searchProps, searchMinLength: 1 });
        await flushPromises();
        mockHttpGet.mockClear();

        wrapper.vm.onFilter('m');
        vi.advanceTimersByTime(300);

        expect(requestedUrls()).toContain('/api/search?name=m');
      } finally {
        vi.useRealTimers();
      }
    });

    it('should load the missing ancestors of all the results in a single children request', async () => {
      await wrapper.vm.searchNodes('mm');

      expect(requestedUrls()).toEqual([
        '/api/search?name=mm',
        '/api/children?parentId=r1|a|b|r2|c',
      ]);
    });

    it('should place every node under its parentIdKey parent, whatever the order of the response', async () => {
      await wrapper.vm.searchNodes('mm');

      expect(childKeys('r1')).toEqual(['a']);
      expect(childKeys('a')).toEqual(['b']);
      expect(childKeys('b')).toEqual(['m']);
      expect(childKeys('r2')).toEqual(['c']);
      expect(childKeys('c')).toEqual([]);
      expect(wrapper.vm.loadedKeys).toEqual(['r1', 'a', 'b', 'r2', 'c']);
    });

    it('should display only the results and rebuild the tree', async () => {
      const previous = wrapper.vm.nodes;

      await wrapper.vm.searchNodes('mm');

      expect(wrapper.vm.filterKeys).toEqual(['m']);
      expect(wrapper.vm.nodes).not.toBe(previous);
    });

    it('should not fetch the ancestors already loaded, nor duplicate a node', async () => {
      mockResponses({ children: [{ id: 'a', parentId: 'r1' }] });
      await wrapper.vm.onLazyLoad({
        node: wrapper.vm.nodesByKey.get('r1'),
        done: vi.fn(),
        fail: vi.fn(),
      });
      mockResponses();
      mockHttpGet.mockClear();

      await wrapper.vm.searchNodes('mm');

      expect(requestedUrls()).toEqual([
        '/api/search?name=mm',
        '/api/children?parentId=a|b|r2|c',
      ]);
      expect(childKeys('r1')).toEqual(['a']);
      expect(wrapper.vm.loadedKeys).toEqual(['r1', 'a', 'b', 'r2', 'c']);
    });

    it('should not fetch the children request when every ancestor is loaded', async () => {
      await wrapper.vm.searchNodes('mm');
      mockHttpGet.mockClear();

      await wrapper.vm.searchNodes('mm');

      expect(requestedUrls()).toEqual(['/api/search?name=mm']);
      expect(wrapper.vm.filterKeys).toEqual(['m']);
    });

    it('should never fetch the ancestors above the roots, and drop the results outside their subtrees', async () => {
      mockResponses({
        results: [
          match,
          { id: 'x', parentId: 'top', hierarchyPaths: [['top']] },
          { id: 'y', parentId: null, hierarchyPaths: [] },
        ],
      });

      await wrapper.vm.searchNodes('mm');

      expect(requestedUrls()[1]).toBe('/api/children?parentId=r1|a|b|r2|c');
      expect(wrapper.vm.filterKeys).toEqual(['m']);
    });

    it('should display a root found by the search', async () => {
      mockResponses({ results: [{ id: 'r2', hierarchyPaths: [[]] }] });

      await wrapper.vm.searchNodes('Root');

      expect(requestedUrls()).toEqual(['/api/search?name=Root']);
      expect(wrapper.vm.filterKeys).toEqual(['r2']);
    });

    it('should display no node when the search finds none', async () => {
      mockResponses({ results: [] });

      await wrapper.vm.searchNodes('none');

      expect(wrapper.vm.filterKeys).toEqual([]);
    });

    it('should notify the user and leave the tree unchanged when the search fails', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => undefined);
      mockResponses({ results: new Error('boom') });
      const previous = wrapper.vm.nodes;

      await wrapper.vm.searchNodes('mm');

      expect(mockNotify).toHaveBeenCalledWith({
        type: 'negative',
        message: 'searchError',
      });
      expect(wrapper.vm.nodes).toBe(previous);
      expect(wrapper.vm.loadedKeys).toEqual([]);
      expect(wrapper.vm.filterKeys).toBeUndefined();
    });

    it('should abort the previous search when a new one starts', () => {
      mockHttpGet.mockImplementation(() => new Promise(() => undefined));

      wrapper.vm.searchNodes('mm');
      const { signal } = mockHttpGet.mock.calls[0][1];
      wrapper.vm.searchNodes('mmm');

      expect(signal.aborted).toBe(true);
    });

    it('should ignore the results of an aborted search', async () => {
      let resolveSearch;
      mockHttpGet.mockImplementation(
        () =>
          new Promise((resolve) => {
            resolveSearch = resolve;
          })
      );
      const pending = wrapper.vm.searchNodes('mm');

      wrapper.vm.onFilter('');
      resolveSearch({ data: { content: [match], last: true } });
      await pending;

      expect(wrapper.vm.filterKeys).toBeUndefined();
      expect(wrapper.vm.loadedKeys).toEqual([]);
      expect(mockNotify).not.toHaveBeenCalled();
    });

    it('should abort the search and cancel the pending one on a reload', async () => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

      try {
        mockHttpGet.mockImplementation(() => new Promise(() => undefined));
        wrapper.vm.searchNodes('mm');
        const { signal } = mockHttpGet.mock.calls[0][1];
        wrapper.vm.onFilter('mmm');

        wrapper.vm.loadData();
        mockHttpGet.mockClear();
        vi.advanceTimersByTime(300);

        expect(signal.aborted).toBe(true);
        expect(requestedUrls()).toEqual([]);
      } finally {
        vi.useRealTimers();
      }
    });

    it('should abort the search on unmount', () => {
      mockHttpGet.mockImplementation(() => new Promise(() => undefined));
      wrapper.vm.searchNodes('mm');
      const { signal } = mockHttpGet.mock.calls[0][1];

      wrapper.unmount();

      expect(signal.aborted).toBe(true);
    });

    it('should ignore the ancestors received after the search is cancelled', async () => {
      let resolveChildren;
      mockHttpGet.mockImplementation((url) =>
        url.startsWith('/api/children')
          ? new Promise((resolve) => {
              resolveChildren = resolve;
            })
          : buildPage([match])
      );
      const pending = wrapper.vm.searchNodes('mm');
      await flushPromises();

      wrapper.vm.onFilter('');
      resolveChildren({ data: { content: ancestorChildren, last: true } });
      await pending;

      expect(wrapper.vm.filterKeys).toBeUndefined();
      expect(wrapper.vm.loadedKeys).toEqual([]);
      expect(childKeys('r1')).toEqual([]);
    });

    it('should notify the user and leave the tree unchanged when the ancestors load fails', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => undefined);
      mockHttpGet.mockImplementation((url) =>
        url.startsWith('/api/children')
          ? Promise.reject(new Error('boom'))
          : buildPage([match])
      );
      const previous = wrapper.vm.nodes;

      await wrapper.vm.searchNodes('mm');

      expect(mockNotify).toHaveBeenCalledWith({
        type: 'negative',
        message: 'searchError',
      });
      expect(wrapper.vm.nodes).toBe(previous);
      expect(wrapper.vm.loadedKeys).toEqual([]);
      expect(wrapper.vm.filterKeys).toBeUndefined();
    });

    it('should read the hierarchy paths from the configured property', async () => {
      wrapper = mountComponent({ ...searchProps, hierarchyPathsKey: 'paths' });
      await flushPromises();
      mockResponses({
        results: [{ id: 'm', parentId: 'b', paths: [['r1', 'a', 'b']] }],
      });
      mockHttpGet.mockClear();

      await wrapper.vm.searchNodes('mm');

      expect(requestedUrls()[1]).toBe('/api/children?parentId=r1|a|b');
      expect(wrapper.vm.filterKeys).toEqual(['m']);
    });

    it('should not search on the server when the search is cleared, whatever the minimum length', () => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

      try {
        wrapper = mountComponent({ ...searchProps, searchMinLength: 0 });
        mockHttpGet.mockClear();

        wrapper.vm.onFilter('');
        vi.advanceTimersByTime(300);

        expect(mockHttpGet).not.toHaveBeenCalled();
      } finally {
        vi.useRealTimers();
      }
    });

    it('should remove the server filter and keep the loaded nodes when the search is cleared', async () => {
      await wrapper.vm.searchNodes('mm');

      wrapper.vm.onFilter('');

      expect(wrapper.vm.filterKeys).toBeUndefined();
      expect(childKeys('b')).toEqual(['m']);
    });

    it('should keep the client-side search outside lazy mode or without searchUrl', async () => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

      try {
        for (const props of [
          { ...searchProps, lazy: false },
          { ...searchProps, searchUrl: undefined },
        ]) {
          wrapper = mountComponent(props);
          await flushPromises();
          mockHttpGet.mockClear();

          wrapper.vm.onFilter('mm');
          vi.advanceTimersByTime(300);

          expect(mockHttpGet).not.toHaveBeenCalled();
          expect(wrapper.vm.filterKeys).toBeUndefined();
        }
      } finally {
        vi.useRealTimers();
      }
    });
  });
});
