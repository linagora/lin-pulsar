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
import EntityAttributeTextListField from '../../../../src/components/field/EntityAttributeTextListField.vue';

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
      return [vi.fn()];
    },
  };
});

/**
 * Builds the definition of the tested field.
 * @param overrides - The attributes replacing the default ones.
 * @returns The definition of the field.
 */
function definition(overrides = {}) {
  return {
    name: 'codes',
    type: 'String',
    required: false,
    hasValidations: false,
    input: 'TextList',
    inputSettings: {},
    ...overrides,
  };
}

/**
 * Mounts the tested field with the given entity.
 * @param entity - The entity holding the list attribute.
 * @returns The mounted wrapper.
 */
function mountComponent(entity = { name: 'entity-name', codes: ['A', 'B'] }) {
  return shallowMount(EntityAttributeTextListField, {
    props: {
      uiNamespace: 'namespace',
      instanceId: 'id',
      i18nScope: 'scope',
      definition: definition(),
      entity,
    },
    global: {
      stubs: {
        QSelect: {
          template: '<select />',
          props: ['modelValue', 'prefix', 'suffix', 'options', 'rules'],
          emits: ['update:modelValue'],
        },
      },
    },
  });
}

describe('Test component: EntityAttributeTextListField', () => {
  let wrapper;

  beforeEach(() => {
    vi.clearAllMocks();
    wrapper = mountComponent();
  });

  describe('Test props: ignoreRules', () => {
    it('should use default value', () => {
      expect(wrapper.vm.ignoreRules).toEqual(false);
    });
  });

  describe('Test ref: localValue', () => {
    it('should be initialized with the list of the entity', () => {
      expect(wrapper.vm.localValue).toEqual(['A', 'B']);
    });

    it('should show a single value as a list holding it, without writing it', () => {
      wrapper = mountComponent({ name: 'entity-name', codes: 'A' });

      expect(wrapper.vm.localValue).toEqual(['A']);
      expect(wrapper.emitted('update:entity')).toBeUndefined();
    });
  });

  describe('Test ref: pendingValue', () => {
    it('should be initialized with no pending text', () => {
      expect(wrapper.vm.pendingValue).toEqual('');
    });
  });

  describe('Test computed: rules', () => {
    it('should pass the definition and the context of the route to the validation rules', async () => {
      await wrapper.setProps({ definition: definition({ required: true }) });

      expect(wrapper.vm.rules).toHaveLength(1);
      expect(mockUseQuasarRules).toHaveBeenLastCalledWith(
        'id',
        expect.objectContaining({ name: 'codes', required: true }),
        [],
        'scope.fields.codes',
        mockApiEndpointContext
      );
    });

    it('should return no rule when ignoreRules is true', async () => {
      await wrapper.setProps({
        ignoreRules: true,
        definition: definition({ required: true }),
      });

      expect(wrapper.vm.rules).toEqual([]);
    });

    it('should return no rule when ignoreRules is set in inputSettings', async () => {
      await wrapper.setProps({
        definition: definition({
          required: true,
          inputSettings: { ignoreRules: true },
        }),
      });

      expect(wrapper.vm.rules).toEqual([]);
    });
  });

  describe('Test function: addValue', () => {
    it('should add the trimmed value once', () => {
      const done = vi.fn();

      wrapper.vm.addValue('  C ', done);

      expect(done).toHaveBeenCalledWith('C', 'add-unique');
    });

    it('should ignore a blank value', () => {
      const done = vi.fn();

      wrapper.vm.addValue('   ', done);

      expect(done).toHaveBeenCalledWith();
    });
  });

  describe('Test function: addPendingValue', () => {
    it('should add the trimmed pending value and emit the entity', () => {
      wrapper.vm.pendingValue = '  C ';

      wrapper.vm.addPendingValue();

      expect(wrapper.vm.localValue).toEqual(['A', 'B', 'C']);
      expect(wrapper.vm.pendingValue).toEqual('');
      expect(wrapper.emitted('update:entity')[0]).toEqual([
        { name: 'entity-name', codes: ['A', 'B', 'C'] },
      ]);
    });

    it('should ignore a blank pending value', () => {
      wrapper.vm.pendingValue = '   ';

      wrapper.vm.addPendingValue();

      expect(wrapper.vm.localValue).toEqual(['A', 'B']);
      expect(wrapper.emitted('update:entity')).toBeUndefined();
    });

    it('should not add a pending value already in the list', () => {
      wrapper.vm.pendingValue = 'A';

      wrapper.vm.addPendingValue();

      expect(wrapper.vm.localValue).toEqual(['A', 'B']);
      expect(wrapper.vm.pendingValue).toEqual('');
      expect(wrapper.emitted('update:entity')).toBeUndefined();
    });

    it('should keep the pending value when the focus moves inside the field', () => {
      const field = document.createElement('div');
      const chipRemoveIcon = document.createElement('i');
      field.appendChild(chipRemoveIcon);
      wrapper.vm.pendingValue = 'C';

      wrapper.vm.addPendingValue({
        currentTarget: field,
        relatedTarget: chipRemoveIcon,
      });

      expect(wrapper.vm.localValue).toEqual(['A', 'B']);
      expect(wrapper.vm.pendingValue).toEqual('C');
      expect(wrapper.emitted('update:entity')).toBeUndefined();
    });

    it('should add the pending value when the focus leaves the field', () => {
      const field = document.createElement('div');
      const submitButton = document.createElement('button');
      wrapper.vm.pendingValue = 'C';

      wrapper.vm.addPendingValue({
        currentTarget: field,
        relatedTarget: submitButton,
      });

      expect(wrapper.vm.localValue).toEqual(['A', 'B', 'C']);
      expect(wrapper.vm.pendingValue).toEqual('');
    });

    it('should add the pending value when the focus goes nowhere', () => {
      const field = document.createElement('div');
      wrapper.vm.pendingValue = 'C';

      wrapper.vm.addPendingValue({ currentTarget: field, relatedTarget: null });

      expect(wrapper.vm.localValue).toEqual(['A', 'B', 'C']);
      expect(wrapper.vm.pendingValue).toEqual('');
    });
  });

  describe('Test function: updateValue', () => {
    it('should emit the entity with the list of values', () => {
      wrapper.vm.localValue = ['A', 'B', 'C'];

      wrapper.vm.updateValue();

      expect(wrapper.emitted('update:entity')[0]).toEqual([
        { name: 'entity-name', codes: ['A', 'B', 'C'] },
      ]);
    });

    it('should emit an empty list when every value is removed', () => {
      wrapper.vm.localValue = [];

      wrapper.vm.updateValue();

      expect(wrapper.emitted('update:entity')[0]).toEqual([
        { name: 'entity-name', codes: [] },
      ]);
    });
  });

  describe('Test watch: entity', () => {
    it('should not write the attribute on mount when it holds a list', () => {
      expect(wrapper.emitted('update:entity')).toBeUndefined();
    });

    it('should not write the attribute on mount when it is absent', () => {
      wrapper = mountComponent({ name: 'entity-name' });

      expect(wrapper.vm.localValue).toEqual([]);
      expect(wrapper.emitted('update:entity')).toBeUndefined();
    });

    it('should not write the attribute on mount when it is null', () => {
      wrapper = mountComponent({ name: 'entity-name', codes: null });

      expect(wrapper.vm.localValue).toEqual([]);
      expect(wrapper.emitted('update:entity')).toBeUndefined();
    });

    it('should update localValue when the attribute changes', async () => {
      await wrapper.setProps({ entity: { name: 'entity-name', codes: ['C'] } });

      expect(wrapper.vm.localValue).toEqual(['C']);
      expect(wrapper.emitted('update:entity')).toBeUndefined();
    });

    it('should set localValue to an empty list without writing it when the attribute is removed', async () => {
      await wrapper.setProps({ entity: { name: 'entity-name' } });

      expect(wrapper.vm.localValue).toEqual([]);
      expect(wrapper.emitted('update:entity')).toBeUndefined();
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
