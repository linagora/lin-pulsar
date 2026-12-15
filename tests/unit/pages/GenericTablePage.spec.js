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

import {
  getEntities,
  LinPulsarFilterSet,
  uiEventSubject,
} from '@linagora/lin-pulsar-core';
import { flushPromises, shallowMount } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import GenericTablePage from '../../../src/pages/GenericTablePage.vue';

const mockRoute = {
  meta: {
    instanceId: 'test-instance-id',
  },
  matched: [{ path: '/page' }],
  params: {},
  query: {},
};

const mockNotify = vi.fn();
const { mockSaveUserPreference } = vi.hoisted(() => ({
  mockSaveUserPreference: vi.fn(),
}));
const mockHasZoneEntries = vi.fn(() => false);
const mockHasAllowedZoneEntries = vi.fn(() => false);
const baseModuleOptions = {
  idKey: 'id',
  creationPagePath: '/new',
  columns: [
    { name: 'id', label: 'ID', field: 'id' },
    { name: 'name', label: 'Name', field: 'name' },
  ],
};
let mockModuleOptions = { ...baseModuleOptions };
const mockSetFiltersInUrl = vi.fn();
const mockGetFiltersFromUrl = vi.fn(() => []);
const mockSubscription = { unsubscribe: vi.fn() };
const mockSubscribe = vi.fn(() => mockSubscription);
const { MockLinPulsarFilter } = vi.hoisted(() => ({
  MockLinPulsarFilter: class MockLinPulsarFilter {
    constructor(name, type, options, values) {
      this.name = name;
      this.type = type;
      this.options = options;
      this.values = values;
    }

    toString() {
      return this.values.join('|');
    }
  },
}));
const { buildEntityPage } = vi.hoisted(() => ({
  buildEntityPage: () => ({
    content: [{ id: 1 }],
    number: 0,
    size: 50,
    totalElements: 1,
  }),
}));
const { mockToQuasarPagination } = vi.hoisted(() => ({
  mockToQuasarPagination: vi.fn(() => ({ convertedPagination: true })),
}));
const { MockLinPulsarFilterSet } = vi.hoisted(() => ({
  MockLinPulsarFilterSet: class MockLinPulsarFilterSet {
    constructor(id, label, filters) {
      this.id = id;
      this.label = label;
      this.filters = filters;
    }

    static fromString(id, label, value) {
      return {
        id,
        label,
        value,
      };
    }
  },
}));

/**
 * Resolves the rule of an ACL type as lin-pulsar-core does.
 * @param acl - The ACL of the page.
 * @param type - The ACL type of the action.
 * @returns The rule of the action type, or `undefined` when the action is not restricted.
 */
const resolveRule = (acl, type) =>
  !acl || Array.isArray(acl) ? acl : (acl[type] ?? acl.default);
/**
 * Resolves the rule of an ACL type as lin-pulsar-core does, then refuses the rules containing `refused`.
 * @param acl - The ACL of the page.
 * @param type - The ACL type of the action.
 * @returns Whether the action is allowed.
 */
const resolveActionAcl = (acl, type) =>
  !resolveRule(acl, type)?.includes('refused');
const mockIsActionAllowed = vi.fn(resolveActionAcl);

vi.mock('@linagora/lin-pulsar-core', () => ({
  useLinPulsarAcl: () => ({ isActionAllowed: mockIsActionAllowed }),
  resolveAcl: (acl, type) => resolveRule(acl, type),
  getEntities: vi.fn(() => Promise.resolve(buildEntityPage())),
  getNestedValue: (obj, path) =>
    path.split('.').reduce((acc, key) => acc?.[key], obj),
  useLinPulsarZoneStore: () => ({
    hasZoneEntries: mockHasZoneEntries,
    hasAllowedZoneEntries: mockHasAllowedZoneEntries,
  }),
  LinPulsarZoneRenderer: { name: 'LinPulsarZoneRenderer', template: '<div />' },
  useScopedI18n: () => ({
    t: vi.fn((v) => v),
    te: vi.fn(() => false),
  }),
  useNotify: () => ({
    Notify: mockNotify,
  }),
  getModuleHostConfiguration: () => ({
    options: mockModuleOptions,
  }),
  usePagination: () => ({
    toPagination: (pagination) => pagination,
    toQuasarPagination: mockToQuasarPagination,
  }),
  useNunjucks: () => ({
    renderString: (template, context) =>
      template.replace(
        /\{\{ params\.(\w+) \}\}/g,
        (_, name) => context.params[name]
      ),
  }),
  useUiDesign: () => ({ ui: () => ({}) }),
  useLinPulsarUserPreference: vi.fn(() => ({
    saveUserPreference: mockSaveUserPreference,
    userPreferenceStore: {
      userPreferences: {
        'unused.key': 'test',
        'ui.test-instance-id.favorites.1': 'invalid data',
        'ui.test-instance-id.favorites.2':
          '{ "id": "2", "label": "Test", "value": "name=value" }',
      },
    },
  })),
  useLinPulsarFilterUrl: () => ({
    setFiltersInUrl: mockSetFiltersInUrl,
    getFiltersFromUrl: mockGetFiltersFromUrl,
  }),
  LIN_PULSAR_FILTER_OR_SEPARATOR: '|',
  LinPulsarFilter: MockLinPulsarFilter,
  LinPulsarFilterSet: MockLinPulsarFilterSet,
  uiEventSubject: {
    subscribe: (callback) => mockSubscribe(callback),
    next: vi.fn(),
  },
}));

vi.mock('vue-router', () => ({
  useRoute: () => mockRoute,
  useRouter: () => ({}),
}));

const mockApiEndpointContext = vi.hoisted(() => ({
  params: { parentId: 'parent-1' },
}));

vi.mock('../../../src/composables/useApiEndpointContext', () => ({
  useApiEndpointContext: () => ({ value: mockApiEndpointContext }),
}));

describe('Test component: GenericTablePage', () => {
  let wrapper;

  beforeEach(() => {
    vi.clearAllMocks();
    mockIsActionAllowed.mockImplementation(resolveActionAcl);
    mockHasAllowedZoneEntries.mockImplementation(() => false);
    mockModuleOptions = { ...baseModuleOptions };
    getEntities.mockImplementation(() => Promise.resolve(buildEntityPage()));
    wrapper = shallowMount(GenericTablePage, {
      global: {
        stubs: ['GenericEntityTable'],
      },
    });
  });

  describe('Test computed: instanceId', () => {
    it('should retrieve valid instanceId from route meta', () => {
      expect(wrapper.vm.instanceId).toBe('test-instance-id');
    });
  });

  describe('Test computed: parentPath', () => {
    it('should retrieve valid parentPath from route matched', () => {
      expect(wrapper.vm.parentPath).toBe('/page');
    });
  });

  describe('Test computed: i18nScope', () => {
    it('should retrieve valid i18nScope', () => {
      expect(wrapper.vm.i18nScope).toBe('test-instance-id');
    });
  });

  describe('Test computed: uiNamespace', () => {
    it('should retrieve valid uiNamespace', () => {
      expect(wrapper.vm.uiNamespace).toBe('test-instance-id');
    });
  });

  describe('Test computed: options', () => {
    it('should retrieve valid options from module host configuration', () => {
      expect(wrapper.vm.options).toEqual({
        idKey: 'id',
        creationPagePath: '/new',
        columns: [
          { name: 'id', label: 'ID', field: 'id' },
          { name: 'name', label: 'Name', field: 'name' },
        ],
      });
    });
  });

  describe('Test computed: uiProps', () => {
    it('should retrieve valid uiProps', () => {
      const uiProps = wrapper.vm.uiProps;
      expect(uiProps).toBeDefined();
      expect(uiProps.seeButton).toBeDefined();
      expect(uiProps.createButton).toBeDefined();
    });
  });

  describe('Test computed: columns', () => {
    it('should translate label of each columns', () => {
      const cols = wrapper.vm.columns;
      expect(cols).toHaveLength(2);

      expect(cols[0].label).toBe('ID');
      expect(cols[1].label).toBe('Name');
    });
  });

  describe('Test computed: rowActionsZone', () => {
    it('should build the row actions zone from the instance', () => {
      expect(wrapper.vm.rowActionsZone).toBe('test-instance-id.row-actions');
    });
  });

  describe('Test computed: hasSeeButtonOnEveryRow', () => {
    it.each([
      [true, 'no ACL', {}],
      [
        true,
        'a rule for another type only',
        { acl: { create: ['canCreate'] } },
      ],
      [
        true,
        'an empty see rule lifting the default',
        { acl: { default: ['canAct'], see: [] } },
      ],
      [false, 'a disabled see button', { enableSeeButton: false }],
      [false, 'a see rule', { acl: { see: ['canSee'] } }],
      [false, 'a default rule', { acl: { default: ['canAct'] } }],
      [false, 'a rule for every action', { acl: ['canAct'] }],
    ])('should be %s with %s', (expected, _, options) => {
      mockModuleOptions = { ...baseModuleOptions, ...options };
      wrapper = shallowMount(GenericTablePage, {
        global: { stubs: ['GenericEntityTable'] },
      });

      expect(wrapper.vm.hasSeeButtonOnEveryRow).toBe(expected);
    });

    it('should be false with an invalid ACL, which refuses the see button of each row', () => {
      const consoleError = vi
        .spyOn(console, 'error')
        .mockImplementation(() => {});
      mockModuleOptions = { ...baseModuleOptions, acl: 'canSee' };
      wrapper = shallowMount(GenericTablePage, {
        global: { stubs: ['GenericEntityTable'] },
      });

      expect(wrapper.vm.hasSeeButtonOnEveryRow).toBe(false);
      expect(wrapper.vm.isSeeAllowed({ id: 'row-1' })).toBe(false);
      consoleError.mockRestore();
    });
  });

  describe('Test computed: hasRowActions', () => {
    const actionsColumn = {
      name: 'table_actions',
      label: 'columns.actions',
      field: '',
    };

    /**
     * Mounts the page with an actions column between its two columns, then loads the given items.
     * @param items - The items loaded by the page.
     * @param options - Options overriding the base ones.
     * @returns The mounted wrapper.
     */
    async function mountWithItems(items, options = {}) {
      mockModuleOptions = {
        ...baseModuleOptions,
        columns: [
          baseModuleOptions.columns[0],
          actionsColumn,
          baseModuleOptions.columns[1],
        ],
        ...options,
      };
      const mounted = shallowMount(GenericTablePage, {
        global: { stubs: ['GenericEntityTable'] },
      });
      await flushPromises();
      mounted.vm.items = items;
      await mounted.vm.$nextTick();
      return mounted;
    }

    const rows = [{ id: 'row-1' }, { id: 'row-2' }];

    it('should leave out the actions column when no row has a row action nor a see button', async () => {
      wrapper = await mountWithItems(rows, { enableSeeButton: false });

      expect(wrapper.vm.hasRowActions).toBe(false);
      expect(wrapper.vm.columns.map((column) => column.name)).toEqual([
        'id',
        'name',
      ]);
    });

    it('should keep the actions column when one row has an allowed row action', async () => {
      mockHasAllowedZoneEntries.mockImplementation(
        (zone, entity) => entity.id === 'row-2'
      );

      wrapper = await mountWithItems(rows, { enableSeeButton: false });

      expect(wrapper.vm.hasRowActions).toBe(true);
      expect(wrapper.vm.columns.map((column) => column.name)).toEqual([
        'id',
        'table_actions',
        'name',
      ]);
      expect(mockHasAllowedZoneEntries).toHaveBeenCalledWith(
        'test-instance-id.row-actions',
        { id: 'row-2' }
      );
    });

    it('should keep the actions column when the see button of one row only is allowed', async () => {
      mockIsActionAllowed.mockImplementation(
        (acl, type, entity) => !(type === 'see' && entity.id === 'row-1')
      );

      wrapper = await mountWithItems(rows, { acl: { see: ['canSee'] } });

      expect(wrapper.vm.seeAllowedItems.get('row-1')).toBe(false);
      expect(wrapper.vm.hasRowActions).toBe(true);
      expect(wrapper.vm.columns.map((column) => column.name)).toContain(
        'table_actions'
      );
    });

    it('should leave out the actions column when the see ACL refuses every row', async () => {
      mockIsActionAllowed.mockImplementation((acl, type) => type !== 'see');

      wrapper = await mountWithItems(rows, { acl: { see: ['canSee'] } });

      expect(wrapper.vm.seeAllowedItems.get('row-1')).toBe(false);
      expect(wrapper.vm.seeAllowedItems.get('row-2')).toBe(false);
      expect(wrapper.vm.hasRowActions).toBe(false);
      expect(wrapper.vm.columns.map((column) => column.name)).toEqual([
        'id',
        'name',
      ]);
    });

    it('should keep the actions column without loaded row when every row has its see button', async () => {
      wrapper = await mountWithItems([]);

      expect(wrapper.vm.hasSeeButtonOnEveryRow).toBe(true);
      expect(wrapper.vm.hasRowActions).toBe(true);
      expect(wrapper.vm.columns.map((column) => column.name)).toEqual([
        'id',
        'table_actions',
        'name',
      ]);
    });

    it.each([
      ['a disabled see button', { enableSeeButton: false }],
      ['a see rule', { acl: { see: ['canSee'] } }],
    ])(
      'should leave out the actions column without loaded row with %s',
      async (_, options) => {
        mockHasAllowedZoneEntries.mockImplementation(() => true);

        wrapper = await mountWithItems([], options);

        expect(wrapper.vm.hasRowActions).toBe(false);
        expect(wrapper.vm.columns.map((column) => column.name)).toEqual([
          'id',
          'name',
        ]);
      }
    );
  });

  describe('Test column zones', () => {
    it('should build the zone name from the page namespace and the column name', () => {
      expect(wrapper.vm.columnZone('avatar')).toBe(
        'test-instance-id.columns.avatar'
      );
    });

    it('should check the zone entries of the column zone', () => {
      mockHasZoneEntries.mockReturnValueOnce(true);

      expect(wrapper.vm.hasColumnZone('avatar')).toBe(true);
      expect(mockHasZoneEntries).toHaveBeenCalledWith(
        'test-instance-id.columns.avatar'
      );
    });

    it('should resolve the row itself for a single-item column', () => {
      const row = { id: '1', name: 'John' };

      expect(wrapper.vm.columnEntities({ name: 'name' }, row)).toEqual([row]);
    });

    it('should resolve each item of a multi-item column from its itemPath', () => {
      const row = { id: '1', roles: [{ code: 'a' }, { code: 'b' }] };
      const column = {
        name: 'roles',
        multiItem: true,
        itemPath: 'entity.roles',
      };

      expect(wrapper.vm.columnEntities(column, row)).toEqual(row.roles);
    });

    it('should resolve nothing when the multi-item path does not hold an array', () => {
      const column = {
        name: 'roles',
        multiItem: true,
        itemPath: 'entity.roles',
      };

      expect(wrapper.vm.columnEntities(column, { id: '1' })).toEqual([]);
    });
  });

  describe('Test ref: pagination', () => {
    /**
     * Mounts the page with the given options and returns the pagination of its first request.
     * @param options - Options overriding the base module options.
     * @returns The pagination handed to `getEntities` by the first request.
     */
    function firstRequestPagination(options) {
      mockModuleOptions = { ...baseModuleOptions, ...options };
      getEntities.mockClear();
      wrapper = shallowMount(GenericTablePage, {
        global: { stubs: ['GenericEntityTable'] },
      });

      return getEntities.mock.calls[0][2];
    }

    it('should not sort the first request when no defaultSort is configured', () => {
      expect(firstRequestPagination({})).toEqual({
        page: 1,
        rowsNumber: 0,
        rowsPerPage: 10,
        sortBy: null,
        descending: false,
      });
    });

    it('should sort the first request by the configured defaultSort', () => {
      expect(
        firstRequestPagination({
          defaultSort: { sortBy: 'name', descending: true },
        })
      ).toEqual({
        page: 1,
        rowsNumber: 0,
        rowsPerPage: 10,
        sortBy: 'name',
        descending: true,
      });
    });

    it('should sort the first request ascending when the defaultSort has no direction', () => {
      expect(
        firstRequestPagination({ defaultSort: { sortBy: 'name' } })
      ).toEqual(expect.objectContaining({ sortBy: 'name', descending: false }));
    });

    it('should send the sort selected by the user instead of the defaultSort', async () => {
      firstRequestPagination({
        defaultSort: { sortBy: 'name', descending: true },
      });
      getEntities.mockClear();

      await wrapper.vm.onRequest({
        pagination: {
          page: 1,
          rowsPerPage: 10,
          sortBy: 'id',
          descending: false,
        },
      });

      expect(getEntities.mock.calls[0][2]).toEqual(
        expect.objectContaining({ sortBy: 'id', descending: false })
      );
    });
  });

  describe('Test function: loadData', () => {
    it('should retrieve data', async () => {
      wrapper.vm.items = [];
      wrapper.vm.pagination = {
        page: 1,
        rowsPerPage: 10,
        sortBy: null,
        descending: true,
      };
      wrapper.vm.isLoading = true;

      await wrapper.vm.loadData();

      expect(wrapper.vm.isLoading).toEqual(false);
      expect(wrapper.vm.items).toEqual([{ id: 1 }]);
      expect(mockNotify).not.toHaveBeenCalled();
      expect(wrapper.vm.pagination).toEqual({ convertedPagination: true });
    });

    it('should hand the current pagination over to the conversion', async () => {
      wrapper.vm.pagination = {
        page: 2,
        rowsPerPage: 10,
        sortBy: 'name',
        descending: false,
      };

      await wrapper.vm.loadData();

      expect(mockToQuasarPagination).toHaveBeenLastCalledWith(
        buildEntityPage(),
        {
          page: 2,
          rowsPerPage: 10,
          sortBy: 'name',
          descending: false,
        }
      );
    });

    it('should reset items on error and call Notify', async () => {
      getEntities.mockImplementation(() => Promise.reject());
      wrapper.vm.items = [{ id: 1 }];
      wrapper.vm.isLoading = true;

      await wrapper.vm.loadData();

      expect(wrapper.vm.isLoading).toEqual(false);
      expect(wrapper.vm.items).toEqual([]);
      expect(mockNotify).toHaveBeenCalledWith({
        type: 'negative',
        message: 'error',
      });
    });
  });

  describe('Test computed: detailPagePaths', () => {
    it('should map each loaded item to its details page path under the parent path', async () => {
      wrapper.vm.items = [{ id: '42' }, { id: '43' }];
      await wrapper.vm.$nextTick();

      expect(wrapper.vm.detailPagePaths.get('42')).toBe('/page/42');
      expect(wrapper.vm.detailPagePaths.get('43')).toBe('/page/43');
      expect(wrapper.vm.detailPagePaths.size).toBe(2);
    });

    it('should key the paths by the configured idKey', async () => {
      mockModuleOptions.idKey = 'code';
      wrapper.vm.items = [{ id: '42', code: 'abc' }];
      await wrapper.vm.$nextTick();

      expect(wrapper.vm.detailPagePaths.get('abc')).toBe('/page/abc');
      expect(wrapper.vm.detailPagePaths.has('42')).toBe(false);
    });

    it('should fill with the parameters of the current route', async () => {
      const { matched, params } = mockRoute;
      mockRoute.matched = [{ path: '/structures/:structureId/hierarchies' }];
      mockRoute.params = { structureId: 'a b' };
      const nestedWrapper = shallowMount(GenericTablePage, {
        global: { stubs: ['GenericEntityTable'] },
      });

      try {
        await flushPromises();
        nestedWrapper.vm.items = [{ id: '42' }];
        await nestedWrapper.vm.$nextTick();

        expect(nestedWrapper.vm.detailPagePaths.get('42')).toBe(
          '/structures/a%20b/hierarchies/42'
        );
      } finally {
        nestedWrapper.unmount();
        mockRoute.matched = matched;
        mockRoute.params = params;
      }
    });
  });

  describe('Test computed: creationRoute', () => {
    it('should keep a plain creation page path', () => {
      expect(wrapper.vm.creationRoute).toBe('/new');
    });

    it('should be undefined when no creation page path is configured', () => {
      mockModuleOptions.creationPagePath = undefined;
      const wrapperWithoutCreation = shallowMount(GenericTablePage, {
        global: { stubs: ['GenericEntityTable'] },
      });

      expect(wrapperWithoutCreation.vm.creationRoute).toBeUndefined();
      wrapperWithoutCreation.unmount();
    });

    it('should render the creation page path with the parameters of the route', async () => {
      mockModuleOptions.creationPagePath =
        '/structures/{{ params.structureId }}/hierarchies/new';
      mockRoute.params = { structureId: 'a/b' };
      const nestedWrapper = shallowMount(GenericTablePage, {
        global: { stubs: ['GenericEntityTable'] },
      });

      try {
        expect(nestedWrapper.vm.creationRoute).toBe(
          '/structures/a%2Fb/hierarchies/new'
        );
      } finally {
        nestedWrapper.unmount();
        mockRoute.params = {};
      }
    });
  });

  describe('Test function: onRequest', () => {
    it('should call loadData with valid pagination', async () => {
      vi.clearAllMocks();
      const paginationEvent = {
        pagination: {
          page: 2,
          rowsPerPage: 5,
          sortBy: 'name',
          descending: true,
        },
      };

      await wrapper.vm.onRequest(paginationEvent);

      expect(getEntities).toHaveBeenCalledTimes(1);
      expect(getEntities).toHaveBeenCalledWith(
        'test-instance-id',
        {},
        paginationEvent.pagination,
        mockApiEndpointContext
      );
      expect(mockToQuasarPagination).toHaveBeenCalledWith(
        buildEntityPage(),
        paginationEvent.pagination
      );
    });

    it('should send the date format when a date filter is active', async () => {
      vi.clearAllMocks();
      wrapper.vm.filters = [
        new MockLinPulsarFilter('createdAt', 'date', {}, [
          '2026/11/25 00:00:00_bt_2026/11/25 23:59:59',
        ]),
      ];
      const paginationEvent = {
        pagination: {
          page: 2,
          rowsPerPage: 5,
          sortBy: 'name',
          descending: true,
        },
      };

      await wrapper.vm.onRequest(paginationEvent);

      expect(getEntities).toHaveBeenCalledWith(
        'test-instance-id',
        {
          createdAt: '2026/11/25 00:00:00_bt_2026/11/25 23:59:59',
          dateFormat: 'yyyy/MM/dd HH:mm:ss',
        },
        paginationEvent.pagination,
        mockApiEndpointContext
      );
    });
  });

  describe('Test function: onFiltersChange', () => {
    it('should update filters, reset pagination, sync URL and reload data', async () => {
      vi.clearAllMocks();
      wrapper.vm.pagination = {
        page: 3,
        rowsPerPage: 10,
        sortBy: 'name',
        descending: true,
      };
      const newFilters = [
        new MockLinPulsarFilter('name', 'text', {}, ['paris']),
      ];

      await wrapper.vm.onFiltersChange(newFilters);

      expect(wrapper.vm.filters).toEqual(newFilters);
      expect(mockSetFiltersInUrl).toHaveBeenCalledWith(newFilters, []);
      expect(getEntities).toHaveBeenCalledWith(
        'test-instance-id',
        { name: 'paris' },
        expect.objectContaining({ page: 1 }),
        mockApiEndpointContext
      );
    });

    it('should send the date format when a date filter is applied', async () => {
      vi.clearAllMocks();
      const newFilters = [
        new MockLinPulsarFilter('createdAt', 'date', {}, [
          '2026/11/25 00:00:00_bt_2026/11/25 23:59:59',
        ]),
      ];

      await wrapper.vm.onFiltersChange(newFilters);

      expect(getEntities).toHaveBeenCalledWith(
        'test-instance-id',
        {
          createdAt: '2026/11/25 00:00:00_bt_2026/11/25 23:59:59',
          dateFormat: 'yyyy/MM/dd HH:mm:ss',
        },
        expect.objectContaining({ page: 1 }),
        mockApiEndpointContext
      );
    });

    it.each(['text', 'number', 'list', 'tree'])(
      'should not send the date format when only a %s filter is applied',
      async (type) => {
        vi.clearAllMocks();
        const newFilters = [new MockLinPulsarFilter('field', type, {}, ['1'])];

        await wrapper.vm.onFiltersChange(newFilters);

        expect(getEntities).toHaveBeenCalledWith(
          'test-instance-id',
          { field: '1' },
          expect.objectContaining({ page: 1 }),
          mockApiEndpointContext
        );
      }
    );

    it('should pass keepQueryParams to setFiltersInUrl when configured', async () => {
      mockModuleOptions.keepQueryParams = ['node'];
      wrapper = shallowMount(GenericTablePage, {
        global: { stubs: ['GenericEntityTable'] },
      });
      const newFilters = [
        new MockLinPulsarFilter('name', 'text', {}, ['paris']),
      ];

      await wrapper.vm.onFiltersChange(newFilters);

      expect(mockSetFiltersInUrl).toHaveBeenCalledWith(newFilters, ['node']);
    });
  });

  describe('Test filter definitions restoration', () => {
    const definition = {
      name: 'organizationalUnitId',
      type: 'tree',
      options: { url: '/organizational-units' },
      dynamicLabelOptions: { url: '/organizational-units?id={{ values }}' },
      values: [],
    };

    beforeEach(() => {
      mockModuleOptions.filters = [definition];
    });

    it('should rebuild the filters of the url from their definition', () => {
      wrapper = shallowMount(GenericTablePage, {
        global: { stubs: ['GenericEntityTable'] },
      });

      expect(mockGetFiltersFromUrl).toHaveBeenCalledWith([definition]);
    });

    it('should rebuild the filters of a favorite from their definition', () => {
      const fromString = vi.spyOn(LinPulsarFilterSet, 'fromString');

      wrapper = shallowMount(GenericTablePage, {
        global: { stubs: ['GenericEntityTable'] },
      });

      expect(wrapper.vm.favorites).toHaveLength(1);
      expect(fromString).toHaveBeenCalledWith('2', 'Test', 'name=value', [
        definition,
      ]);
    });
  });

  describe('Test function: toQueryFilter', () => {
    it('should build a query filter from the active filters', () => {
      wrapper.vm.filters = [
        new MockLinPulsarFilter('name', 'text', {}, ['paris', 'lyon']),
      ];

      expect(wrapper.vm.toQueryFilter()).toStrictEqual({
        name: 'paris|lyon',
      });
    });

    it('should join the values of the filters on the same field instead of keeping only the last one', () => {
      wrapper.vm.filters = [
        new MockLinPulsarFilter('role', 'list', {}, ['ADMIN']),
        new MockLinPulsarFilter('name', 'text', {}, ['paris']),
        new MockLinPulsarFilter('role', 'list', {}, ['AUDITOR', 'OWNER']),
      ];

      expect(wrapper.vm.toQueryFilter()).toStrictEqual({
        role: 'ADMIN|AUDITOR|OWNER',
        name: 'paris',
      });
    });

    it('should join the values of the tree filters on the same field', () => {
      wrapper.vm.filters = [
        new MockLinPulsarFilter('ou', 'tree', {}, ['1']),
        new MockLinPulsarFilter('ou', 'tree', {}, ['2']),
      ];

      expect(wrapper.vm.toQueryFilter()).toStrictEqual({ ou: '1|2' });
    });

    it('should repeat the values of the text, number and date filters on the same field', () => {
      wrapper.vm.filters = [
        new MockLinPulsarFilter('age', 'number', {}, ['gt_18']),
        new MockLinPulsarFilter('name', 'text', {}, ['sw_pa']),
        new MockLinPulsarFilter('age', 'number', {}, ['lt_65']),
        new MockLinPulsarFilter('name', 'text', {}, ['ew_is']),
        new MockLinPulsarFilter('createdAt', 'date', {}, ['gt_2026/01/01']),
        new MockLinPulsarFilter('createdAt', 'date', {}, ['lt_2026/12/31']),
        new MockLinPulsarFilter('age', 'number', {}, ['ne_30']),
      ];

      expect(wrapper.vm.toQueryFilter()).toStrictEqual({
        age: ['gt_18', 'lt_65', 'ne_30'],
        name: ['sw_pa', 'ew_is'],
        createdAt: ['gt_2026/01/01', 'lt_2026/12/31'],
        dateFormat: 'yyyy/MM/dd HH:mm:ss',
      });
    });

    it('should ignore a text filter without value when another filter on the same field has a value', () => {
      wrapper.vm.filters = [
        new MockLinPulsarFilter('name', 'text', {}, []),
        new MockLinPulsarFilter('name', 'text', {}, ['paris']),
        new MockLinPulsarFilter('name', 'text', {}, []),
      ];

      expect(wrapper.vm.toQueryFilter()).toStrictEqual({ name: 'paris' });
    });

    it('should ignore a filter without value when another filter on the same field has values', () => {
      wrapper.vm.filters = [
        new MockLinPulsarFilter('role', 'list', {}, []),
        new MockLinPulsarFilter('role', 'list', {}, ['ADMIN']),
        new MockLinPulsarFilter('role', 'list', {}, []),
      ];

      expect(wrapper.vm.toQueryFilter()).toStrictEqual({ role: 'ADMIN' });
    });

    it('should return an empty object when there are no active filters', () => {
      wrapper.vm.filters = [];

      expect(wrapper.vm.toQueryFilter()).toStrictEqual({});
    });

    it('should send the date format when a date filter is active', () => {
      wrapper.vm.filters = [
        new MockLinPulsarFilter('createdAt', 'date', {}, [
          '2026/11/25 00:00:00',
        ]),
      ];

      expect(wrapper.vm.toQueryFilter()).toStrictEqual({
        createdAt: '2026/11/25 00:00:00',
        dateFormat: 'yyyy/MM/dd HH:mm:ss',
      });
    });

    it('should send the date format along with the other active filters', () => {
      wrapper.vm.filters = [
        new MockLinPulsarFilter('name', 'text', {}, ['paris']),
        new MockLinPulsarFilter('createdAt', 'date', {}, [
          '2026/11/25 00:00:00',
        ]),
      ];

      expect(wrapper.vm.toQueryFilter()).toStrictEqual({
        name: 'paris',
        createdAt: '2026/11/25 00:00:00',
        dateFormat: 'yyyy/MM/dd HH:mm:ss',
      });
    });
  });

  describe('Test constant: filters', () => {
    it('should initialize filters from the URL using the configured filter definitions', () => {
      const urlFilters = [
        new MockLinPulsarFilter('name', 'text', {}, ['paris']),
      ];
      mockGetFiltersFromUrl.mockReturnValueOnce(urlFilters);
      mockModuleOptions.filters = [
        new MockLinPulsarFilter('name', 'text', {}, []),
      ];

      const localWrapper = shallowMount(GenericTablePage, {
        global: { stubs: ['GenericEntityTable'] },
      });

      expect(mockGetFiltersFromUrl).toHaveBeenCalledWith(
        mockModuleOptions.filters
      );
      expect(localWrapper.vm.filters).toEqual(urlFilters);
    });
  });

  describe('Test function: parseFavorite', () => {
    it('should return object for a valid favorite object', () => {
      const valid = {
        id: '1',
        label: 'Test',
        value: 'value',
      };

      expect(
        wrapper.vm.parseFavorite(
          '{ "id": "1", "label": "Test", "value": "value" }'
        )
      ).toEqual(valid);
    });

    it('should return null when object is invalid', () => {
      expect(wrapper.vm.parseFavorite('{!')).toBe(null);
      expect(wrapper.vm.parseFavorite('null')).toBe(null);
      expect(wrapper.vm.parseFavorite('{}')).toBe(null);
      expect(wrapper.vm.parseFavorite('{ "id "label": null": null }')).toBe(
        null
      );
      expect(wrapper.vm.parseFavorite('{ "id": null, "label": null }')).toBe(
        null
      );
      expect(
        wrapper.vm.parseFavorite('{ "id": null, "label": null, "value": null }')
      ).toBe(null);
      expect(
        wrapper.vm.parseFavorite('{ "id": "", "label": null, "value": null }')
      ).toBe(null);
      expect(
        wrapper.vm.parseFavorite('{ "id": "", "label": "Test", "value": null }')
      ).toBe(null);
      expect(
        wrapper.vm.parseFavorite('{ "id": "", "label": "", "value": "" }')
      ).toBe(null);
      expect(
        wrapper.vm.parseFavorite('{ "id": "1", "label": "", "value": "" }')
      ).toBe(null);
      expect(
        wrapper.vm.parseFavorite('{ "id": "", "label": "Test", "value": "" }')
      ).toBe(null);
    });
  });

  describe('Test computed: favorites', () => {
    it('should set the favorites', () => {
      expect(wrapper.vm.favorites).toEqual([
        LinPulsarFilterSet.fromString('2', 'Test', 'name=value'),
      ]);
    });
  });

  describe('Test function: openCreateFavoriteDialog', () => {
    it('should reject a blank favorite name through the form pattern', () => {
      wrapper.vm.openCreateFavoriteDialog();

      const { formFields } = uiEventSubject.next.mock.calls[0][0].data;
      const pattern = new RegExp(formFields[0].inputSettings.pattern);

      expect(pattern.test('   ')).toBe(false);
      expect(pattern.test(' fav ')).toBe(true);
    });

    it('should refuse the name of another favorite and keep the dialog open', () => {
      wrapper.vm.openCreateFavoriteDialog();
      const { onSubmit } = uiEventSubject.next.mock.calls[0][0].data;

      expect(() => onSubmit({ favoriteName: ' Test ' })).toThrow();

      expect(mockSaveUserPreference).not.toHaveBeenCalled();
      expect(mockNotify).toHaveBeenCalledWith({
        type: 'negative',
        message: 'CreateFavoriteDialog.duplicateName',
      });
    });
  });

  describe('Test function: openRenameFavoriteDialog', () => {
    const favorite = new LinPulsarFilterSet('2', 'Test', [
      new MockLinPulsarFilter('name', 'text', {}, ['lk_*Dev*']),
    ]);

    /**
     * Opens the rename dialog of a favorite and returns the emitted dialog data.
     * @param favoriteToRename - The favorite to rename, the shared one by default.
     * @returns The data of the form dialog event.
     */
    function openDialog(favoriteToRename = favorite) {
      wrapper.vm.openRenameFavoriteDialog(favoriteToRename);
      return uiEventSubject.next.mock.calls[0][0].data;
    }

    it('should reject a blank favorite name through the form pattern', () => {
      const { formFields } = openDialog();
      const pattern = new RegExp(formFields[0].inputSettings.pattern);

      expect(pattern.test('   ')).toBe(false);
      expect(pattern.test(' fav ')).toBe(true);
    });

    it('should keep the stored value of the favorite instead of the current filters', () => {
      wrapper.vm.filters = [
        new MockLinPulsarFilter('name', 'text', {}, ['lk_*Sup*']),
      ];
      const { onSubmit } = openDialog();

      onSubmit({ favoriteName: ' Renamed ' });

      expect(mockSaveUserPreference).toHaveBeenCalledWith(
        'ui.test-instance-id.favorites.2',
        JSON.stringify({
          id: '2',
          label: 'Renamed',
          value: 'name=value',
        })
      );
      expect(mockNotify).toHaveBeenCalledWith({
        type: 'positive',
        message: 'RenameFavoriteNotifyMessage',
      });
    });

    it('should keep the stored value of the favorite when no filter is applied', () => {
      wrapper.vm.filters = [];
      const { onSubmit } = openDialog();

      onSubmit({ favoriteName: 'Renamed' });

      expect(mockSaveUserPreference).toHaveBeenCalledWith(
        'ui.test-instance-id.favorites.2',
        JSON.stringify({
          id: '2',
          label: 'Renamed',
          value: 'name=value',
        })
      );
    });

    it('should allow renaming a favorite to its current name', () => {
      const { onSubmit } = openDialog();

      onSubmit({ favoriteName: 'Test' });

      expect(mockSaveUserPreference).toHaveBeenCalledTimes(1);
      expect(mockNotify).not.toHaveBeenCalledWith(
        expect.objectContaining({ type: 'negative' })
      );
    });

    it('should not save a favorite whose preference no longer exists', () => {
      const { onSubmit } = openDialog(new LinPulsarFilterSet('3', 'Gone', []));

      onSubmit({ favoriteName: 'Renamed' });

      expect(mockSaveUserPreference).not.toHaveBeenCalled();
      expect(mockNotify).not.toHaveBeenCalled();
    });

    it('should refuse the name of another favorite and keep the dialog open', () => {
      const { onSubmit } = openDialog(new LinPulsarFilterSet('3', 'Other', []));

      expect(() => onSubmit({ favoriteName: 'Test' })).toThrow();

      expect(mockSaveUserPreference).not.toHaveBeenCalled();
      expect(mockNotify).toHaveBeenCalledWith({
        type: 'negative',
        message: 'RenameFavoriteDialog.duplicateName',
      });
    });
  });

  describe('Test hook: onMounted', () => {
    it('should reload the items when a configured UI event is emitted', async () => {
      mockModuleOptions.reloadTableOn = ['rules:saved'];
      await flushPromises();
      getEntities.mockClear();

      const callback = mockSubscribe.mock.calls[0][0];
      callback({ key: 'rules:saved' });

      expect(getEntities).toHaveBeenCalledTimes(1);
    });

    it('should not reload the items for an unrelated UI event', async () => {
      mockModuleOptions.reloadTableOn = ['rules:saved'];
      await flushPromises();
      getEntities.mockClear();

      const callback = mockSubscribe.mock.calls[0][0];
      callback({ key: 'unrelated' });

      expect(getEntities).not.toHaveBeenCalled();
    });

    it('should not reload the items when no event key is configured', async () => {
      await flushPromises();
      getEntities.mockClear();

      const callback = mockSubscribe.mock.calls[0][0];
      callback({ key: 'rules:saved' });

      expect(getEntities).not.toHaveBeenCalled();
    });
  });

  describe('Test hook: onUnmounted', () => {
    it('should unsubscribe from the UI event bus', () => {
      wrapper.unmount();

      expect(mockSubscription.unsubscribe).toHaveBeenCalled();
    });
  });
  describe('Test ACL', () => {
    /**
     * Mounts the page with the given ACL in its options.
     * @param acl - The ACL of the page.
     * @param options - Options overriding the base ones.
     * @returns The mounted wrapper.
     */
    function mountWithAcl(acl, options = {}) {
      mockModuleOptions = { ...baseModuleOptions, ...options, acl };
      return shallowMount(GenericTablePage, {
        global: { stubs: ['GenericEntityTable'] },
      });
    }

    const row = { id: 'row-1' };

    it.each([
      ['no ACL', undefined, { create: true, see: true }],
      ['a refused rule', ['refused'], { create: false, see: false }],
      [
        'a default rule with an overridden type',
        { default: ['refused'], see: ['allowed'] },
        { create: false, see: true },
      ],
      [
        'an empty rule lifting the default for a type',
        { default: ['refused'], create: [] },
        { create: true, see: false },
      ],
    ])('should allow the actions with %s', (_, acl, expected) => {
      wrapper = mountWithAcl(acl);

      expect({
        create: wrapper.vm.isCreateAllowed,
        see: wrapper.vm.isSeeAllowed(row),
      }).toEqual(expected);
    });

    it('should evaluate the create ACL without entity and the see ACL with the row', () => {
      wrapper = mountWithAcl(['allowed']);

      expect(wrapper.vm.isCreateAllowed).toBe(true);
      expect(wrapper.vm.isSeeAllowed(row)).toBe(true);

      expect(mockIsActionAllowed).toHaveBeenCalledWith(
        ['allowed'],
        'create',
        {}
      );
      expect(mockIsActionAllowed).toHaveBeenCalledWith(['allowed'], 'see', row);
    });

    it('should key the see button state of the loaded items by their identifier, evaluated once per item', async () => {
      wrapper = mountWithAcl({ see: ['canSee'] });
      await flushPromises();
      mockIsActionAllowed.mockImplementation(
        (acl, type, entity) => !(type === 'see' && entity.id === 'row-2')
      );
      wrapper.vm.items = [{ id: 'row-1' }, { id: 'row-2' }];
      await wrapper.vm.$nextTick();
      mockIsActionAllowed.mockClear();

      expect(wrapper.vm.seeAllowedItems.get('row-1')).toBe(true);
      expect(wrapper.vm.seeAllowedItems.get('row-2')).toBe(false);
      expect(wrapper.vm.seeAllowedItems.size).toBe(2);
      expect(mockIsActionAllowed).toHaveBeenCalledTimes(2);
    });

    it('should hide the see button when it is disabled, even when allowed', () => {
      wrapper = mountWithAcl(['allowed'], { enableSeeButton: false });

      expect(wrapper.vm.isSeeAllowed(row)).toBe(false);
    });

    it.each([
      ['no ACL', undefined],
      ['an allowed rule', ['allowed']],
    ])(
      'should hide the create button without creation page path, with %s',
      (_, acl) => {
        wrapper = mountWithAcl(acl, { creationPagePath: undefined });

        expect(wrapper.vm.isCreateAllowed).toBe(false);
      }
    );
  });
});
