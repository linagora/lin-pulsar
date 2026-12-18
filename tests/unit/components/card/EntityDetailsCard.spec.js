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

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { shallowMount } from '@vue/test-utils';
import EntityDetailsCard from '../../../../src/components/card/EntityDetailsCard.vue';
import InformationCard from '../../../../src/components/card/InformationCard.vue';

const mockFormatValue = vi.fn((value) => value);

const mockIsAllowed = vi.fn((acl) => !acl?.includes('refused'));
const mockTe = vi.fn(() => true);
const mockHasAllowedZoneEntries = vi.fn(() => false);
const LinPulsarZoneRenderer = vi.hoisted(() => ({
  name: 'LinPulsarZoneRenderer',
  props: ['zone', 'entity', 'instanceId', 'uiNamespace', 'i18nScope'],
  template: '<div />',
}));
const translations = { 'options.scopes.email': 'Email address' };
const mockTranslateOrDefault = vi.fn(
  (defaultValue, key) => translations[key] ?? defaultValue
);

vi.mock('@linagora/lin-pulsar-core', async () => {
  const { getNestedValue } = await vi.importActual('@linagora/lin-pulsar-core');
  return {
    useLinPulsarAcl: () => ({ isAllowed: mockIsAllowed }),
    getNestedValue,
    useUiDesign: () => ({ ui: vi.fn() }),
    useScopedI18n: () => ({
      t: vi.fn(),
      te: mockTe,
      translateOrDefault: mockTranslateOrDefault,
    }),
    useValueFormatter: () => ({ formatValue: mockFormatValue }),
    useLinPulsarZoneStore: () => ({
      hasAllowedZoneEntries: mockHasAllowedZoneEntries,
    }),
    LinPulsarZoneRenderer,
  };
});

describe('Test component: EntityDetailsCard', () => {
  let wrapper;

  beforeEach(() => {
    vi.clearAllMocks();
    mockTe.mockReturnValue(true);
    mockHasAllowedZoneEntries.mockReturnValue(false);
    wrapper = shallowMount(EntityDetailsCard, {
      props: {
        uiNamespace: 'namespace',
        instanceId: 'id',
        entity: {
          name: 'entity-name',
          description: 'entity-description',
          type: 'entity-type',
        },
      },
    });
  });

  describe('Test props: fieldOrder', () => {
    it('should use default value', async () => {
      expect(wrapper.vm.fieldOrder).toEqual([]);
    });

    it('should use provided value', async () => {
      wrapper.setProps({ fieldOrder: ['test'] });

      await wrapper.vm.$nextTick();

      expect(wrapper.vm.fieldOrder).toEqual(['test']);
    });
  });

  describe('Test props: showRemainingFields', () => {
    it('should use default value', async () => {
      expect(wrapper.vm.showRemainingFields).toEqual(false);
    });

    it('should use provided value', async () => {
      wrapper.setProps({ showRemainingFields: true });

      await wrapper.vm.$nextTick();

      expect(wrapper.vm.showRemainingFields).toEqual(true);
    });
  });

  describe('Test props: isEntityLoaded', () => {
    it('should use default value', async () => {
      expect(wrapper.vm.isEntityLoaded).toEqual(true);
    });
  });

  describe('Test props: isLoading', () => {
    it('should use default value', async () => {
      expect(wrapper.vm.isLoading).toEqual(false);
    });

    it('should use provided value', async () => {
      wrapper.setProps({ isLoading: true });

      await wrapper.vm.$nextTick();

      expect(wrapper.vm.isLoading).toEqual(true);
    });
  });

  describe('Test computed: fieldNames', () => {
    it('should retrieve valid field names', async () => {
      wrapper.setProps({ fieldOrder: ['field1', 'field2', 'name'] });

      await wrapper.vm.$nextTick();

      expect(wrapper.vm.fieldNames).toEqual(['field1', 'field2', 'name']);
    });

    it('should retrieve valid field names with remainingField', async () => {
      wrapper.setProps({
        fieldOrder: ['type', 'field1'],
        showRemainingFields: true,
      });

      await wrapper.vm.$nextTick();

      expect(wrapper.vm.fieldNames).toEqual([
        'type',
        'field1',
        'name',
        'description',
      ]);
    });
  });

  describe('Test computed: values', () => {
    it('should retrieve valid values', async () => {
      wrapper.setProps({ fieldOrder: ['field1', 'field2', 'name'] });

      await wrapper.vm.$nextTick();

      expect(wrapper.vm.values).toEqual({
        field1: '',
        field2: '',
        name: 'entity-name',
      });
    });

    it('should resolve nested attribute names with dot notation', async () => {
      wrapper.setProps({
        entity: { name: 'entity-name', extraParameters: { login: 'jdoe' } },
        fieldOrder: ['name', 'extraParameters.login'],
        showRemainingFields: false,
      });

      await wrapper.vm.$nextTick();

      expect(wrapper.vm.values).toEqual({
        name: 'entity-name',
        'extraParameters.login': 'jdoe',
      });
    });

    it('should render an empty value for an unresolvable nested path', async () => {
      wrapper.setProps({ fieldOrder: ['extraParameters.login'] });

      await wrapper.vm.$nextTick();

      expect(wrapper.vm.values['extraParameters.login']).toBe('');
    });
  });

  describe('Test formatter integration', () => {
    beforeEach(() => {
      mockFormatValue.mockClear();
    });

    it('should call formatValue with formatter/formatOptions for matching field', async () => {
      const testWrapper = shallowMount(EntityDetailsCard, {
        props: {
          uiNamespace: 'namespace',
          i18nScope: 'scope',
          entity: {
            createdAt: '2026-01-15T10:30:00Z',
          },
          fieldOrder: ['createdAt'],
          formatters: [
            {
              field: 'createdAt',
              formatter: 'toDate',
              formatOptions: { formatKey: 'application.dateFormat' },
            },
          ],
        },
      });

      await testWrapper.vm.$nextTick();
      // Access the values computed to trigger it
      void testWrapper.vm.values;

      expect(mockFormatValue).toHaveBeenCalledWith(
        '2026-01-15T10:30:00Z',
        'toDate',
        { formatKey: 'application.dateFormat' }
      );
    });

    it('should use raw value for field without formatter', async () => {
      const testWrapper = shallowMount(EntityDetailsCard, {
        props: {
          uiNamespace: 'namespace',
          i18nScope: 'scope',
          entity: {
            name: 'entity-name',
            createdAt: '2026-01-15T10:30:00Z',
          },
          fieldOrder: ['name', 'createdAt'],
        },
      });

      await testWrapper.vm.$nextTick();

      expect(testWrapper.vm.values.name).toBe('entity-name');
      expect(mockFormatValue).not.toHaveBeenCalled();
    });

    it('should keep the raw value of a json field without calling formatValue', async () => {
      const metadata = { a: 1 };
      const testWrapper = shallowMount(EntityDetailsCard, {
        props: {
          uiNamespace: 'namespace',
          i18nScope: 'scope',
          entity: { name: 'entity-name', metadata },
          fieldOrder: ['name', 'metadata'],
          formatters: [{ field: 'metadata', type: 'json' }],
        },
        global: { renderStubDefaultSlot: true },
      });

      await testWrapper.vm.$nextTick();

      expect(testWrapper.vm.values.metadata).toEqual(metadata);
      expect(testWrapper.vm.values.name).toBe('entity-name');
      expect(mockFormatValue).not.toHaveBeenCalled();

      const cards = testWrapper.findAllComponents(InformationCard);
      expect(cards.map((card) => card.props('type'))).toEqual(['text', 'json']);
    });

    it('should keep the values of a list field as a list of translated items', async () => {
      const testWrapper = shallowMount(EntityDetailsCard, {
        props: {
          uiNamespace: 'namespace',
          i18nScope: 'scope',
          entity: { scopes: ['openid', 'email'], roles: ['admin'] },
          fieldOrder: ['scopes', 'roles'],
          formatters: [{ field: 'scopes', type: 'list' }],
        },
      });

      await testWrapper.vm.$nextTick();

      expect(testWrapper.vm.values).toEqual({
        scopes: ['openid', 'Email address'],
        roles: 'admin',
      });
      expect(mockTranslateOrDefault).toHaveBeenCalledWith(
        'email',
        'options.scopes.email'
      );
    });

    it('should read a single value of a list field as a list holding it, as the form does', async () => {
      const testWrapper = shallowMount(EntityDetailsCard, {
        props: {
          uiNamespace: 'namespace',
          i18nScope: 'scope',
          entity: { scopes: 'email', roles: null },
          fieldOrder: ['scopes', 'roles'],
          formatters: [
            { field: 'scopes', type: 'list' },
            { field: 'roles', type: 'list' },
          ],
        },
      });

      await testWrapper.vm.$nextTick();

      expect(testWrapper.vm.values).toEqual({
        scopes: ['Email address'],
        roles: [],
      });
    });

    it('should forward the link destination, its route dependencies and the entity', async () => {
      const entity = { name: 'entity-name', manager: 'John', managerId: '42' };
      const testWrapper = shallowMount(EntityDetailsCard, {
        props: {
          uiNamespace: 'namespace',
          i18nScope: 'scope',
          entity,
          fieldOrder: ['name', 'manager'],
          formatters: [
            {
              field: 'manager',
              type: 'link',
              to: '/accounts/{{ entity.managerId | urlencode }}',
              routeDependencies: ['entity.managerId'],
            },
          ],
        },
        global: { renderStubDefaultSlot: true },
      });

      await testWrapper.vm.$nextTick();

      const [nameCard, managerCard] =
        testWrapper.findAllComponents(InformationCard);
      expect(managerCard.props()).toMatchObject({
        value: 'John',
        type: 'link',
        to: '/accounts/{{ entity.managerId | urlencode }}',
        routeDependencies: ['entity.managerId'],
        entity,
      });
      expect(nameCard.props('to')).toBeUndefined();
      expect(nameCard.props('routeDependencies')).toBeUndefined();
    });
  });

  describe('Test header actions', () => {
    const props = {
      uiNamespace: 'page.sections.oidc',
      i18nScope: 'page.sections.oidc',
      instanceId: 'id',
      entity: { id: 'c1', scopes: ['openid'] },
    };

    it('should render the header-actions zone with the entity, the instance, its namespace and scope', () => {
      mockHasAllowedZoneEntries.mockReturnValue(true);
      wrapper = shallowMount(EntityDetailsCard, {
        props,
        global: { renderStubDefaultSlot: true },
      });

      expect(wrapper.findComponent(LinPulsarZoneRenderer).props()).toEqual({
        zone: 'page.sections.oidc.entity-details-card.header-actions',
        entity: props.entity,
        instanceId: 'id',
        uiNamespace: 'page.sections.oidc.entity-details-card',
        i18nScope: 'page.sections.oidc.EntityDetailsCard',
      });
    });

    it('should show the title section when the zone has an allowed component, without title', () => {
      mockTe.mockReturnValue(false);
      mockHasAllowedZoneEntries.mockReturnValue(true);
      wrapper = shallowMount(EntityDetailsCard, { props });

      expect(wrapper.vm.showTitleSection).toBe(true);
      expect(mockHasAllowedZoneEntries).toHaveBeenCalledWith(
        'page.sections.oidc.entity-details-card.header-actions',
        props.entity
      );
    });

    it('should show the title section when the title is translated, without zone component', () => {
      mockTe.mockReturnValue(true);
      mockHasAllowedZoneEntries.mockReturnValue(false);
      wrapper = shallowMount(EntityDetailsCard, { props });

      expect(wrapper.vm.showTitleSection).toBe(true);
    });

    it('should render the zone only once the entity is loaded, so that its actions never act on an empty entity', async () => {
      mockTe.mockReturnValue(false);
      mockHasAllowedZoneEntries.mockReturnValue(true);
      wrapper = shallowMount(EntityDetailsCard, {
        props: { ...props, isEntityLoaded: false },
      });

      expect(wrapper.vm.hasHeaderActions).toBe(false);
      expect(wrapper.vm.showTitleSection).toBe(false);

      await wrapper.setProps({ isEntityLoaded: true });

      expect(wrapper.vm.hasHeaderActions).toBe(true);
      expect(wrapper.vm.showTitleSection).toBe(true);
    });

    it('should keep the zone while the loaded entity is reloaded', () => {
      mockTe.mockReturnValue(false);
      mockHasAllowedZoneEntries.mockReturnValue(true);
      wrapper = shallowMount(EntityDetailsCard, {
        props: { ...props, isLoading: true },
      });

      expect(wrapper.vm.hasHeaderActions).toBe(true);
      expect(wrapper.vm.showTitleSection).toBe(true);
    });

    it('should hide the title section without title nor zone component', () => {
      mockTe.mockReturnValue(false);
      mockHasAllowedZoneEntries.mockReturnValue(false);
      wrapper = shallowMount(EntityDetailsCard, { props });

      expect(wrapper.vm.showTitleSection).toBe(false);
    });
  });

  describe('Test ACL', () => {
    it('should be displayed without ACL rule', () => {
      expect(wrapper.vm.isAllowedByAcl).toBe(true);
    });

    it('should be displayed when its ACL rule is allowed, evaluated with its entity', async () => {
      await wrapper.setProps({
        acl: ['allowed'],
        entity: { id: 'acl-entity' },
      });

      expect(wrapper.vm.isAllowedByAcl).toBe(true);
      expect(mockIsAllowed).toHaveBeenCalledWith(['allowed'], {
        id: 'acl-entity',
      });
    });

    it('should be hidden when its ACL rule is refused', async () => {
      await wrapper.setProps({ acl: ['refused'] });

      expect(wrapper.vm.isAllowedByAcl).toBe(false);
    });
  });
});
