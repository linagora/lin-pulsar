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
import EntityAttributeCheckboxListField from '../../../../src/components/field/EntityAttributeCheckboxListField.vue';

const mockUi = vi.fn(() => ({}));
const mockIsAllowed = vi.fn((acl) => !acl?.includes('refused'));
const translations = { 'scope.fields.scopes.options.email': 'Email address' };
const mockTranslateOrDefault = vi.fn(
  (defaultValue, key) =>
    translations[`scope.fields.scopes.${key}`] ?? defaultValue
);
const mockUseQuasarRules = vi.hoisted(() => vi.fn());
const mockApiEndpointContext = vi.hoisted(() => ({ value: { params: {} } }));

vi.mock('../../../../src/composables/useApiEndpointContext', () => ({
  useApiEndpointContext: () => mockApiEndpointContext,
}));

vi.mock('@linagora/lin-pulsar-core', async () => {
  const { getNestedValue, setNestedValue } = await vi.importActual(
    '@linagora/lin-pulsar-core'
  );
  return {
    useLinPulsarAcl: () => ({ isAllowed: mockIsAllowed }),
    getNestedValue,
    setNestedValue,
    useUiDesign: () => ({ ui: mockUi }),
    useScopedI18n: () => ({ translateOrDefault: mockTranslateOrDefault }),
    // Same contract as the required validator of the core: an empty array is refused.
    useQuasarRules: (...args) => {
      mockUseQuasarRules(...args);
      return args[1].required
        ? [(value) => (value?.length ? true : 'validation.required')]
        : [];
    },
  };
});

describe('Test component: EntityAttributeCheckboxListField', () => {
  let wrapper;
  let mountingOptions;

  beforeEach(() => {
    vi.clearAllMocks();
    mountingOptions = {
      props: {
        uiNamespace: 'namespace',
        instanceId: 'id',
        i18nScope: 'scope',
        definition: {
          name: 'scopes',
          type: 'String',
          required: false,
          hasValidations: false,
          input: 'CheckboxList',
          inputSettings: { values: ['openid', 'email', 'profile'] },
        },
        entity: { name: 'entity-name' },
      },
    };
  });

  describe('Test ref: localValue', () => {
    it('should be initialized with the entity value', () => {
      mountingOptions.props.entity.scopes = ['openid', 'email'];
      wrapper = shallowMount(EntityAttributeCheckboxListField, mountingOptions);

      expect(wrapper.vm.localValue).toEqual(['openid', 'email']);
    });

    it('should be an empty array when the entity value is null or missing', async () => {
      wrapper = shallowMount(EntityAttributeCheckboxListField, mountingOptions);
      expect(wrapper.vm.localValue).toEqual([]);

      await wrapper.setProps({ entity: { name: 'entity-name', scopes: null } });
      expect(wrapper.vm.localValue).toEqual([]);
    });

    it('should hold each value once, so that unchecking a duplicated value unchecks it', () => {
      mountingOptions.props.entity.scopes = ['openid', 'email', 'email'];
      wrapper = shallowMount(EntityAttributeCheckboxListField, mountingOptions);

      expect(wrapper.vm.localValue).toEqual(['openid', 'email']);
    });

    it('should follow the entity value when it changes', async () => {
      wrapper = shallowMount(EntityAttributeCheckboxListField, mountingOptions);

      await wrapper.setProps({ entity: { scopes: ['profile'] } });

      expect(wrapper.vm.localValue).toEqual(['profile']);
    });
  });

  describe('Test function: updateValue', () => {
    it('should emit the entity with the toggled values', () => {
      mountingOptions.props.entity.scopes = ['openid'];
      wrapper = shallowMount(EntityAttributeCheckboxListField, mountingOptions);

      wrapper.vm.updateValue(['openid', 'email']);

      expect(wrapper.emitted('update:entity')).toEqual([
        [{ name: 'entity-name', scopes: ['openid', 'email'] }],
      ]);
    });

    it('should show the values of the entity only, so that an update the parent refuses leaves the boxes as they were', async () => {
      mountingOptions.props.entity.scopes = ['openid'];
      wrapper = shallowMount(EntityAttributeCheckboxListField, mountingOptions);

      wrapper.vm.updateValue(['openid', 'email']);
      expect(wrapper.vm.localValue).toEqual(['openid']);

      await wrapper.setProps({
        entity: wrapper.emitted('update:entity')[0][0],
      });
      expect(wrapper.vm.localValue).toEqual(['openid', 'email']);
    });

    it('should write a nested attribute', () => {
      mountingOptions.props.definition.name = 'client.scopes';
      mountingOptions.props.entity.client = { id: 'c1' };
      wrapper = shallowMount(EntityAttributeCheckboxListField, mountingOptions);

      wrapper.vm.updateValue([]);

      expect(wrapper.emitted('update:entity')).toEqual([
        [{ name: 'entity-name', client: { id: 'c1', scopes: [] } }],
      ]);
    });
  });

  describe('Test default value', () => {
    it('should not write the entity on mount, the form writing the initial value', async () => {
      mountingOptions.props.definition.inputSettings.defaultValue = ['openid'];
      wrapper = shallowMount(EntityAttributeCheckboxListField, mountingOptions);

      await wrapper.setProps({ entity: { name: 'entity-name', scopes: null } });

      expect(wrapper.vm.localValue).toEqual([]);
      expect(wrapper.emitted('update:entity')).toBeFalsy();
    });
  });

  describe('Test computed: options', () => {
    it('should translate the labels with the options keys, the label otherwise', () => {
      wrapper = shallowMount(EntityAttributeCheckboxListField, mountingOptions);

      expect(wrapper.vm.options.map(({ label }) => label)).toEqual([
        'openid',
        'Email address',
        'profile',
      ]);
      expect(mockTranslateOrDefault).toHaveBeenCalledWith(
        'email',
        'options.email'
      );
    });

    it('should use the optionLabel property of the values as default label', () => {
      mountingOptions.props.definition.inputSettings = {
        values: [{ value: 'openid', name: 'OpenID' }],
        optionLabel: 'name',
      };
      wrapper = shallowMount(EntityAttributeCheckboxListField, mountingOptions);

      expect(wrapper.vm.options).toEqual([
        { value: 'openid', label: 'OpenID', disable: false },
      ]);
    });

    it('should disable the options of disabledValues only', () => {
      mountingOptions.props.definition.inputSettings.disabledValues = [
        'openid',
      ];
      wrapper = shallowMount(EntityAttributeCheckboxListField, mountingOptions);

      expect(wrapper.vm.options.map(({ disable }) => disable)).toEqual([
        true,
        false,
        false,
      ]);
    });

    it('should be empty without values', () => {
      mountingOptions.props.definition.inputSettings = {};
      wrapper = shallowMount(EntityAttributeCheckboxListField, mountingOptions);

      expect(wrapper.vm.options).toEqual([]);
    });
  });

  describe('Test computed: rules', () => {
    it('should refuse an empty selection of a required field', async () => {
      mountingOptions.props.definition.required = true;
      mountingOptions.props.entity.scopes = ['openid'];
      wrapper = shallowMount(EntityAttributeCheckboxListField, mountingOptions);
      expect(wrapper.vm.rules[0](wrapper.vm.localValue)).toBe(true);

      wrapper.vm.updateValue([]);
      await wrapper.setProps({
        entity: wrapper.emitted('update:entity')[0][0],
      });

      expect(wrapper.vm.rules[0](wrapper.vm.localValue)).toBe(
        'validation.required'
      );
      expect(mockUseQuasarRules).toHaveBeenLastCalledWith(
        'id',
        mountingOptions.props.definition,
        [],
        'scope.fields.scopes',
        mockApiEndpointContext
      );
    });

    it('should be empty when ignoreRules is set on the props or the settings', async () => {
      mountingOptions.props.definition.required = true;
      mountingOptions.props.ignoreRules = true;
      wrapper = shallowMount(EntityAttributeCheckboxListField, mountingOptions);
      expect(wrapper.vm.rules).toEqual([]);

      mountingOptions.props.ignoreRules = false;
      mountingOptions.props.definition.inputSettings.ignoreRules = true;
      wrapper = shallowMount(EntityAttributeCheckboxListField, mountingOptions);
      expect(wrapper.vm.rules).toEqual([]);
    });
  });

  describe('Test design', () => {
    it('should read the design of the q-field and the q-option-group under the field namespace', () => {
      wrapper = shallowMount(EntityAttributeCheckboxListField, mountingOptions);

      expect(mockUi).toHaveBeenCalledWith('namespace.scopes', 'q-field');
      expect(mockUi).toHaveBeenCalledWith('namespace.scopes', 'q-option-group');
    });
  });

  describe('Test ACL', () => {
    it('should be hidden when its ACL rule or the rule of its attribute is refused', async () => {
      wrapper = shallowMount(EntityAttributeCheckboxListField, mountingOptions);
      expect(wrapper.vm.isAllowedByAcl).toBe(true);

      await wrapper.setProps({ acl: ['refused'] });
      expect(wrapper.vm.isAllowedByAcl).toBe(false);

      await wrapper.setProps({
        acl: undefined,
        definition: { ...wrapper.props('definition'), acl: ['refused'] },
      });
      expect(wrapper.vm.isAllowedByAcl).toBe(false);
    });
  });
});
