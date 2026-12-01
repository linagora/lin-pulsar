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

import { Avatar } from '@dicebear/core';
import { flushPromises, shallowMount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isProxy, reactive } from 'vue';
import EntityProfilePanel from '../../../../src/components/panel/EntityProfilePanel.vue';

const mockRoute = {
  params: {
    structureId: 'structure/7',
  },
  query: {
    groupId: 'group-1',
  },
};

const {
  mockRender,
  mockUi,
  mockUseScopedI18n,
  mockUiEventNext,
  mockUiEventSubscribe,
  mockLoadDiceBearStyle,
} = vi.hoisted(() => {
  const t = vi.fn((key) => key);
  const te = vi.fn(() => false);
  const translateOrDefault = vi.fn((defaultValue) => defaultValue);
  const mockRender = vi.fn((template) => template);

  return {
    mockRender,
    mockUi: vi.fn(() => ({})),
    mockUseScopedI18n: vi.fn(() => ({ t, te, translateOrDefault })),
    mockUiEventNext: vi.fn(),
    mockUiEventSubscribe: vi.fn(() => ({ unsubscribe: vi.fn() })),
    mockLoadDiceBearStyle: vi.fn(async () => ({})),
  };
});

vi.mock('vue-router', () => ({
  useRoute: () => mockRoute,
}));

vi.mock('@dicebear/core', () => ({
  // Must use `function` (not arrow) so `new Avatar(...)` returns this object.
  Avatar: vi.fn().mockImplementation(function (_style, opts) {
    return { toDataUri: () => `data:image/svg+xml;base64,MOCK_${opts.seed}` };
  }),
}));

vi.mock('../../../../src/services/diceBearLoaderService', () => ({
  loadDiceBearStyle: mockLoadDiceBearStyle,
}));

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
  useNunjucks: () => ({ renderString: mockRender }),
  uiEventSubject: { next: mockUiEventNext, subscribe: mockUiEventSubscribe },
  useScopedI18n: mockUseScopedI18n,
  useUiDesign: () => ({ ui: mockUi }),
}));

describe('Test component: EntityProfilePanel', () => {
  let wrapper;

  const defaultProps = {
    uiNamespace: 'test-namespace',
    i18nScope: 'test-scope',
    parentPath: '/users',
    formFields: [{ name: 'email' }],
    updateEndpoint: 'api/users/{{ entity.id }}',
    updateBody: { email: '{{ entity.email }}' },
  };

  function createWrapper(props = {}) {
    return shallowMount(EntityProfilePanel, {
      props: { ...defaultProps, ...props },
      global: {
        stubs: [
          'ButtonsCard',
          'ConfirmDialogButton',
          'EntityDetailsCard',
          'MenuButton',
          'FormDialogButton',
          'StatusBadge',
          'LinPulsarZoneRenderer',
          'QCard',
          'QCardSection',
          'QImg',
          'QBtn',
        ],
      },
    });
  }

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));
    mockRender.mockImplementation((template) => template);
    wrapper = createWrapper();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('Test props: entity', () => {
    it('should use default value', () => {
      expect(wrapper.vm.entity).toEqual({});
    });

    it('should use provided value', async () => {
      const entity = { id: '1', displayName: 'John Doe' };

      await wrapper.setProps({ entity });

      expect(wrapper.vm.entity).toEqual(entity);
    });
  });

  describe('Test props: isLoading', () => {
    it('should use default value', () => {
      expect(wrapper.vm.isLoading).toBe(false);
    });

    it('should use provided value', async () => {
      await wrapper.setProps({ isLoading: true });

      expect(wrapper.vm.isLoading).toBe(true);
    });
  });

  describe('Test props: enableNavigation', () => {
    it('should use default value', () => {
      expect(wrapper.vm.enableNavigation).toBe(true);
    });

    it('should use provided value', async () => {
      await wrapper.setProps({ enableNavigation: false });

      expect(wrapper.vm.enableNavigation).toBe(false);
    });
  });

  describe('Test props: enableAvatar', () => {
    it('should use default value', () => {
      expect(wrapper.vm.enableAvatar).toBe(true);
    });

    it('should use provided value', async () => {
      await wrapper.setProps({ enableAvatar: false });

      expect(wrapper.vm.enableAvatar).toBe(false);
    });
  });

  describe('Test props: enableTitles', () => {
    it('should use default value', () => {
      expect(wrapper.vm.enableTitles).toBe(true);
    });

    it('should use provided value', async () => {
      await wrapper.setProps({ enableTitles: false });

      expect(wrapper.vm.enableTitles).toBe(false);
    });
  });

  describe('Test props: formFields', () => {
    it('should use default value', () => {
      const w = createWrapper({ formFields: undefined });

      expect(w.vm.formFields).toEqual([]);
    });

    it('should use provided value', async () => {
      const formFields = [{ name: 'displayName' }];

      await wrapper.setProps({ formFields });

      expect(wrapper.vm.formFields).toEqual(formFields);
    });
  });

  describe('Test props: updateEndpoint', () => {
    it('should use default value', () => {
      const w = createWrapper({ updateEndpoint: undefined });

      expect(w.vm.updateEndpoint).toBeUndefined();
    });

    it('should use provided value', async () => {
      await wrapper.setProps({ updateEndpoint: 'api/groups/{{ entity.id }}' });

      expect(wrapper.vm.updateEndpoint).toBe('api/groups/{{ entity.id }}');
    });
  });

  describe('Test props: updateBody', () => {
    it('should use default value', () => {
      const w = createWrapper({ updateBody: undefined });

      expect(w.vm.updateBody).toBeUndefined();
    });

    it('should use provided value', async () => {
      const updateBody = { displayName: '{{ entity.displayName }}' };

      await wrapper.setProps({ updateBody });

      expect(wrapper.vm.updateBody).toEqual(updateBody);
    });
  });

  describe('Test props: extraUpdateBodyTypes', () => {
    it('should use default value', () => {
      expect(wrapper.vm.extraUpdateBodyTypes).toBeUndefined();
    });

    it('should use provided value', async () => {
      const extraUpdateBodyTypes = { 'entity.parentId': 'Long' };

      await wrapper.setProps({ extraUpdateBodyTypes });

      expect(wrapper.vm.extraUpdateBodyTypes).toEqual(extraUpdateBodyTypes);
    });
  });

  describe('Test computed: localUiNamespace', () => {
    it('should build the namespace from uiNamespace', () => {
      expect(wrapper.vm.localUiNamespace).toBe(
        'test-namespace.entity-profile-panel'
      );
    });

    it('should use instanceId as prefix when uiNamespace is empty', () => {
      const w = createWrapper({ uiNamespace: '', instanceId: 'my-instance' });

      expect(w.vm.localUiNamespace).toBe('my-instance.entity-profile-panel');
    });

    it('should fall back to the bare namespace when neither uiNamespace nor instanceId is provided', () => {
      const w = createWrapper({ uiNamespace: '' });

      expect(w.vm.localUiNamespace).toBe('entity-profile-panel');
    });

    it('should recompute when uiNamespace changes', async () => {
      await wrapper.setProps({ uiNamespace: 'new-namespace' });

      expect(wrapper.vm.localUiNamespace).toBe(
        'new-namespace.entity-profile-panel'
      );
    });
  });

  describe('Test computed: localI18nScope', () => {
    it('should build the scope from i18nScope', () => {
      expect(wrapper.vm.localI18nScope).toBe('test-scope.EntityProfilePanel');
    });

    it('should use instanceId as prefix when i18nScope is not provided', () => {
      const w = createWrapper({
        i18nScope: undefined,
        instanceId: 'my-instance',
      });

      expect(w.vm.localI18nScope).toBe('my-instance.EntityProfilePanel');
    });

    it('should fall back to the bare scope when neither i18nScope nor instanceId is provided', () => {
      const w = createWrapper({ i18nScope: undefined });

      expect(w.vm.localI18nScope).toBe('EntityProfilePanel');
    });

    it('should recompute when i18nScope changes', async () => {
      await wrapper.setProps({ i18nScope: 'new-scope' });

      expect(wrapper.vm.localI18nScope).toBe('new-scope.EntityProfilePanel');
    });
  });

  describe('Test computed: uiProps', () => {
    const localUiNamespace = 'test-namespace.entity-profile-panel';

    it('should call ui with the local namespace for q-card', () => {
      expect(mockUi).toHaveBeenCalledWith(localUiNamespace, 'q-card');
    });

    it('should call ui with the back-button namespace for q-btn', () => {
      expect(mockUi).toHaveBeenCalledWith(
        `${localUiNamespace}.navigation.buttons-card.back-button`,
        'q-btn'
      );
    });

    it('should call ui with the local namespace for q-img (avatar image)', () => {
      expect(mockUi).toHaveBeenCalledWith(localUiNamespace, 'q-img');
    });

    it('should call ui with the local namespace for q-icon (avatar fallback icon)', () => {
      expect(mockUi).toHaveBeenCalledWith(localUiNamespace, 'q-icon');
    });

    it('should expose the ui props of every styled element', () => {
      expect(Object.keys(wrapper.vm.uiProps)).toEqual([
        'card',
        'backButton',
        'image',
        'avatarIcon',
        'navigationSection',
        'avatarSection',
        'titlesSection',
        'actionsSection',
        'detailsSection',
      ]);
    });

    it('should recompute when uiNamespace changes', async () => {
      await wrapper.setProps({ uiNamespace: 'new-namespace' });

      expect(mockUi).toHaveBeenCalledWith(
        'new-namespace.entity-profile-panel',
        'q-card'
      );
    });
  });

  describe('Test props: avatarOptions', () => {
    it('should not set avatarSrc when avatarOptions is not provided', () => {
      expect(wrapper.vm.avatarSrc).toBeUndefined();
    });

    it('should not generate an avatar when enableAvatar is false even if avatarOptions is set', async () => {
      const w = createWrapper({
        enableAvatar: false,
        entity: { uid: 'john' },
        avatarOptions: { seed: ['{{ entity.uid }}'], style: 'adventurer' },
      });

      await flushPromises();

      expect(mockLoadDiceBearStyle).not.toHaveBeenCalled();
      expect(Avatar).not.toHaveBeenCalled();
      expect(w.vm.avatarSrc).toBeUndefined();
    });

    it('should generate a data URI when avatarOptions is provided', async () => {
      const w = createWrapper({
        entity: { uid: 'john' },
        avatarOptions: {
          seed: ['{{ entity.uid }}'],
          style: 'adventurer',
        },
      });

      await flushPromises();

      expect(w.vm.avatarSrc).toMatch(/^data:image\/svg\+xml/);
    });

    it('should render seed templates with the entity context', async () => {
      const entity = { uid: 'john' };
      createWrapper({
        entity,
        avatarOptions: {
          seed: ['{{ entity.uid }}'],
          style: 'adventurer',
        },
      });

      await flushPromises();

      expect(mockRender).toHaveBeenCalledWith('{{ entity.uid }}', { entity });
    });

    it('should join multiple seed templates into a single seed string', async () => {
      const entity = { givenName: 'John', sn: 'Doe' };
      const w = createWrapper({
        entity,
        avatarOptions: {
          seed: ['{{ entity.givenName }}', ' ', '{{ entity.sn }}'],
          style: 'adventurer',
        },
      });

      await flushPromises();

      expect(w.vm.avatarSrc).toBe(
        'data:image/svg+xml;base64,MOCK_{{ entity.givenName }} {{ entity.sn }}'
      );
    });

    it('should pass plain style options to DiceBear when avatarOptions is reactive', async () => {
      createWrapper({
        entity: { uid: 'john' },
        avatarOptions: reactive({
          seed: ['{{ entity.uid }}'],
          style: 'adventurer',
          styleOptions: { animationVariant: ['fast', 'medium'] },
        }),
      });

      await flushPromises();

      expect(Avatar).toHaveBeenCalledOnce();
      const [, options] = Avatar.mock.lastCall;
      expect(isProxy(options.animationVariant)).toBe(false);
      expect(() => structuredClone(options)).not.toThrow();
      expect(options).toEqual({
        animationVariant: ['fast', 'medium'],
        seed: '{{ entity.uid }}',
      });
    });

    it('should set avatarSrc to undefined when the loader rejects', async () => {
      mockLoadDiceBearStyle.mockRejectedValueOnce(new Error('Network error'));

      const w = createWrapper({
        entity: { uid: 'john' },
        avatarOptions: {
          seed: ['{{ entity.uid }}'],
          style: 'adventurer',
        },
      });

      await flushPromises();

      expect(w.vm.avatarSrc).toBeUndefined();
      expect(Avatar).not.toHaveBeenCalled();
    });

    it('should forward styleOptions to the Avatar constructor', async () => {
      const styleOptions = { backgroundColor: ['b6e3f4'], radius: 50 };
      createWrapper({
        entity: { uid: 'john' },
        avatarOptions: {
          seed: ['{{ entity.uid }}'],
          style: 'adventurer',
          styleOptions,
        },
      });

      await flushPromises();

      expect(Avatar).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining(styleOptions)
      );
    });

    it('should set avatarSrc to undefined when the style is unknown', async () => {
      mockLoadDiceBearStyle.mockRejectedValueOnce(
        new Error('Unknown DiceBear style: nonexistent')
      );

      const w = createWrapper({
        entity: { uid: 'john' },
        avatarOptions: {
          seed: ['{{ entity.uid }}'],
          style: 'nonexistent',
        },
      });

      await flushPromises();

      expect(w.vm.avatarSrc).toBeUndefined();
    });

    it('should set avatarSrc to undefined when avatarOptions is removed', async () => {
      const w = createWrapper({
        entity: { uid: 'john' },
        avatarOptions: {
          seed: ['{{ entity.uid }}'],
          style: 'adventurer',
        },
      });
      await flushPromises();
      expect(w.vm.avatarSrc).toBeDefined();

      await w.setProps({ avatarOptions: undefined });
      await flushPromises();

      expect(w.vm.avatarSrc).toBeUndefined();
    });

    it('should not set avatarSrc and not call Avatar when unmounted before the loader resolves', async () => {
      const w = createWrapper({
        entity: { uid: 'john' },
        avatarOptions: {
          seed: ['{{ entity.uid }}'],
          style: 'adventurer',
        },
      });

      // Unmount synchronously: onCleanup fires immediately, cancelled becomes true.
      // loadDiceBearStyle has not resolved yet, so the watchEffect continuation
      // will hit `if (cancelled) return` once flushPromises drains the queue.
      w.unmount();
      await flushPromises();

      expect(Avatar).not.toHaveBeenCalled();
    });

    it('should not set avatarSrc when unmounted while loadDiceBearStyle resolves immediately (cache-hit path)', async () => {
      mockLoadDiceBearStyle.mockResolvedValueOnce({});

      const w = createWrapper({
        entity: { uid: 'john' },
        avatarOptions: { seed: ['{{ entity.uid }}'], style: 'adventurer' },
      });

      w.unmount();
      await flushPromises();

      expect(Avatar).not.toHaveBeenCalled();
    });

    it('should call loadDiceBearStyle and regenerate the avatar when the entity changes', async () => {
      const w = createWrapper({
        entity: { uid: 'john' },
        avatarOptions: { seed: ['{{ entity.uid }}'], style: 'adventurer' },
      });
      await flushPromises();
      expect(mockLoadDiceBearStyle).toHaveBeenCalledTimes(1);
      expect(Avatar).toHaveBeenCalledTimes(1);

      await w.setProps({ entity: { uid: 'jane' } });
      await flushPromises();

      expect(mockLoadDiceBearStyle).toHaveBeenCalledTimes(2);
      expect(Avatar).toHaveBeenCalledTimes(2);
    });

    it('should not overwrite avatarSrc with a stale result when the entity changes before loadDiceBearStyle resolves', async () => {
      let resolveFirst;
      mockLoadDiceBearStyle.mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveFirst = resolve;
          })
      );

      const w = createWrapper({
        entity: { uid: 'john' },
        avatarOptions: { seed: ['{{ entity.uid }}'], style: 'adventurer' },
      });
      // Run #1 is in-flight — loadDiceBearStyle has not resolved yet.

      await w.setProps({ entity: { uid: 'jane' } });
      // Changing entity cancels run #1 (onCleanup sets cancelled = true) and starts run #2.
      // Run #2 uses the default mock impl which resolves immediately.
      await flushPromises();
      // Run #2 completed — Avatar called once, avatarSrc is set.
      expect(Avatar).toHaveBeenCalledTimes(1);

      // Resolve the stale run #1 — it checks cancelled and must bail out.
      resolveFirst({});
      await flushPromises();

      expect(Avatar).toHaveBeenCalledTimes(1);
    });
  });

  describe('Test props: avatarLocation', () => {
    const avatarOptions = { seed: ['{{ entity.uid }}'], style: 'adventurer' };

    it('should not set avatarLocationSrc when avatarLocation is not provided', () => {
      expect(wrapper.vm.avatarLocationSrc).toBeUndefined();
    });

    it('should not set avatarLocationSrc when enableAvatar is false', () => {
      const w = createWrapper({
        enableAvatar: false,
        entity: { id: '1' },
        avatarLocation: '/avatars/{{ entity.id }}.png',
      });

      expect(w.vm.avatarLocationSrc).toBeUndefined();
    });

    it('should not set avatarLocationSrc while the entity is not resolved', () => {
      const w = createWrapper({
        avatarLocation: '/avatars/{{ entity.id }}.png',
      });

      expect(w.vm.isEntityResolved).toBe(false);
      expect(w.vm.avatarLocationSrc).toBeUndefined();
      expect(mockRender).not.toHaveBeenCalledWith(
        '/avatars/{{ entity.id }}.png',
        expect.anything()
      );
    });

    it('should render avatarLocation with the entity and a version query parameter', () => {
      const entity = { id: '1' };
      mockRender.mockImplementation((template, context) =>
        template.replace('{{ entity.id }}', context.entity.id)
      );
      const w = createWrapper({
        entity,
        avatarLocation: '/avatars/{{ entity.id }}.png',
      });

      expect(mockRender).toHaveBeenCalledWith('/avatars/{{ entity.id }}.png', {
        entity,
      });
      expect(w.vm.avatarLocationSrc).toBe('/avatars/1.png?v=1767225600000');
      expect(w.vm.avatarSrc).toBe('/avatars/1.png?v=1767225600000');
    });

    it('should append the version with an ampersand when the location already has a query string', () => {
      const w = createWrapper({
        entity: { id: '1' },
        avatarLocation: '/avatars/1.png?size=small',
      });

      expect(w.vm.avatarLocationSrc).toBe(
        '/avatars/1.png?size=small&v=1767225600000'
      );
    });

    it('should use the current time as initial version, so a cached image is not displayed', () => {
      vi.setSystemTime(new Date('2026-01-02T00:00:00Z'));
      const w = createWrapper({
        entity: { id: '1' },
        avatarLocation: '/avatars/1.png',
      });

      expect(w.vm.avatarLocationSrc).toBe('/avatars/1.png?v=1767312000000');
    });

    it('should display the stored image rather than the DiceBear avatar when both are available', async () => {
      const w = createWrapper({
        entity: { uid: 'john' },
        avatarOptions,
        avatarLocation: '/avatars/john.png',
      });

      await flushPromises();

      expect(w.vm.diceBearSrc).toMatch(/^data:image\/svg\+xml/);
      expect(w.vm.isStoredAvatarDisplayed).toBe(true);
      expect(w.vm.avatarSrc).toBe('/avatars/john.png?v=1767225600000');
    });

    it('should fall back to the DiceBear avatar when the stored image fails to load', async () => {
      const w = createWrapper({
        entity: { uid: 'john' },
        avatarOptions,
        avatarLocation: '/avatars/john.png',
      });
      await flushPromises();

      w.vm.onAvatarError();
      await w.vm.$nextTick();

      expect(w.vm.isStoredAvatarDisplayed).toBe(false);
      expect(w.vm.avatarSrc).toMatch(/^data:image\/svg\+xml/);
    });

    it('should leave avatarSrc undefined when the stored image fails and no avatarOptions is set', async () => {
      const w = createWrapper({
        entity: { uid: 'john' },
        avatarLocation: '/avatars/john.png',
      });

      w.vm.onAvatarError();
      await w.vm.$nextTick();

      expect(w.vm.avatarSrc).toBeUndefined();
    });

    it('should retry the stored image when the location changes after a failure', async () => {
      mockRender.mockImplementation((template, context) =>
        template.replace('{{ entity.id }}', context.entity.id)
      );
      const w = createWrapper({
        entity: { id: '1' },
        avatarLocation: '/avatars/{{ entity.id }}.png',
      });
      w.vm.onAvatarError();
      await w.vm.$nextTick();
      expect(w.vm.avatarSrc).toBeUndefined();

      await w.setProps({ entity: { id: '2' } });

      expect(w.vm.avatarSrc).toBe('/avatars/2.png?v=1767225600000');
    });
  });

  describe('Test event bus: avatar updated', () => {
    it('should subscribe on mount and unsubscribe on unmount', () => {
      const subscription = { unsubscribe: vi.fn() };
      mockUiEventSubscribe.mockReturnValueOnce(subscription);
      const w = createWrapper();

      expect(mockUiEventSubscribe).toHaveBeenLastCalledWith(
        expect.any(Function)
      );

      w.unmount();

      expect(subscription.unsubscribe).toHaveBeenCalled();
    });

    it('should expose the avatar updated key to the image actions', () => {
      expect(wrapper.vm.avatarUpdatedEvent).toBe(
        'test-namespace.entity-profile-panel.avatar-updated'
      );
    });

    it('should refresh the avatar when the avatar updated key is published', async () => {
      const w = createWrapper({
        entity: { id: '1' },
        avatarLocation: '/avatars/john.png',
      });
      const callback = mockUiEventSubscribe.mock.calls.at(-1)[0];
      vi.setSystemTime(new Date('2026-01-02T00:00:00Z'));

      callback({ key: 'test-namespace.entity-profile-panel.avatar-updated' });
      await w.vm.$nextTick();

      expect(w.vm.avatarSrc).toBe('/avatars/john.png?v=1767312000000');
    });

    it('should ignore other keys', async () => {
      const w = createWrapper({
        entity: { id: '1' },
        avatarLocation: '/avatars/john.png',
      });
      const callback = mockUiEventSubscribe.mock.calls.at(-1)[0];
      vi.setSystemTime(new Date('2026-01-02T00:00:00Z'));

      callback({ key: 'other-event' });
      await w.vm.$nextTick();

      expect(w.vm.avatarSrc).toBe('/avatars/john.png?v=1767225600000');
    });
  });

  describe('Test function: refreshAvatar', () => {
    it('should bump the version query parameter and retry the stored image', async () => {
      const w = createWrapper({
        entity: { id: '1' },
        avatarLocation: '/avatars/john.png',
      });
      w.vm.onAvatarError();
      await w.vm.$nextTick();
      expect(w.vm.avatarSrc).toBeUndefined();
      vi.setSystemTime(new Date('2026-01-02T00:00:00Z'));

      w.vm.refreshAvatar();
      await w.vm.$nextTick();

      expect(w.vm.avatarSrc).toBe('/avatars/john.png?v=1767312000000');
    });
  });

  describe('Test computed: avatarMenuItems', () => {
    it('should only list the edit row while the DiceBear avatar is displayed', () => {
      expect(wrapper.vm.isStoredAvatarDisplayed).toBe(false);
      expect(wrapper.vm.avatarMenuItems).toEqual(['editImage']);
    });

    it('should list both rows while the stored image is displayed', () => {
      const w = createWrapper({
        entity: { id: '1' },
        avatarLocation: '/avatars/1.png',
      });

      expect(w.vm.avatarMenuItems).toEqual(['editImage', 'deleteImage']);
    });

    it('should drop the delete row when the stored image fails to load', async () => {
      const w = createWrapper({
        entity: { id: '1' },
        avatarLocation: '/avatars/1.png',
      });

      w.vm.onAvatarError();
      await w.vm.$nextTick();

      expect(w.vm.avatarMenuItems).toEqual(['editImage']);
    });
  });

  describe('Test computed: importFormFields', () => {
    it('should build a single required file field from importOptions', () => {
      const w = createWrapper({
        importOptions: {
          enabled: true,
          maxFileSize: 2,
          allowedExtensions: ['png'],
          endpoints: { upload: '/upload', delete: '/delete' },
        },
      });

      expect(w.vm.importFormFields).toEqual([
        {
          name: 'file',
          type: 'File',
          input: 'File',
          required: true,
          hasValidations: false,
          inputSettings: { maxFileSize: 2, allowedExtensions: ['png'] },
        },
      ]);
    });

    it('should leave the validation settings undefined when importOptions is not provided', () => {
      expect(wrapper.vm.importFormFields[0].inputSettings).toEqual({
        maxFileSize: undefined,
        allowedExtensions: undefined,
      });
    });
  });

  describe('Test details card', () => {
    it('should give its instance to the details card, for the zone of its header actions', () => {
      wrapper = shallowMount(EntityProfilePanel, {
        props: { ...defaultProps, instanceId: 'users-instance' },
        global: {
          stubs: ['EntityDetailsCard', 'LinPulsarZoneRenderer'],
          renderStubDefaultSlot: true,
        },
      });

      expect(
        wrapper.findComponent({ name: 'EntityDetailsCard' }).props('instanceId')
      ).toBe('users-instance');
    });
  });

  describe('Test computed: zoneNames', () => {
    it('should build every zone name from the local ui namespace', () => {
      expect(wrapper.vm.zoneNames).toEqual({
        prependNavigation:
          'test-namespace.entity-profile-panel.navigation.prepend',
        appendNavigation:
          'test-namespace.entity-profile-panel.navigation.append',
        beforeHeader: 'test-namespace.entity-profile-panel.header.before',
        afterHeader: 'test-namespace.entity-profile-panel.header.after',
        prependActions: 'test-namespace.entity-profile-panel.actions.prepend',
        appendActions: 'test-namespace.entity-profile-panel.actions.append',
        beforeDetails: 'test-namespace.entity-profile-panel.details.before',
        afterDetails: 'test-namespace.entity-profile-panel.details.after',
        footer: 'test-namespace.entity-profile-panel.footer',
      });
    });

    it('should recompute when uiNamespace changes', async () => {
      await wrapper.setProps({ uiNamespace: 'new-namespace' });

      expect(wrapper.vm.zoneNames.footer).toBe(
        'new-namespace.entity-profile-panel.footer'
      );
    });
  });

  describe('Test computed: computedI18nScopes', () => {
    it('should build the scope of each buttons card and of the zones it hosts', () => {
      expect(wrapper.vm.computedI18nScopes).toEqual({
        navigation: 'test-scope.EntityProfilePanel.navigation',
        navigationZones: 'test-scope.EntityProfilePanel.navigation.ButtonsCard',
        actions: 'test-scope.EntityProfilePanel.actions',
        actionsZones: 'test-scope.EntityProfilePanel.actions.ButtonsCard',
        editButton:
          'test-scope.EntityProfilePanel.actions.ButtonsCard.editButton',
        avatar: 'test-scope.EntityProfilePanel.avatar',
        editImageButton:
          'test-scope.EntityProfilePanel.avatar.MenuButton.editImageButton',
        deleteImageButton:
          'test-scope.EntityProfilePanel.avatar.MenuButton.deleteImageButton',
      });
    });

    it('should recompute when i18nScope changes', async () => {
      await wrapper.setProps({ i18nScope: 'new-scope' });

      expect(wrapper.vm.computedI18nScopes.actionsZones).toBe(
        'new-scope.EntityProfilePanel.actions.ButtonsCard'
      );
    });
  });

  describe('Test computed: computedUiNamespaces', () => {
    it('should build the namespace of each buttons card and of the zones it hosts', () => {
      expect(wrapper.vm.computedUiNamespaces).toEqual({
        navigation: 'test-namespace.entity-profile-panel.navigation',
        navigationZones:
          'test-namespace.entity-profile-panel.navigation.buttons-card',
        actions: 'test-namespace.entity-profile-panel.actions',
        actionsZones:
          'test-namespace.entity-profile-panel.actions.buttons-card',
        editButton:
          'test-namespace.entity-profile-panel.actions.buttons-card.edit-button',
        avatar: 'test-namespace.entity-profile-panel.avatar',
        editImageButton:
          'test-namespace.entity-profile-panel.avatar.menu-button.edit-image-button',
        deleteImageButton:
          'test-namespace.entity-profile-panel.avatar.menu-button.delete-image-button',
      });
    });

    it('should recompute when uiNamespace changes', async () => {
      await wrapper.setProps({ uiNamespace: 'new-namespace' });

      expect(wrapper.vm.computedUiNamespaces.actionsZones).toBe(
        'new-namespace.entity-profile-panel.actions.buttons-card'
      );
    });
  });

  describe('Test computed: backRoute', () => {
    it('should render parentPath as a Nunjucks template with the entity, the route params and the query string as context', () => {
      expect(wrapper.vm.backRoute).toBe('/users');
      expect(mockRender).toHaveBeenCalledWith('/users', {
        entity: {},
        params: { structureId: 'structure%2F7' },
        query: { groupId: 'group-1' },
      });
    });

    it('should pass the current entity to the render context', async () => {
      const entity = { id: '42' };
      await wrapper.setProps({ entity });

      expect(wrapper.vm.backRoute).toBe('/users');
      expect(mockRender).toHaveBeenCalledWith('/users', {
        entity,
        params: { structureId: 'structure%2F7' },
        query: { groupId: 'group-1' },
      });
    });

    it('should resolve a parentPath templated on the query string without any entity', async () => {
      const parentPath = '/groups/{{ query.groupId }}/members';
      mockRender.mockImplementationOnce((template, context) =>
        template.replace('{{ query.groupId }}', context.query?.groupId ?? '')
      );
      await wrapper.setProps({ parentPath });

      expect(wrapper.vm.backRoute).toBe('/groups/group-1/members');
      expect(mockRender).toHaveBeenCalledWith(parentPath, {
        entity: {},
        params: { structureId: 'structure%2F7' },
        query: { groupId: 'group-1' },
      });
    });

    it('should follow the updated parentPath', async () => {
      await wrapper.setProps({ parentPath: '/groups' });

      expect(wrapper.vm.backRoute).toBe('/groups');
    });

    it('should be undefined when no parentPath is set', async () => {
      await wrapper.setProps({ parentPath: undefined });

      expect(wrapper.vm.backRoute).toBeUndefined();
    });
  });

  describe('Test function: onSubmitted', () => {
    it('should not emit update:entity when data is null', () => {
      wrapper.vm.onSubmitted(null);

      expect(wrapper.emitted('update:entity')).toBeUndefined();
      expect(mockUiEventNext).not.toHaveBeenCalled();
    });

    it('should not emit update:entity when data is undefined', () => {
      wrapper.vm.onSubmitted(undefined);

      expect(wrapper.emitted('update:entity')).toBeUndefined();
      expect(mockUiEventNext).not.toHaveBeenCalled();
    });

    it('should not emit update:entity when data is an empty string', () => {
      wrapper.vm.onSubmitted('');

      expect(wrapper.emitted('update:entity')).toBeUndefined();
      expect(mockUiEventNext).not.toHaveBeenCalled();
    });

    it('should not emit update:entity when data is a non-empty string', () => {
      wrapper.vm.onSubmitted('<html>502 Bad Gateway</html>');

      expect(wrapper.emitted('update:entity')).toBeUndefined();
    });

    it('should not emit update:entity when data is an array', () => {
      wrapper.vm.onSubmitted([{ id: '1' }]);

      expect(wrapper.emitted('update:entity')).toBeUndefined();
    });

    it('should emit update:entity with the response data', () => {
      const data = { id: '1', email: 'jane.doe@example.com' };

      wrapper.vm.onSubmitted(data);

      expect(wrapper.emitted('update:entity')).toEqual([[data]]);
    });

    it('should publish the emitOnUpdate event when configured', () => {
      const data = { id: '1' };
      const w = createWrapper({ emitOnUpdate: 'reload-user' });

      w.vm.onSubmitted(data);

      expect(mockUiEventNext).toHaveBeenCalledWith({
        key: 'reload-user',
        data,
      });
    });

    it('should publish the emitOnUpdate event when data is not an object', () => {
      const w = createWrapper({ emitOnUpdate: 'reload-user' });

      w.vm.onSubmitted('<html>502 Bad Gateway</html>');

      expect(w.emitted('update:entity')).toBeUndefined();
      expect(mockUiEventNext).toHaveBeenCalledWith({
        key: 'reload-user',
        data: '<html>502 Bad Gateway</html>',
      });
    });

    it('should publish the emitOnUpdate event when data is empty', () => {
      const w = createWrapper({ emitOnUpdate: 'reload-user' });

      w.vm.onSubmitted(undefined);

      expect(w.emitted('update:entity')).toBeUndefined();
      expect(mockUiEventNext).toHaveBeenCalledWith({
        key: 'reload-user',
        data: undefined,
      });
    });

    it('should not publish any event when emitOnUpdate is not configured', () => {
      wrapper.vm.onSubmitted({ id: '1' });

      expect(mockUiEventNext).not.toHaveBeenCalled();
    });
  });
  describe('Test ACL', () => {
    const importOptions = {
      enabled: true,
      endpoints: { upload: '/avatars', delete: '/avatars' },
    };

    it.each([
      ['no ACL', undefined, { update: true, avatar: true }],
      ['a refused rule', ['refused'], { update: false, avatar: false }],
      [
        'a default rule with an overridden type',
        { default: ['refused'], avatar: ['allowed'] },
        { update: false, avatar: true },
      ],
      [
        'an empty rule lifting the default for a type',
        { default: ['refused'], update: [] },
        { update: true, avatar: false },
      ],
    ])('should allow the actions with %s', (_, acl, expected) => {
      wrapper = createWrapper({ acl, importOptions, entity: { id: '1' } });

      expect({
        update: wrapper.vm.isUpdateAllowed,
        avatar: wrapper.vm.isAvatarAllowed,
      }).toEqual(expected);
    });

    it('should evaluate the ACL with the entity of the panel', () => {
      const entity = { id: '1', email: 'john@example.com' };
      wrapper = createWrapper({ acl: ['allowed'], entity });

      expect(wrapper.vm.isUpdateAllowed).toBe(true);
      expect(mockIsActionAllowed).toHaveBeenCalledWith(
        ['allowed'],
        'update',
        entity
      );
    });

    it('should hide the actions while the entity is not loaded, then display them once it is', async () => {
      wrapper = createWrapper({ importOptions, entity: {} });

      expect(wrapper.vm.isUpdateAllowed).toBe(false);
      expect(wrapper.vm.isAvatarAllowed).toBe(false);
      expect(mockIsActionAllowed).not.toHaveBeenCalled();

      await wrapper.setProps({ entity: { id: '1' } });

      expect(wrapper.vm.isUpdateAllowed).toBe(true);
      expect(wrapper.vm.isAvatarAllowed).toBe(true);
    });

    it('should hide the actions without update endpoint nor enabled import, even when allowed', () => {
      wrapper = createWrapper({
        acl: ['allowed'],
        updateEndpoint: undefined,
        importOptions: { ...importOptions, enabled: false },
      });

      expect(wrapper.vm.isUpdateAllowed).toBe(false);
      expect(wrapper.vm.isAvatarAllowed).toBe(false);
    });
  });
});
