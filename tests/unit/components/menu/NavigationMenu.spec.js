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

import { shallowMount } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { reactive, ref } from 'vue';
import NavigationMenu from '../../../../src/components/menu/NavigationMenu.vue';

const mockRoute = reactive({ path: '/home' });

/**
 * Default ACL evaluation of the tests: the rules containing `refused` are refused.
 * @param acl - The evaluated rule.
 * @returns Whether the rule is allowed.
 */
const allowUnlessRefused = (acl) => !acl?.includes('refused');
const mockIsAllowed = vi.fn(allowUnlessRefused);

vi.mock('@linagora/lin-pulsar-core', () => ({
  useUiDesign: () => ({
    ui: vi.fn(() => ({})),
  }),
  useLinPulsarAcl: () => ({ isAllowed: mockIsAllowed }),
}));

vi.mock('vue-router', () => ({
  useRoute: () => mockRoute,
}));

vi.mock('vue-i18n', () => ({
  useI18n: () => ({ t: vi.fn() }),
}));

describe('Test component: NavigationMenu', () => {
  let wrapper;

  const mockItems = [
    { id: '1', labelKey: 'nav.home', path: '/home' },
    { id: '2', labelKey: 'nav.users', path: '/users' },
    { id: '3', labelKey: 'nav.settings', path: '/settings' },
  ];

  const defaultProps = {
    items: mockItems,
    uiNamespace: 'test-namespace',
  };

  beforeEach(() => {
    mockIsAllowed.mockImplementation(allowUnlessRefused);
    mockRoute.path = '/home';
    wrapper = shallowMount(NavigationMenu, {
      props: defaultProps,
      global: { stubs: { RouterLink: true } },
    });
  });

  describe('Test props: items', () => {
    it('should use provided value', async () => {
      expect(wrapper.vm.items).toEqual(mockItems);
    });

    it('should use updated value when prop changes', async () => {
      const newItems = [
        { id: '4', labelKey: 'nav.dashboard', path: '/dashboard' },
      ];
      wrapper.setProps({ items: newItems });

      await wrapper.vm.$nextTick();

      expect(wrapper.vm.items).toEqual(newItems);
    });
  });

  describe('Test watcher: route path', () => {
    it('should emit "update:activeItem" with the selected item on mount when route matches', () => {
      expect(wrapper.emitted('update:activeItem')).toBeTruthy();
      expect(wrapper.emitted('update:activeItem')[0]).toEqual([mockItems[0]]);
    });

    it('should emit "update:activeItem" when route changes to a matching path', async () => {
      mockRoute.path = '/users';

      await wrapper.vm.$nextTick();

      expect(wrapper.emitted('update:activeItem')).toBeTruthy();
      expect(wrapper.emitted('update:activeItem')[1]).toEqual([mockItems[1]]);
    });

    it('should not emit "update:activeItem" when route changes to a non-matching path', async () => {
      mockRoute.path = '/non-existent';

      await wrapper.vm.$nextTick();

      expect(wrapper.emitted('update:activeItem')[1]).toBeFalsy();
    });

    it('should emit "update:activeItem" with parent item when route is a sub-path', async () => {
      mockRoute.path = '/users/import';

      await wrapper.vm.$nextTick();

      expect(wrapper.emitted('update:activeItem')[1]).toEqual([mockItems[1]]);
    });

    it('should emit "update:activeItem" with parent item for deeply nested sub-paths', async () => {
      mockRoute.path = '/users/123/edit';

      await wrapper.vm.$nextTick();

      expect(wrapper.emitted('update:activeItem')[1]).toEqual([mockItems[1]]);
    });

    it('should match the longest prefix when paths overlap', async () => {
      const overlappingItems = [
        { id: '1', labelKey: 'nav.users', path: '/users' },
        { id: '2', labelKey: 'nav.userSettings', path: '/users/settings' },
      ];
      wrapper = shallowMount(NavigationMenu, {
        props: { items: overlappingItems, uiNamespace: 'test-namespace' },
        global: { stubs: { RouterLink: true } },
      });

      mockRoute.path = '/users/settings/profile';

      await wrapper.vm.$nextTick();

      const emitted = wrapper.emitted('update:activeItem');
      const lastEmission = emitted[emitted.length - 1];
      expect(lastEmission).toEqual([overlappingItems[1]]);
    });
  });

  describe('Test item option: activeRegex', () => {
    const mountWithItems = (items) =>
      shallowMount(NavigationMenu, {
        props: { items, uiNamespace: 'test-namespace' },
        global: { stubs: { RouterLink: true } },
      });

    const lastEmission = () => {
      const emitted = wrapper.emitted('update:activeItem');
      return emitted?.[emitted.length - 1];
    };

    it('should emit "update:activeItem" when the route matches the activeRegex outside of the item path', async () => {
      const items = [
        {
          id: '1',
          labelKey: 'nav.accounts',
          path: '/accounts',
          activeRegex: '^/(accounts|account-details)(?:/.*)?$',
        },
        { id: '2', labelKey: 'nav.groups', path: '/groups' },
      ];
      mockRoute.path = '/groups';
      wrapper = mountWithItems(items);

      mockRoute.path = '/account-details/123';
      await wrapper.vm.$nextTick();

      expect(lastEmission()).toEqual([items[0]]);
    });

    it('should keep prefix matching for items without activeRegex', async () => {
      const items = [
        {
          id: '1',
          labelKey: 'nav.users',
          path: '/users',
          activeRegex: '^/users$',
        },
        { id: '2', labelKey: 'nav.groups', path: '/groups' },
      ];
      wrapper = mountWithItems(items);

      mockRoute.path = '/groups/42/edit';
      await wrapper.vm.$nextTick();

      expect(lastEmission()).toEqual([items[1]]);
    });

    it('should select the item with the longest path when several items are active', async () => {
      const items = [
        {
          id: '1',
          labelKey: 'nav.users',
          path: '/users',
          activeRegex: '^/users(?:/.*)?$',
        },
        { id: '2', labelKey: 'nav.userSettings', path: '/users/settings' },
      ];
      wrapper = mountWithItems(items);

      mockRoute.path = '/users/settings/profile';
      await wrapper.vm.$nextTick();

      expect(lastEmission()).toEqual([items[1]]);
    });

    it('should report an invalid activeRegex and fall back to prefix matching', async () => {
      const consoleErrorSpy = vi
        .spyOn(console, 'error')
        .mockImplementation(() => undefined);
      const items = [
        {
          id: '1',
          labelKey: 'nav.users',
          path: '/users',
          activeRegex: '^/wrongRegex(',
        },
      ];
      wrapper = mountWithItems(items);

      mockRoute.path = '/users/import';
      await wrapper.vm.$nextTick();

      expect(lastEmission()).toEqual([items[0]]);
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        '[NavigationMenu] Invalid active regex for the item "1"',
        expect.any(SyntaxError)
      );

      consoleErrorSpy.mockRestore();
    });

    it('should not report an invalid activeRegex again when the ACL state of the user changes', async () => {
      const consoleErrorSpy = vi
        .spyOn(console, 'error')
        .mockImplementation(() => undefined);
      const isUsersAllowed = ref(true);
      mockIsAllowed.mockImplementation(
        (acl) => !acl?.includes('users') || isUsersAllowed.value
      );
      const items = [
        {
          id: '1',
          labelKey: 'nav.home',
          path: '/home',
          activeRegex: '^/wrongRegex(',
        },
        { id: '2', labelKey: 'nav.users', path: '/users', acl: ['users'] },
      ];
      wrapper = mountWithItems(items);
      expect(wrapper.vm.activeTabPath).toBe('/home');

      isUsersAllowed.value = false;
      await wrapper.vm.$nextTick();

      expect(wrapper.vm.visibleItems).toEqual([items[0]]);
      expect(wrapper.vm.activeTabPath).toBe('/home');
      expect(consoleErrorSpy).toHaveBeenCalledOnce();

      consoleErrorSpy.mockRestore();
    });
  });

  describe('Test ACL', () => {
    const aclItems = [
      { id: '1', labelKey: 'nav.users', path: '/users', acl: ['refused'] },
      { id: '2', labelKey: 'nav.groups', path: '/groups', acl: ['allowed'] },
      { id: '3', labelKey: 'nav.roles', path: '/roles' },
    ];

    const mountWithProps = (props) =>
      shallowMount(NavigationMenu, {
        props: { items: aclItems, uiNamespace: 'test-namespace', ...props },
        global: { stubs: { RouterLink: true } },
      });

    it('should display only the items whose ACL rule is allowed', () => {
      wrapper = mountWithProps();

      expect(wrapper.vm.visibleItems).toEqual([aclItems[1], aclItems[2]]);
      expect(mockIsAllowed).toHaveBeenCalledWith(['refused'], {});
      expect(mockIsAllowed).toHaveBeenCalledWith(undefined, {});
    });

    it('should build the design of the displayed items only', () => {
      wrapper = mountWithProps();

      expect(Object.keys(wrapper.vm.uiProps.routes)).toEqual(['2', '3']);
    });

    it('should not activate a refused item', async () => {
      mockRoute.path = '/groups';
      wrapper = mountWithProps();

      mockRoute.path = '/users';
      await wrapper.vm.$nextTick();

      expect(wrapper.vm.activeTabPath).toBeUndefined();
      expect(wrapper.emitted('update:activeItem')).toEqual([[aclItems[1]]]);
    });

    it('should display the items of updated props', async () => {
      wrapper = mountWithProps();

      await wrapper.setProps({ items: [aclItems[0]] });

      expect(wrapper.vm.visibleItems).toEqual([]);
      expect(wrapper.vm.uiProps.routes).toEqual({});
    });

    it('should be displayed without ACL rule', () => {
      wrapper = mountWithProps();

      expect(wrapper.vm.isAllowedByAcl).toBe(true);
    });

    it('should be displayed when its ACL rule is allowed, evaluated with its entity', () => {
      wrapper = mountWithProps({
        acl: ['allowed'],
        entity: { id: 'acl-entity' },
      });

      expect(wrapper.vm.isAllowedByAcl).toBe(true);
      expect(mockIsAllowed).toHaveBeenCalledWith(['allowed'], {
        id: 'acl-entity',
      });
    });

    it('should be hidden when its ACL rule is refused', () => {
      wrapper = mountWithProps({ acl: ['refused'] });

      expect(wrapper.vm.isAllowedByAcl).toBe(false);
    });
  });
});
