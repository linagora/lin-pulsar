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

import { getEntityById } from '@linagora/lin-pulsar-core';
import { flushPromises, shallowMount } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import GenericDetailsPage from '../../../src/pages/GenericDetailsPage.vue';

const mockRoute = {
  meta: {
    instanceId: 'test-instance-id',
  },
  params: {
    id: 'test-entity-id',
  },
  query: {
    groupId: 'group/1',
  },
};

const mockNotify = vi.fn();
const mockRouterPush = vi.fn();
const mockRouterBack = vi.fn();
const mockRouterHistoryState = { back: null };
const mockRenderString = vi.fn((value, context) =>
  value.replace('{{ entity.id }}', context.entity?.id ?? '')
);
const mockSubscription = { unsubscribe: vi.fn() };
const mockSubscribe = vi.fn(() => mockSubscription);
/**
 * Build the module options, fresh on every call so a test cannot leak state into the next one.
 * @returns The default module options of the page.
 */
function createModuleOptions() {
  return {
    sections: [
      { key: 'identity', fieldOrder: ['code', 'name'] },
      { key: 'audit', fieldOrder: ['createdBy'], showRemainingFields: true },
    ],
    editPath: '/page/{{ entity.id }}/edit',
    parentPath: '/page',
    reloadDetailsOn: ['form'],
  };
}

let mockModuleOptions = createModuleOptions();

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
  getEntityById: vi.fn(() => Promise.resolve({ id: 'test-entity-id' })),
  getModuleHostConfiguration: () => ({
    options: mockModuleOptions,
  }),
  useScopedI18n: () => ({
    t: vi.fn((v) => v),
    te: vi.fn(() => false),
  }),
  useNotify: () => ({
    Notify: mockNotify,
  }),
  useUiDesign: () => ({ ui: () => ({}) }),
  useNunjucks: () => ({
    renderString: mockRenderString,
  }),
  uiEventSubject: {
    subscribe: (callback) => mockSubscribe(callback),
  },
}));

vi.mock('vue-router', () => ({
  useRoute: () => mockRoute,
  useRouter: () => ({
    push: mockRouterPush,
    back: mockRouterBack,
    options: { history: { state: mockRouterHistoryState } },
  }),
}));

const mockApiEndpointContext = vi.hoisted(() => ({
  params: { parentId: 'parent-1' },
}));

vi.mock('../../../src/composables/useApiEndpointContext', () => ({
  useApiEndpointContext: () => ({ value: mockApiEndpointContext }),
}));

function mountPage() {
  return shallowMount(GenericDetailsPage, {
    global: {
      stubs: ['ButtonsCard', 'EntityDetailsCard'],
    },
  });
}

describe('Test component: GenericDetailsPage', () => {
  let wrapper;

  beforeEach(() => {
    vi.clearAllMocks();
    mockRouterHistoryState.back = null;
    mockModuleOptions = createModuleOptions();
    wrapper = mountPage();
  });

  describe('Test function: loadData', () => {
    it('should load the entity on mount and expose it', async () => {
      await flushPromises();

      expect(getEntityById).toHaveBeenCalledWith(
        'test-instance-id',
        'test-entity-id',
        mockApiEndpointContext
      );
      expect(wrapper.vm.entity).toEqual({ id: 'test-entity-id' });
      expect(wrapper.vm.isLoading).toBe(false);
    });

    it('should notify and navigate back on loading error', async () => {
      vi.mocked(getEntityById).mockRejectedValueOnce(new Error('boom'));

      await wrapper.vm.loadData();

      expect(mockNotify).toHaveBeenCalledWith({
        type: 'negative',
        message: 'error',
      });
      expect(mockRouterPush).toHaveBeenCalledWith('/page');
      expect(wrapper.vm.isLoading).toBe(false);
    });
  });

  describe('Test function: goBack', () => {
    it('should use the browser history when a previous entry exists', () => {
      mockRouterHistoryState.back = '/previous';

      wrapper.vm.goBack();

      expect(mockRouterBack).toHaveBeenCalled();
      expect(mockRouterPush).not.toHaveBeenCalled();
    });

    it('should navigate to the parent path rendered with the current entity state and the query string when there is no history entry', async () => {
      await flushPromises();

      wrapper.vm.goBack();

      expect(mockRenderString).toHaveBeenCalledWith('/page', {
        entity: { id: 'test-entity-id' },
        params: { id: 'test-entity-id' },
        query: { groupId: 'group%2F1' },
      });
      expect(mockRouterBack).not.toHaveBeenCalled();
      expect(mockRouterPush).toHaveBeenCalledWith('/page');
    });

    it('should support Nunjucks interpolation in the parent path', async () => {
      mockModuleOptions.parentPath = '/page/{{ entity.id }}';
      await flushPromises();

      wrapper.vm.goBack();

      expect(mockRouterPush).toHaveBeenCalledWith('/page/test-entity-id');
    });

    it('should resolve a parent path templated on the query string when the entity failed to load', async () => {
      vi.mocked(getEntityById).mockRejectedValueOnce(new Error('load error'));
      mockModuleOptions.parentPath = '/groups/{{ query.groupId }}/members';
      mockRenderString.mockReturnValueOnce('/groups/group-1/members');

      wrapper = mountPage();
      await flushPromises();

      expect(mockRenderString).toHaveBeenCalledWith(
        '/groups/{{ query.groupId }}/members',
        {
          entity: {},
          params: { id: 'test-entity-id' },
          query: { groupId: 'group%2F1' },
        }
      );
      expect(mockRouterPush).toHaveBeenCalledWith('/groups/group-1/members');
    });
  });

  describe('Test computed: editRoute', () => {
    it('should render the edit page path with the loaded entity and the query string', async () => {
      await flushPromises();

      expect(wrapper.vm.editRoute).toBe('/page/test-entity-id/edit');
      expect(mockRenderString).toHaveBeenCalledWith(
        '/page/{{ entity.id }}/edit',
        {
          entity: { id: 'test-entity-id' },
          params: { id: 'test-entity-id' },
          query: { groupId: 'group%2F1' },
        }
      );
    });

    it('should render the edit page path with an empty entity while the load is pending', () => {
      vi.mocked(getEntityById).mockReturnValueOnce(
        new Promise(() => undefined)
      );
      wrapper = mountPage();

      expect(wrapper.vm.editRoute).toBe('/page//edit');
    });

    it('should be undefined when no editPath is configured', () => {
      delete mockModuleOptions.editPath;
      wrapper = mountPage();

      expect(wrapper.vm.editRoute).toBeUndefined();
    });
  });

  describe('Test hook: onMounted', () => {
    it('should reload the entity when a configured UI event is emitted', async () => {
      await flushPromises();
      vi.mocked(getEntityById).mockClear();

      const callback = mockSubscribe.mock.calls[0][0];
      callback({ key: 'form' });

      expect(getEntityById).toHaveBeenCalledWith(
        'test-instance-id',
        'test-entity-id',
        mockApiEndpointContext
      );
    });

    it('should not reload the entity for an unrelated UI event', async () => {
      await flushPromises();
      vi.mocked(getEntityById).mockClear();

      const callback = mockSubscribe.mock.calls[0][0];
      callback({ key: 'unrelated' });

      expect(getEntityById).not.toHaveBeenCalled();
    });
  });

  describe('Test hook: onUnmounted', () => {
    it('should unsubscribe from the UI event bus', () => {
      wrapper.unmount();

      expect(mockSubscription.unsubscribe).toHaveBeenCalled();
    });

    it('should neither notify nor navigate when the load fails after the page is left', async () => {
      let rejectLoad;
      vi.mocked(getEntityById).mockReturnValueOnce(
        new Promise((_, reject) => {
          rejectLoad = reject;
        })
      );
      wrapper = mountPage();

      wrapper.unmount();
      rejectLoad(new Error('boom'));
      await flushPromises();

      expect(mockNotify).not.toHaveBeenCalled();
      expect(mockRouterPush).not.toHaveBeenCalled();
      expect(mockRouterBack).not.toHaveBeenCalled();
    });
  });

  describe('Test ACL', () => {
    /**
     * Mounts the page with the given ACL in its options, once its entity is loaded.
     * @param acl - The ACL of the page.
     * @returns The mounted wrapper.
     */
    async function mountWithAcl(acl) {
      mockModuleOptions = { ...createModuleOptions(), acl };
      const mounted = mountPage();
      await flushPromises();
      return mounted;
    }

    it.each([
      ['no ACL', undefined, { edit: true, actions: true }],
      ['a refused rule', ['refused'], { edit: false, actions: false }],
      [
        'a default rule with an overridden type',
        { default: ['refused'], actions: ['allowed'] },
        { edit: false, actions: true },
      ],
      [
        'an empty rule lifting the default for a type',
        { default: ['refused'], edit: [] },
        { edit: true, actions: false },
      ],
    ])('should allow the actions with %s', async (_, acl, expected) => {
      wrapper = await mountWithAcl(acl);

      expect({
        edit: wrapper.vm.isEditAllowed,
        actions: wrapper.vm.isActionsAllowed,
      }).toEqual(expected);
    });

    it('should evaluate the ACL with the loaded entity', async () => {
      wrapper = await mountWithAcl(['allowed']);

      expect(wrapper.vm.isEditAllowed).toBe(true);
      expect(mockIsActionAllowed).toHaveBeenCalledWith(['allowed'], 'edit', {
        id: 'test-entity-id',
      });
    });

    it('should hide the edit button and the actions while the entity is loading, even without ACL', () => {
      vi.mocked(getEntityById).mockReturnValueOnce(
        new Promise(() => undefined)
      );
      wrapper = mountPage();

      expect(wrapper.vm.isEditAllowed).toBe(false);
      expect(wrapper.vm.isActionsAllowed).toBe(false);
    });

    it('should not evaluate the ACL with an empty entity while the entity is loading', async () => {
      // The page mounted before each test may have evaluated its ACL once loaded.
      await flushPromises();
      mockIsActionAllowed.mockClear();
      mockModuleOptions = { ...createModuleOptions(), acl: ['allowed'] };
      vi.mocked(getEntityById).mockReturnValueOnce(
        new Promise(() => undefined)
      );
      wrapper = mountPage();

      expect(wrapper.vm.isEditAllowed).toBe(false);
      expect(wrapper.vm.isActionsAllowed).toBe(false);
      expect(mockIsActionAllowed).not.toHaveBeenCalled();
    });

    it('should hide the edit button without edit path, even when allowed', async () => {
      mockModuleOptions = {
        ...createModuleOptions(),
        editPath: undefined,
        acl: ['allowed'],
      };
      wrapper = mountPage();
      await flushPromises();

      expect(wrapper.vm.isEditAllowed).toBe(false);
    });
  });
});
