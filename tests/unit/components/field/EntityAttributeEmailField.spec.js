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
import EntityAttributeEmailField from '../../../../src/components/field/EntityAttributeEmailField.vue';

const mockUi = vi.fn(() => ({}));

const mockUseQuasarRules = vi.hoisted(() => vi.fn());
const mockApiEndpointContext = vi.hoisted(() => ({
  value: { params: { structureId: 'structure-7' } },
}));

vi.mock('../../../../src/composables/useApiEndpointContext', () => ({
  useApiEndpointContext: () => mockApiEndpointContext,
}));

const mockIsAllowed = vi.fn((acl) => !acl?.includes('refused'));

vi.mock('@linagora/lin-pulsar-core', async () => {
  const { getNestedValue, setNestedValue } = await vi.importActual(
    '@linagora/lin-pulsar-core'
  );
  return {
    useLinPulsarAcl: () => ({ isAllowed: mockIsAllowed }),
    getNestedValue,
    setNestedValue,
    useUiDesign: () => ({
      ui: mockUi,
    }),
    useScopedI18n: () => ({ translateOrDefault: vi.fn() }),
    useQuasarRules: (...args) => {
      mockUseQuasarRules(...args);
      return [vi.fn(), vi.fn(), vi.fn(), vi.fn(), vi.fn(), vi.fn()];
    },
  };
});

describe('Test component: EntityAttributeEmailField', () => {
  let wrapper;

  beforeEach(() => {
    vi.clearAllMocks();
    wrapper = shallowMount(EntityAttributeEmailField, {
      props: {
        uiNamespace: 'namespace',
        instanceId: 'id',
        definition: {
          name: 'email',
          type: 'String',
          required: false,
          hasValidations: false,
          input: 'Email',
          inputSettings: {},
        },
        entity: {
          email: 'test@example.com',
          description: 'entity-description',
          type: 'entity-type',
          isAdmin: false,
        },
      },
      global: {
        stubs: {
          QInput: {
            template: '<input type="email" />',
            props: ['modelValue', 'prefix', 'suffix'],
            emits: ['update:modelValue'],
          },
        },
      },
    });
  });

  describe('Test props: ignoreRules', () => {
    it('should use default value', async () => {
      expect(wrapper.vm.ignoreRules).toEqual(false);
    });

    it('should use provided value', async () => {
      await wrapper.setProps({ ignoreRules: true });

      expect(wrapper.vm.ignoreRules).toEqual(true);
    });
  });

  describe('Test computed: rules', () => {
    it('should pass the context of the route to the API validation rules', () => {
      expect(wrapper.vm.rules).toBeDefined();
      expect(mockUseQuasarRules).toHaveBeenLastCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.any(Array),
        expect.any(String),
        mockApiEndpointContext
      );
    });

    it('should return empty array if ignoreRules property is true', async () => {
      await wrapper.setProps({
        ignoreRules: true,
        definition: {
          name: 'email',
          hasValidations: true,
          required: true,
          inputSettings: {
            minLength: 5,
            maxLength: 10,
            pattern: '^[a-zA-Z]@example.com$',
          },
        },
      });

      expect(wrapper.vm.rules).toEqual([]);
    });

    it('should return empty array if ignoreRules field from inputSettings is true', async () => {
      await wrapper.setProps({
        ignoreRules: false,
        definition: {
          name: 'email',
          hasValidations: true,
          required: true,
          inputSettings: {
            ignoreRules: true,
            minLength: 5,
            maxLength: 10,
            pattern: '^[a-zA-Z]@example.com$',
          },
        },
      });

      expect(wrapper.vm.rules).toEqual([]);
    });

    it('should return rules if ignoreRules is false', async () => {
      await wrapper.setProps({
        ignoreRules: false,
        definition: {
          name: 'email',
          hasValidations: true,
          required: true,
          inputSettings: {
            ignoreRules: false,
            minLength: 5,
            maxLength: 10,
            pattern: '^[a-zA-Z]@example.com$',
          },
        },
      });

      expect(wrapper.vm.rules.length).toEqual(6);
    });

    it('should return rules if ignoreRules is unset', async () => {
      await wrapper.setProps({
        definition: {
          name: 'email',
          hasValidations: true,
          required: true,
          inputSettings: {
            minLength: 5,
            maxLength: 10,
            pattern: '^[a-zA-Z]@example.com$',
          },
        },
      });

      expect(wrapper.vm.rules.length).toEqual(6);
    });
  });

  describe('Test function: updateValue', () => {
    it('should emit event', () => {
      wrapper.vm.localValue = 'test@example.com';

      wrapper.vm.updateValue();

      expect(wrapper.emitted('update:entity')).toBeTruthy();
      expect(wrapper.emitted('update:entity')[0]).toEqual([
        {
          email: 'test@example.com',
          description: 'entity-description',
          type: 'entity-type',
          isAdmin: false,
        },
      ]);
    });
  });

  describe('Test watch: entity', () => {
    it('should update localValue when entity attribute value changes', async () => {
      expect(wrapper.vm.localValue).toEqual('test@example.com');

      await wrapper.setProps({
        entity: {
          email: 'new@example.com',
          description: 'entity-description',
          type: 'entity-type',
          isAdmin: false,
        },
      });

      expect(wrapper.vm.localValue).toEqual('new@example.com');
    });

    it('should set localValue to null when attribute is undefined', async () => {
      expect(wrapper.vm.localValue).toEqual('test@example.com');

      await wrapper.setProps({
        entity: {
          description: 'entity-description',
          type: 'entity-type',
          isAdmin: false,
        },
      });

      expect(wrapper.vm.localValue).toEqual(null);
    });

    it('should set localValue to null when attribute is null', async () => {
      expect(wrapper.vm.localValue).toEqual('test@example.com');

      await wrapper.setProps({
        entity: {
          email: null,
          description: 'entity-description',
          type: 'entity-type',
          isAdmin: false,
        },
      });

      expect(wrapper.vm.localValue).toEqual(null);
    });

    it('should update localValue when entity reference changes', async () => {
      const newEntity = {
        email: 'updated@example.com',
        description: 'updated-description',
        type: 'updated-type',
        isAdmin: true,
      };
      expect(wrapper.vm.localValue).toEqual('test@example.com');

      await wrapper.setProps({ entity: newEntity });

      expect(wrapper.vm.localValue).toEqual('updated@example.com');
    });

    it('should not update localValue when another entity attribute changes', async () => {
      wrapper.vm.localValue = 'initial-email@example.com';

      await wrapper.setProps({
        entity: {
          email: 'initial-email@example.com',
          description: 'updated-description',
          type: 'entity-type',
          isAdmin: false,
        },
      });

      expect(wrapper.vm.localValue).toEqual('initial-email@example.com');
    });
  });

  describe('Test nested attributes', () => {
    beforeEach(async () => {
      await wrapper.setProps({
        definition: {
          name: 'extraParameters.email',
          type: 'String',
          required: false,
          hasValidations: false,
          input: 'Email',
          inputSettings: {},
        },
        entity: {
          name: 'entity-name',
          extraParameters: { email: 'old@example.com', role: 'admin' },
        },
      });
    });

    it('should read the value from the nested path', () => {
      expect(wrapper.vm.localValue).toEqual('old@example.com');
    });

    it('should emit the complete entity with only the nested value updated', () => {
      wrapper.vm.localValue = 'new@example.com';

      wrapper.vm.updateValue();

      expect(wrapper.emitted('update:entity')[0]).toEqual([
        {
          name: 'entity-name',
          extraParameters: { email: 'new@example.com', role: 'admin' },
        },
      ]);
    });

    it('should create missing intermediate objects when updating', async () => {
      await wrapper.setProps({ entity: { name: 'entity-name' } });
      wrapper.vm.localValue = 'new@example.com';

      wrapper.vm.updateValue();

      expect(wrapper.emitted('update:entity')[0]).toEqual([
        {
          name: 'entity-name',
          extraParameters: { email: 'new@example.com' },
        },
      ]);
    });

    it('should update localValue when the nested value changes', async () => {
      await wrapper.setProps({
        entity: { extraParameters: { email: 'old@example.com' } },
      });

      expect(wrapper.vm.localValue).toEqual('old@example.com');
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

    it('should be hidden when the ACL rule of its attribute is refused', async () => {
      await wrapper.setProps({
        definition: { ...wrapper.props('definition'), acl: ['refused'] },
      });

      expect(wrapper.vm.isAllowedByAcl).toBe(false);
    });
  });
});
