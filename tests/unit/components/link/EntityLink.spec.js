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
import EntityLink from '../../../../src/components/link/EntityLink.vue';

const mockT = vi.fn((key) => key);

const mockIsAllowed = vi.fn((acl) => !acl?.includes('refused'));

vi.mock('@linagora/lin-pulsar-core', () => ({
  useLinPulsarAcl: () => ({ isAllowed: mockIsAllowed }),
  getNestedValue: (obj, path) =>
    path.split('.').reduce((acc, key) => acc?.[key], obj),
  useScopedI18n: () => ({
    t: mockT,
  }),
  useNunjucks: () => ({
    renderString(value, context) {
      return value.replace(
        /\{\{ entity\.(\w+) \}\}/g,
        (_, key) => context.entity?.[key] ?? ''
      );
    },
  }),
}));

describe('Test component: EntityLink', () => {
  let wrapper;

  const defaultProps = {
    uiNamespace: 'test-namespace',
    i18nScope: 'test-scope',
    instanceId: 'test-instance',
    entity: { id: '123', firstname: 'John', lastname: 'Doe' },
    to: '/accounts/{{ entity.id }}',
  };

  /**
   * Mounts the component with the default props merged with the given overrides.
   * @param props - Props overriding the default ones.
   * @returns The mounted wrapper.
   */
  function mountComponent(props = {}) {
    return shallowMount(EntityLink, {
      props: { ...defaultProps, ...props },
      global: { stubs: { RouterLink: true } },
    });
  }

  beforeEach(() => {
    vi.clearAllMocks();
    wrapper = mountComponent();
  });

  describe('Test computed: localI18nScope', () => {
    it('should append .EntityLink to the provided i18nScope', () => {
      expect(wrapper.vm.localI18nScope).toBe('test-scope.EntityLink');
    });

    it('should fall back to the instanceId when no i18nScope is provided', () => {
      wrapper = mountComponent({ i18nScope: undefined });

      expect(wrapper.vm.localI18nScope).toBe('test-instance.EntityLink');
    });

    it('should use the component name alone when neither i18nScope nor instanceId is provided', () => {
      wrapper = mountComponent({ i18nScope: undefined, instanceId: undefined });

      expect(wrapper.vm.localI18nScope).toBe('EntityLink');
    });
  });

  describe('Test computed: targetRoute', () => {
    it('should render the destination with the entity', () => {
      expect(wrapper.vm.targetRoute).toBe('/accounts/123');
    });

    it('should keep a destination without template as is', () => {
      wrapper = mountComponent({ to: '/accounts/import' });

      expect(wrapper.vm.targetRoute).toBe('/accounts/import');
    });

    it('should follow the entity updates', async () => {
      await wrapper.setProps({ entity: { id: '456' } });

      expect(wrapper.vm.targetRoute).toBe('/accounts/456');
    });

    it('should trim the rendered destination', () => {
      wrapper = mountComponent({ to: '  /accounts/{{ entity.id }}\n' });

      expect(wrapper.vm.targetRoute).toBe('/accounts/123');
    });

    it('should be empty when the destination renders empty', () => {
      wrapper = mountComponent({ to: ' {{ entity.missing }} ' });

      expect(wrapper.vm.targetRoute).toBe('');
    });

    it.each([
      '//evil.example/x',
      '/\\evil.example/x',
      '\\\\evil.example/x',
      '/\t/evil.example/x',
      '/\n/evil.example/x',
      '\\evil.example/x',
      '../\\evil.example/x',
    ])(
      'should be empty when the destination %s points to another site',
      (to) => {
        wrapper = mountComponent({ to });

        expect(wrapper.vm.targetRoute).toBe('');
      }
    );

    it('should be empty when the destination is relative', () => {
      wrapper = mountComponent({ to: 'accounts/{{ entity.id }}' });

      expect(wrapper.vm.targetRoute).toBe('');
    });

    it('should render the destination with an empty entity when the entity is null', () => {
      wrapper = mountComponent({ entity: null });

      expect(wrapper.vm.targetRoute).toBe('/accounts/');
    });
  });

  describe('Test computed: areDependenciesSatisfied', () => {
    it('should be satisfied when no dependency is declared', () => {
      expect(wrapper.vm.areDependenciesSatisfied).toBe(true);
    });

    it('should be satisfied when every dependency holds a value', () => {
      wrapper = mountComponent({
        routeDependencies: ['entity.id', 'entity.firstname'],
      });

      expect(wrapper.vm.areDependenciesSatisfied).toBe(true);
    });

    it('should not be satisfied when the entity is null', () => {
      wrapper = mountComponent({
        entity: null,
        routeDependencies: ['entity.id'],
      });

      expect(wrapper.vm.areDependenciesSatisfied).toBe(false);
    });

    it('should follow the entity updates', async () => {
      wrapper = mountComponent({
        entity: null,
        routeDependencies: ['entity.id'],
      });

      await wrapper.setProps({ entity: { id: '123' } });

      expect(wrapper.vm.areDependenciesSatisfied).toBe(true);
    });
  });

  describe('Test computed: isLinked', () => {
    it('should render a link without ACL rule', () => {
      expect(wrapper.vm.isLinked).toBe(true);
    });

    it('should render a link when its ACL rule is allowed, evaluated with the entity', () => {
      wrapper = mountComponent({ acl: ['allowed'] });

      expect(wrapper.vm.isLinked).toBe(true);
      expect(mockIsAllowed).toHaveBeenCalledWith(
        ['allowed'],
        defaultProps.entity
      );
    });

    it('should render plain text when its ACL rule is refused', () => {
      wrapper = mountComponent({ acl: ['refused'] });

      expect(wrapper.vm.isLinked).toBe(false);
    });

    it('should render plain text when a route dependency is missing', () => {
      wrapper = mountComponent({
        entity: { firstname: 'John' },
        routeDependencies: ['entity.id'],
      });

      expect(wrapper.vm.isLinked).toBe(false);
    });

    it('should render plain text when the destination is not a path of the application', () => {
      wrapper = mountComponent({ to: '//example.com' });

      expect(wrapper.vm.isLinked).toBe(false);
    });
  });
});
