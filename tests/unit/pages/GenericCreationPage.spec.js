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

import { saveEntity } from '@linagora/lin-pulsar-core';
import { shallowMount } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import GenericCreationPage from '../../../src/pages/GenericCreationPage.vue';

const mockRoute = {
  meta: {
    instanceId: 'test-instance-id',
  },
  params: {
    structureId: 'structure/7',
  },
  query: {
    groupId: 'group-1',
  },
};

const UPDATE_ENTITY_EVENT_KEY = 'entity-updated';

const mockNotify = vi.fn();
const mockRouterPush = vi.fn();
const mockRenderString = vi.fn((template) => template);
const mockSubscription = { unsubscribe: vi.fn() };
const mockSubscribe = vi.fn(() => mockSubscription);
const mockIsAllowed = vi.fn((acl) => !acl?.includes('refused'));
const mockHasAllowedZoneEntries = vi.fn(() => false);

/**
 * Build the module options, fresh on every call so a test cannot leak state into the next one.
 * @returns The default module options of the page.
 */
function createModuleOptions() {
  return {
    idKey: 'id',
    parentPath: '/page',
    updateEntityOn: [UPDATE_ENTITY_EVENT_KEY],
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

/**
 * Add a section holding a `TextList` field to the module options, before the page is mounted.
 */
function addTextListSection() {
  mockModuleOptions.formSections.push({
    id: 'codes',
    fields: [{ name: 'codes', input: 'TextList' }],
  });
}

vi.mock('@linagora/lin-pulsar-core', async () => {
  const { getNestedValue, setNestedValue } = await vi.importActual(
    '@linagora/lin-pulsar-core'
  );
  return {
    getNestedValue,
    setNestedValue,
    LinPulsarZoneRenderer: {
      template: '<div />',
    },
    saveEntity: vi.fn(() =>
      Promise.resolve({
        id: 'created-entity-id',
      })
    ),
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
    useUiDesign: () => ({
      ui: () => ({}),
    }),
    useNunjucks: () => ({
      renderString: mockRenderString,
    }),
    uiEventSubject: {
      subscribe: (callback) => mockSubscribe(callback),
    },
    useLinPulsarAcl: () => ({ isAllowed: mockIsAllowed }),
    useLinPulsarZoneStore: () => ({
      hasAllowedZoneEntries: mockHasAllowedZoneEntries,
    }),
  };
});

vi.mock('vue-router', () => ({
  useRoute: () => mockRoute,
  useRouter: () => ({
    push: mockRouterPush,
  }),
}));

const mockApiEndpointContext = vi.hoisted(() => ({
  params: { parentId: 'parent-1' },
}));

vi.mock('../../../src/composables/useApiEndpointContext', () => ({
  useApiEndpointContext: () => ({ value: mockApiEndpointContext }),
}));

/**
 * Mount the page with every child component stubbed.
 * @returns The mounted wrapper.
 */
function mountPage() {
  return shallowMount(GenericCreationPage, {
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

describe('Test component: GenericCreationPage', () => {
  let wrapper;

  beforeEach(() => {
    vi.clearAllMocks();
    // Restores the implementations of the ACL mocks, which a test can override.
    mockIsAllowed.mockReset();
    mockHasAllowedZoneEntries.mockReset();
    mockModuleOptions = createModuleOptions();

    wrapper = mountPage();
  });

  describe('Test initialization', () => {
    it('should initialize an empty entity', () => {
      expect(wrapper.vm.entity).toEqual({});
      expect(wrapper.vm.isLoading).toBe(false);
    });

    it('should load creation page configuration', () => {
      expect(wrapper.vm.options).toEqual(mockModuleOptions);
    });

    it('should initialize the values of the fields of every form section in the entity', () => {
      addTextListSection();

      wrapper = mountPage();

      expect(wrapper.vm.entity).toEqual({ codes: [] });
    });

    it('should initialize the values of the fields in the entity set by a field', () => {
      addTextListSection();
      wrapper = mountPage();

      wrapper.vm.entity = { code: 'APP' };

      expect(wrapper.vm.entity).toEqual({ code: 'APP', codes: [] });
    });
  });

  describe('Test function: save', () => {
    it('should save entity and redirect to details page on success', async () => {
      wrapper.vm.entity = {
        code: 'APP',
        name: 'Application',
      };

      await wrapper.vm.save();

      expect(saveEntity).toHaveBeenCalledWith(
        'test-instance-id',
        { code: 'APP', name: 'Application' },
        mockApiEndpointContext
      );

      expect(mockNotify).toHaveBeenCalledWith({
        type: 'positive',
        message: 'success',
      });

      expect(mockRouterPush).toHaveBeenCalledWith('/page/created-entity-id');

      expect(wrapper.vm.isLoading).toBe(false);
    });

    it('should render the parent path with the submitted values merged with the backend response', async () => {
      wrapper.vm.entity = {
        parentId: 'parent-1',
        code: 'APP',
      };

      await wrapper.vm.save();

      expect(mockRenderString).toHaveBeenCalledWith('/page', {
        entity: {
          parentId: 'parent-1',
          code: 'APP',
          id: 'created-entity-id',
        },
        params: { structureId: 'structure%2F7' },
        query: { groupId: 'group-1' },
      });
    });

    it('should support Nunjucks interpolation in the post-save redirect', async () => {
      mockRenderString.mockReturnValueOnce('/groups/parent-1/members');
      wrapper.vm.entity = { parentId: 'parent-1' };

      await wrapper.vm.save();

      expect(mockRouterPush).toHaveBeenCalledWith(
        '/groups/parent-1/members/created-entity-id'
      );
    });

    it('should redirect to successPath instead of the details page when configured', async () => {
      mockModuleOptions.successPath = '/applications';
      wrapper = mountPage();
      wrapper.vm.entity = {
        code: 'APP',
      };

      await wrapper.vm.save();

      expect(mockRouterPush).toHaveBeenCalledWith('/applications');
    });

    it('should render successPath with the submitted values merged with the backend response', async () => {
      mockModuleOptions.successPath = '/groups/{{ entity.parentId }}';
      mockRenderString.mockReturnValueOnce('/groups/parent-1');
      wrapper = mountPage();
      wrapper.vm.entity = {
        parentId: 'parent-1',
        code: 'APP',
      };

      await wrapper.vm.save();

      expect(mockRenderString).toHaveBeenCalledWith(
        '/groups/{{ entity.parentId }}',
        {
          entity: {
            parentId: 'parent-1',
            code: 'APP',
            id: 'created-entity-id',
          },
          params: { structureId: 'structure%2F7' },
          query: { groupId: 'group-1' },
        }
      );

      expect(mockRouterPush).toHaveBeenCalledWith('/groups/parent-1');
    });

    it('should append the identifier returned by the backend, ignoring the one submitted in the form', async () => {
      wrapper.vm.entity = { id: 'typed-in-the-form', code: 'APP' };

      await wrapper.vm.save();

      expect(mockRouterPush).toHaveBeenCalledWith('/page/created-entity-id');
    });

    it('should append the identifier read from the merged context when the backend returns no body', async () => {
      vi.mocked(saveEntity).mockResolvedValueOnce({});
      wrapper.vm.entity = { id: 'typed-in-the-form', code: 'APP' };

      await wrapper.vm.save();

      expect(mockRouterPush).toHaveBeenCalledWith('/page/typed-in-the-form');
    });

    it('should push the rendered successPath as a string so its query survives', async () => {
      mockModuleOptions.successPath = '/applications?created=true#summary';
      wrapper = mountPage();

      await wrapper.vm.save();

      // vue-router only parses the query and the fragment when the location is a
      // string: an object `{ path }` keeps the path and silently drops the rest.
      expect(mockRouterPush).toHaveBeenCalledWith(
        '/applications?created=true#summary'
      );
    });

    it('should notify on save error', async () => {
      vi.mocked(saveEntity).mockRejectedValueOnce(new Error('creation error'));

      await wrapper.vm.save();

      expect(mockNotify).toHaveBeenCalledWith({
        type: 'negative',
        message: 'error',
      });

      expect(mockRouterPush).not.toHaveBeenCalled();
      expect(wrapper.vm.isLoading).toBe(false);
    });

    it('should set loading state while saving', async () => {
      let resolveSave;

      vi.mocked(saveEntity).mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveSave = resolve;
          })
      );

      const promise = wrapper.vm.save();

      expect(wrapper.vm.isLoading).toBe(true);

      resolveSave({
        id: 'created-entity-id',
      });

      await promise;

      expect(wrapper.vm.isLoading).toBe(false);
    });
  });

  describe('Test function: cancel', () => {
    it('should navigate to the parent path rendered with the current entity state and the query string', () => {
      wrapper.vm.entity = { code: 'APP' };

      wrapper.vm.cancel();

      expect(mockRenderString).toHaveBeenCalledWith('/page', {
        entity: { code: 'APP' },
        params: { structureId: 'structure%2F7' },
        query: { groupId: 'group-1' },
      });
      expect(mockRouterPush).toHaveBeenCalledWith('/page');
    });

    it('should support Nunjucks interpolation in the parent path', () => {
      mockRenderString.mockReturnValueOnce('/page/APP');
      wrapper.vm.entity = { code: 'APP' };

      wrapper.vm.cancel();

      expect(mockRouterPush).toHaveBeenCalledWith('/page/APP');
    });

    it('should resolve a parent path templated on the query string before the form is filled', () => {
      mockModuleOptions.parentPath = '/groups/{{ query.groupId }}/members';
      mockRenderString.mockReturnValueOnce('/groups/group-1/members');
      wrapper = mountPage();

      wrapper.vm.cancel();

      expect(mockRenderString).toHaveBeenCalledWith(
        '/groups/{{ query.groupId }}/members',
        {
          entity: {},
          params: { structureId: 'structure%2F7' },
          query: { groupId: 'group-1' },
        }
      );
      expect(mockRouterPush).toHaveBeenCalledWith('/groups/group-1/members');
    });
  });

  describe('Test hook: onMounted', () => {
    it('should subscribe to the UI event bus', () => {
      expect(mockSubscribe).toHaveBeenCalledTimes(1);
    });

    it('should merge the event data into the entity when a configured UI event is emitted', () => {
      wrapper.vm.entity = {
        code: 'APP',
      };

      const callback = mockSubscribe.mock.calls[0][0];

      callback({
        key: UPDATE_ENTITY_EVENT_KEY,
        data: {
          name: 'Application',
        },
      });

      expect(wrapper.vm.entity).toEqual({
        code: 'APP',
        name: 'Application',
      });
    });

    it('should initialize the values of the fields in the entity merged with the event data', () => {
      addTextListSection();
      wrapper = mountPage();
      wrapper.vm.entity = { code: 'APP' };

      const callback = mockSubscribe.mock.lastCall[0];

      callback({
        key: UPDATE_ENTITY_EVENT_KEY,
        data: { name: 'Application', codes: null },
      });

      expect(wrapper.vm.entity).toEqual({
        code: 'APP',
        name: 'Application',
        codes: [],
      });
    });

    it('should overwrite the already filled values with the event data', () => {
      wrapper.vm.entity = {
        code: 'APP',
        name: 'Application',
      };

      const callback = mockSubscribe.mock.calls[0][0];

      callback({
        key: UPDATE_ENTITY_EVENT_KEY,
        data: {
          name: 'Updated application',
        },
      });

      expect(wrapper.vm.entity).toEqual({
        code: 'APP',
        name: 'Updated application',
      });
    });

    it('should not update the entity for an unrelated UI event', () => {
      wrapper.vm.entity = {
        code: 'APP',
      };

      const callback = mockSubscribe.mock.calls[0][0];

      callback({
        key: 'unrelated',
        data: {
          name: 'Application',
        },
      });

      expect(wrapper.vm.entity).toEqual({
        code: 'APP',
      });
    });

    it('should not update the entity when the event data is not an object', () => {
      wrapper.vm.entity = {
        code: 'APP',
      };

      const callback = mockSubscribe.mock.calls[0][0];

      callback({
        key: UPDATE_ENTITY_EVENT_KEY,
        data: 'Application',
      });

      expect(wrapper.vm.entity).toEqual({
        code: 'APP',
      });
    });

    it('should not update the entity when the event data is an array', () => {
      wrapper.vm.entity = {
        code: 'APP',
      };

      const callback = mockSubscribe.mock.calls[0][0];

      callback({
        key: UPDATE_ENTITY_EVENT_KEY,
        data: ['Application'],
      });

      expect(wrapper.vm.entity).toEqual({
        code: 'APP',
      });
    });

    it('should not update the entity when the event data is null', () => {
      wrapper.vm.entity = {
        code: 'APP',
      };

      const callback = mockSubscribe.mock.calls[0][0];

      callback({
        key: UPDATE_ENTITY_EVENT_KEY,
        data: null,
      });

      expect(wrapper.vm.entity).toEqual({
        code: 'APP',
      });
    });

    it('should ignore any UI event when updateEntityOn is not configured', () => {
      mockModuleOptions.updateEntityOn = undefined;

      const wrapperWithoutOption = mountPage();

      wrapperWithoutOption.vm.entity = {
        code: 'APP',
      };

      const callback = mockSubscribe.mock.calls.at(-1)[0];

      callback({
        key: UPDATE_ENTITY_EVENT_KEY,
        data: {
          name: 'Application',
        },
      });

      expect(wrapperWithoutOption.vm.entity).toEqual({
        code: 'APP',
      });
    });
  });

  describe('Test hook: onUnmounted', () => {
    it('should unsubscribe from the UI event bus', () => {
      wrapper.unmount();

      expect(mockSubscription.unsubscribe).toHaveBeenCalled();
    });
  });

  describe('Test computed: displayedFormSections', () => {
    /**
     * Add a section whose fields are all refused by the ACL rule of their attribute, before the page is mounted.
     */
    function addRefusedSection() {
      mockModuleOptions.formSections.push({
        id: 'admin',
        fields: [
          { name: 'role', acl: ['refused'] },
          { name: 'level', acl: ['refused'] },
        ],
      });
    }

    it('should render the sections in their configured order when their fields are allowed', () => {
      mockModuleOptions.formSections.unshift({
        id: 'contact',
        fields: [{ name: 'email', acl: ['allowed'] }],
      });

      wrapper = mountPage();

      expect(wrapper.vm.displayedFormSections.map(({ id }) => id)).toEqual([
        'contact',
        'identity',
      ]);
    });

    it('should not render a section whose fields are all refused', () => {
      addRefusedSection();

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

    it.each(['prepend', 'append'])(
      'should render a section whose fields are all refused when its %s zone has an allowed entry for the entity',
      (location) => {
        addRefusedSection();
        mockHasAllowedZoneEntries.mockImplementation(
          (zone) =>
            zone === `test-instance-id.content.form-section-admin.${location}`
        );

        wrapper = mountPage();

        expect(wrapper.vm.displayedFormSections.map(({ id }) => id)).toEqual([
          'identity',
          'admin',
        ]);
        expect(mockHasAllowedZoneEntries).toHaveBeenCalledWith(
          `test-instance-id.content.form-section-admin.${location}`,
          wrapper.vm.entity
        );
      }
    );

    it('should evaluate the attribute ACL rules again when the entity changes', async () => {
      mockModuleOptions.formSections.push({
        id: 'admin',
        fields: [{ name: 'role', acl: ['refusedWithoutCode'] }],
      });
      mockIsAllowed.mockImplementation(
        (acl, entity) => !acl?.includes('refusedWithoutCode') || !!entity.code
      );

      wrapper = mountPage();

      expect(wrapper.vm.displayedFormSections.map(({ id }) => id)).toEqual([
        'identity',
      ]);
      wrapper.vm.entity = { code: 'APP' };
      expect(wrapper.vm.displayedFormSections.map(({ id }) => id)).toEqual([
        'identity',
        'admin',
      ]);
    });
  });
});
