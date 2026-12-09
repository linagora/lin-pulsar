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

import { getEntityById, updateEntity } from '@linagora/lin-pulsar-core';
import { flushPromises, shallowMount } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import GenericEditionPage from '../../../src/pages/GenericEditionPage.vue';

const mockRoute = {
  path: '/page/entity-123/edit',
  meta: {
    instanceId: 'test-instance-id',
  },
  params: {
    id: 'entity-123',
  },
  query: {
    groupId: 'group/1',
  },
};

const mockNotify = vi.fn();
const mockRouterPush = vi.fn();
const mockRouterReplace = vi.fn();
const mockIsAllowed = vi.fn((acl) => !acl?.includes('refused'));
let mockLandingRoute = '/landing';
const mockTranslateOrDefault = vi.fn((defaultValue) => defaultValue);
const mockRenderString = vi.fn((value, context) =>
  value
    .replace('{{ entity.id }}', context.entity?.id || '')
    .replace('{{ query.groupId }}', context.query?.groupId || '')
);

/**
 * Build the module options, fresh on every call so a test cannot leak state into the next one.
 * @returns The default module options of the page.
 */
function createModuleOptions() {
  return {
    idKey: 'id',
    parentPath: '/page/{{ entity.id }}',
    formSections: [
      {
        id: 'identity',
        fields: [
          {
            name: 'code',
          },
          {
            name: 'name',
          },
        ],
      },
    ],
  };
}

let mockModuleOptions = createModuleOptions();

const mockEntity = {
  id: 'entity-123',
  code: 'APP',
  name: 'Application',
};

vi.mock('@linagora/lin-pulsar-core', async () => {
  const { getNestedValue, setNestedValue } = await vi.importActual(
    '@linagora/lin-pulsar-core'
  );
  return {
    getNestedValue,
    setNestedValue,
    useLinPulsarAcl: () => ({
      isAllowed: mockIsAllowed,
      resolveRedirect: () => mockLandingRoute,
    }),
    LinPulsarZoneRenderer: {
      template: '<div />',
    },
    getEntityById: vi.fn(() => Promise.resolve(mockEntity)),
    updateEntity: vi.fn(() =>
      Promise.resolve({
        id: 'entity-123',
      })
    ),
    getModuleHostConfiguration: () => ({
      options: mockModuleOptions,
    }),
    useScopedI18n: () => ({
      t: vi.fn((v) => v),
      te: vi.fn(() => false),
      translateOrDefault: mockTranslateOrDefault,
    }),
    useNotify: () => ({
      Notify: mockNotify,
    }),
    useUiDesign: () => ({
      ui: () => ({}),
    }),
    useNunjucks: () => ({
      renderString: mockRenderString,
    }),
  };
});

vi.mock('vue-router', () => ({
  useRoute: () => mockRoute,
  useRouter: () => ({
    push: mockRouterPush,
    replace: mockRouterReplace,
    resolve: (to) => ({ path: to }),
  }),
}));

const mockApiEndpointContext = vi.hoisted(() => ({
  params: { parentId: 'parent-1' },
}));

vi.mock('../../../src/composables/useApiEndpointContext', () => ({
  useApiEndpointContext: () => ({ value: mockApiEndpointContext }),
}));

function mountPage() {
  return shallowMount(GenericEditionPage, {
    global: {
      stubs: [
        'ButtonsCard',
        'EntityAttributeField',
        'q-form',
        'q-card',
        'q-card-section',
      ],
    },
  });
}

describe('Test component: GenericEditionPage', () => {
  let wrapper;

  beforeEach(() => {
    vi.clearAllMocks();
    // Restores the implementation of the ACL mock, which a test can override.
    mockIsAllowed.mockReset();
    mockModuleOptions = createModuleOptions();
    mockLandingRoute = '/landing';

    wrapper = mountPage();
  });

  describe('Test initialization', () => {
    it('should load entity data on mount', async () => {
      await wrapper.vm.$nextTick();

      expect(wrapper.vm.entity).toEqual(mockEntity);
      expect(wrapper.vm.isLoading).toBe(false);
    });

    it('should load edition page configuration', () => {
      expect(wrapper.vm.options).toEqual(mockModuleOptions);
    });

    it('should extract entity id from route params', () => {
      expect(wrapper.vm.entityId).toBe('entity-123');
    });
  });

  describe('Test function: loadData', () => {
    it('should load entity data on mount', async () => {
      vi.clearAllMocks();

      await wrapper.vm.loadData();

      expect(getEntityById).toHaveBeenCalledWith(
        'test-instance-id',
        'entity-123',
        mockApiEndpointContext
      );
      expect(wrapper.vm.entity).toEqual(mockEntity);
      expect(wrapper.vm.isLoading).toBe(false);
    });

    it('should initialize the values of the fields of every form section in the loaded entity', async () => {
      mockModuleOptions.formSections.push({
        id: 'codes',
        fields: [{ name: 'codes', input: 'TextList' }],
      });
      wrapper = mountPage();

      await wrapper.vm.loadData();

      expect(wrapper.vm.entity).toEqual({ ...mockEntity, codes: [] });
    });

    it('should set loading state while loading data', async () => {
      vi.clearAllMocks();

      let resolveLoad;

      vi.mocked(getEntityById).mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveLoad = resolve;
          })
      );

      const promise = wrapper.vm.loadData();

      expect(wrapper.vm.isLoading).toBe(true);

      resolveLoad(mockEntity);

      await promise;

      expect(wrapper.vm.isLoading).toBe(false);
    });

    it('should notify on load error and navigate back', async () => {
      vi.mocked(getEntityById).mockRejectedValueOnce(new Error('load error'));

      await wrapper.vm.loadData();

      expect(mockNotify).toHaveBeenCalledWith({
        type: 'negative',
        message: 'error',
      });

      expect(mockRouterPush).toHaveBeenCalledWith('/page/entity-123');

      expect(wrapper.vm.isLoading).toBe(false);
    });

    it.each([404, 403])(
      'should display the denial, notify it and redirect to the landing route when the API answers %s',
      async (status) => {
        vi.mocked(getEntityById).mockRejectedValueOnce(
          Object.assign(new Error(`HTTP ${status}`), { response: { status } })
        );

        await wrapper.vm.loadData();

        expect(wrapper.vm.isAccessDenied).toBe(true);
        expect(wrapper.vm.isEditionDenied).toBe(false);
        expect(mockTranslateOrDefault).toHaveBeenCalledWith(
          'error',
          'notFoundOrAccessDenied'
        );
        expect(mockNotify).toHaveBeenCalledWith({
          type: 'negative',
          message: 'error',
        });
        expect(mockRouterReplace).toHaveBeenCalledWith('/landing');
        expect(mockRouterPush).not.toHaveBeenCalled();
        expect(wrapper.vm.isLoading).toBe(false);
      }
    );

    it('should stay on the page and display the denial when the landing route is the page itself', async () => {
      mockLandingRoute = mockRoute.path;
      vi.mocked(getEntityById).mockRejectedValueOnce(
        Object.assign(new Error('HTTP 404'), { response: { status: 404 } })
      );

      await wrapper.vm.loadData();

      expect(wrapper.vm.isAccessDenied).toBe(true);
      expect(mockRouterReplace).not.toHaveBeenCalled();
      expect(mockRouterPush).not.toHaveBeenCalled();
    });

    it('should notify a load error and navigate back on another HTTP error', async () => {
      vi.mocked(getEntityById).mockRejectedValueOnce(
        Object.assign(new Error('HTTP 500'), { response: { status: 500 } })
      );

      await wrapper.vm.loadData();

      expect(wrapper.vm.isAccessDenied).toBe(false);
      expect(mockNotify).toHaveBeenCalledWith({
        type: 'negative',
        message: 'error',
      });
      expect(mockRouterPush).toHaveBeenCalledWith('/page/entity-123');
      expect(mockRouterReplace).not.toHaveBeenCalled();
    });

    it('should neither notify nor navigate when the load fails after the page is left', async () => {
      let rejectLoad;
      vi.mocked(getEntityById).mockReturnValueOnce(
        new Promise((_, reject) => {
          rejectLoad = reject;
        })
      );
      const page = mountPage();
      vi.clearAllMocks();

      page.unmount();
      rejectLoad(new Error('load error'));
      await flushPromises();

      expect(mockNotify).not.toHaveBeenCalled();
      expect(mockRouterPush).not.toHaveBeenCalled();
    });
  });

  describe('Test function: loadData - acl rule', () => {
    beforeEach(async () => {
      await flushPromises();
      vi.clearAllMocks();
    });

    it('should display the denial instead of the form, notify and replace the page with the parent path rendered with the loaded entity when the acl rule is refused', async () => {
      mockModuleOptions.acl = ['refused'];
      wrapper = mountPage();
      await flushPromises();

      expect(mockIsAllowed).toHaveBeenCalledWith(['refused'], mockEntity);
      expect(wrapper.vm.entity).not.toEqual(mockEntity);
      expect(wrapper.vm.isEditionDenied).toBe(true);
      expect(wrapper.vm.editionDeniedMessage).toBe('error');
      expect(mockTranslateOrDefault).toHaveBeenCalledWith(
        'error',
        'editionDenied'
      );
      expect(mockNotify).toHaveBeenCalledWith({
        type: 'negative',
        message: 'error',
      });
      expect(mockRouterReplace).toHaveBeenCalledWith('/page/entity-123');
      expect(mockRouterPush).not.toHaveBeenCalled();
    });

    it('should refuse an acl option that is not an array, instead of reading it as no rule', async () => {
      const consoleError = vi
        .spyOn(console, 'error')
        .mockImplementation(() => {});
      mockModuleOptions.acl = { default: ['allowed'] };
      wrapper = mountPage();
      await flushPromises();

      expect(mockIsAllowed).not.toHaveBeenCalledWith(
        mockModuleOptions.acl,
        expect.anything()
      );
      expect(consoleError).toHaveBeenCalled();
      expect(wrapper.vm.entity).not.toEqual(mockEntity);
      expect(wrapper.vm.isEditionDenied).toBe(true);
      expect(mockRouterReplace).toHaveBeenCalledWith('/page/entity-123');
      consoleError.mockRestore();
    });

    it('should let an error thrown by the acl rule propagate instead of notifying a load error', async () => {
      const aclError = new Error('ACL function failed');
      mockIsAllowed.mockImplementationOnce(() => {
        throw aclError;
      });

      await expect(wrapper.vm.loadData()).rejects.toBe(aclError);

      expect(mockNotify).not.toHaveBeenCalled();
      expect(mockRouterPush).not.toHaveBeenCalled();
      expect(mockRouterReplace).not.toHaveBeenCalled();
      expect(wrapper.vm.isLoading).toBe(false);
    });

    it('should edit the entity when the acl rule is allowed', async () => {
      mockModuleOptions.acl = ['allowed'];
      wrapper = mountPage();
      await flushPromises();

      expect(wrapper.vm.entity).toEqual(mockEntity);
      expect(wrapper.vm.isEditionDenied).toBe(false);
      expect(mockRouterReplace).not.toHaveBeenCalled();
    });

    it('should neither evaluate the acl rule nor redirect when the page was left during the load', async () => {
      mockModuleOptions.acl = ['refused'];
      let resolveLoad;
      vi.mocked(getEntityById).mockReturnValueOnce(
        new Promise((resolve) => {
          resolveLoad = resolve;
        })
      );
      wrapper = mountPage();

      wrapper.unmount();
      resolveLoad(mockEntity);
      await flushPromises();

      expect(mockIsAllowed).not.toHaveBeenCalledWith(
        ['refused'],
        expect.anything()
      );
      expect(mockNotify).not.toHaveBeenCalled();
      expect(mockRouterReplace).not.toHaveBeenCalled();
    });
  });

  describe('Test function: save', () => {
    it('should update entity and redirect to parent page on success', async () => {
      wrapper.vm.entity = {
        id: 'entity-123',
        code: 'APP-UPDATED',
        name: 'Application Updated',
      };

      await wrapper.vm.save();

      expect(updateEntity).toHaveBeenCalledWith(
        'test-instance-id',
        'entity-123',
        {
          id: 'entity-123',
          code: 'APP-UPDATED',
          name: 'Application Updated',
        },
        mockApiEndpointContext
      );

      expect(mockNotify).toHaveBeenCalledWith({
        type: 'positive',
        message: 'success',
      });

      expect(mockRouterPush).toHaveBeenCalledWith('/page/entity-123');

      expect(wrapper.vm.isLoading).toBe(false);
    });

    it('should notify on save error', async () => {
      vi.clearAllMocks();

      vi.mocked(updateEntity).mockRejectedValueOnce(new Error('update error'));

      await wrapper.vm.save();

      expect(mockNotify).toHaveBeenCalledWith({
        type: 'negative',
        message: 'error',
      });

      expect(mockRouterPush).not.toHaveBeenCalled();
      expect(wrapper.vm.isLoading).toBe(false);
    });

    it('should set loading state while saving', async () => {
      vi.clearAllMocks();

      let resolveSave;

      vi.mocked(updateEntity).mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveSave = resolve;
          })
      );

      const promise = wrapper.vm.save();

      expect(wrapper.vm.isLoading).toBe(true);

      resolveSave({
        id: 'entity-123',
      });

      await promise;

      expect(wrapper.vm.isLoading).toBe(false);
    });
  });

  describe('Test function: goBack', () => {
    it('should navigate to the parent path', () => {
      wrapper.vm.goBack();

      expect(mockRouterPush).toHaveBeenCalledWith('/page/entity-123');
    });

    it('should render the parent path with the entity state and the query string', async () => {
      await flushPromises();

      wrapper.vm.goBack();

      expect(mockRenderString).toHaveBeenCalledWith('/page/{{ entity.id }}', {
        entity: mockEntity,
        params: { id: 'entity-123' },
        query: { groupId: 'group%2F1' },
      });
    });

    it('should resolve a parent path templated on the query string when the entity failed to load', async () => {
      vi.mocked(getEntityById).mockRejectedValueOnce(new Error('load error'));
      mockModuleOptions.parentPath = '/groups/{{ query.groupId }}/members';

      wrapper = mountPage();
      await flushPromises();
      wrapper.vm.goBack();

      expect(mockRouterPush).toHaveBeenCalledWith('/groups/group%2F1/members');
    });
  });

  describe('Test computed: displayedFormSections', () => {
    it('should not render a section whose fields are all refused', () => {
      mockModuleOptions.formSections.push({
        id: 'admin',
        fields: [
          { name: 'role', acl: ['refused'] },
          { name: 'level', acl: ['refused'] },
        ],
      });

      wrapper = mountPage();

      expect(wrapper.vm.displayedFormSections.map(({ id }) => id)).toEqual([
        'identity',
      ]);
    });

    it('should render a section holding at least one allowed field', () => {
      mockModuleOptions.formSections.push({
        id: 'admin',
        fields: [{ name: 'role', acl: ['refused'] }, { name: 'level' }],
      });

      wrapper = mountPage();

      expect(wrapper.vm.displayedFormSections.map(({ id }) => id)).toEqual([
        'identity',
        'admin',
      ]);
    });

    it('should render a section without fields', () => {
      mockModuleOptions.formSections.push({ id: 'empty', fields: [] });

      wrapper = mountPage();

      expect(wrapper.vm.displayedFormSections.map(({ id }) => id)).toEqual([
        'identity',
        'empty',
      ]);
    });

    it('should evaluate the attribute ACL rules with the loaded entity', async () => {
      mockModuleOptions.formSections.push({
        id: 'admin',
        fields: [{ name: 'role', acl: ['refusedWithoutId'] }],
      });
      mockIsAllowed.mockImplementation(
        (acl, entity) => !acl?.includes('refusedWithoutId') || !!entity.id
      );

      wrapper = mountPage();

      expect(wrapper.vm.displayedFormSections.map(({ id }) => id)).toEqual([
        'identity',
      ]);
      await flushPromises();
      expect(wrapper.vm.displayedFormSections.map(({ id }) => id)).toEqual([
        'identity',
        'admin',
      ]);
      expect(mockIsAllowed).toHaveBeenCalledWith(
        ['refusedWithoutId'],
        mockEntity
      );
    });
  });
});
