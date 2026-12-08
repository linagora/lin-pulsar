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
import AdvancedSearchCard from '../../../../src/components/card/AdvancedSearchCard.vue';

const mockIsAllowed = vi.fn((acl) => !acl?.includes('refused'));

vi.mock('@linagora/lin-pulsar-core', async () => {
  const { fromDot, getNestedValue } = await vi.importActual(
    '@linagora/lin-pulsar-core'
  );
  return {
    useLinPulsarAcl: () => ({ isAllowed: mockIsAllowed }),
    fromDot,
    getNestedValue,
    useScopedI18n: () => ({
      t: vi.fn((key) => key),
      te: vi.fn(() => true),
    }),
    useUiDesign: () => ({
      ui: vi.fn(() => ({})),
    }),
  };
});

describe('Test component: AdvancedSearchCard', () => {
  let wrapper;

  const fields = [
    {
      name: 'firstName',
      type: 'String',
      required: false,
      hasValidations: false,
      input: 'Text',
      inputSettings: {},
    },
    {
      name: 'lastName',
      type: 'String',
      required: false,
      hasValidations: false,
      input: 'Text',
      inputSettings: {},
    },
    {
      name: 'email',
      type: 'String',
      required: false,
      hasValidations: false,
      input: 'Text',
      inputSettings: {},
    },
    {
      name: 'isActive',
      type: 'Boolean',
      required: false,
      hasValidations: false,
      input: 'Boolean',
      inputSettings: {},
    },
  ];

  const defaultProps = {
    uiNamespace: 'test-namespace',
    i18nScope: 'test-scope',
    instanceId: 'test-instance',
    fields,
    defaultFieldsNames: ['firstName', 'lastName'],
    advancedFieldsNames: ['email', 'isActive'],
    filters: {},
  };

  beforeEach(() => {
    vi.clearAllMocks();
    wrapper = shallowMount(AdvancedSearchCard, {
      props: defaultProps,
    });
  });

  describe('Test props: uiNamespace', () => {
    it('should use provided value', () => {
      expect(wrapper.vm.uiNamespace).toBe('test-namespace');
    });

    it('should update when prop changes', async () => {
      await wrapper.setProps({ uiNamespace: 'new-namespace' });

      expect(wrapper.vm.uiNamespace).toBe('new-namespace');
    });
  });

  describe('Test props: i18nScope', () => {
    it('should use provided value', () => {
      expect(wrapper.vm.i18nScope).toBe('test-scope');
    });

    it('should update when prop changes', async () => {
      await wrapper.setProps({ i18nScope: 'new-scope' });

      expect(wrapper.vm.i18nScope).toBe('new-scope');
    });
  });

  describe('Test props: instanceId', () => {
    it('should use provided value', () => {
      expect(wrapper.vm.instanceId).toBe('test-instance');
    });

    it('should update when prop changes', async () => {
      await wrapper.setProps({ instanceId: 'new-instance' });

      expect(wrapper.vm.instanceId).toBe('new-instance');
    });
  });

  describe('Test props: fields', () => {
    it('should use provided value', () => {
      expect(wrapper.vm.fields).toEqual(fields);
    });

    it('should update when prop changes', async () => {
      const newFields = [
        {
          name: 'newField',
          type: 'String',
          required: false,
          hasValidations: false,
          input: 'Text',
          inputSettings: {},
        },
      ];

      await wrapper.setProps({ fields: newFields });

      expect(wrapper.vm.fields).toEqual(newFields);
    });
  });

  describe('Test props: defaultFieldsNames', () => {
    it('should use provided value', () => {
      expect(wrapper.vm.defaultFieldsNames).toEqual(['firstName', 'lastName']);
    });

    it('should update when prop changes', async () => {
      await wrapper.setProps({ defaultFieldsNames: ['email'] });

      expect(wrapper.vm.defaultFieldsNames).toEqual(['email']);
    });
  });

  describe('Test props: advancedFieldsNames', () => {
    it('should use provided value', () => {
      expect(wrapper.vm.advancedFieldsNames).toEqual(['email', 'isActive']);
    });

    it('should update when prop changes', async () => {
      await wrapper.setProps({ advancedFieldsNames: ['firstName'] });

      expect(wrapper.vm.advancedFieldsNames).toEqual(['firstName']);
    });
  });

  describe('Test props: filters', () => {
    it('should use provided value', () => {
      expect(wrapper.vm.filters).toEqual({});
    });

    it('should update when prop changes', async () => {
      const newFilters = { firstName: 'John' };

      await wrapper.setProps({ filters: newFilters });

      expect(wrapper.vm.filters).toEqual(newFilters);
    });
  });

  describe('Test computed: defaultFieldsDefinitions', () => {
    it('should return field definitions for default fields', () => {
      const result = wrapper.vm.defaultFieldsDefinitions;

      expect(result).toHaveLength(2);
      expect(result[0].name).toBe('firstName');
      expect(result[1].name).toBe('lastName');
    });

    it('should return empty array when no matching fields', async () => {
      await wrapper.setProps({ defaultFieldsNames: ['nonExistent'] });

      expect(wrapper.vm.defaultFieldsDefinitions).toEqual([]);
    });
  });

  describe('Test computed: advancedFieldsDefinitions', () => {
    it('should return field definitions for advanced fields', () => {
      const result = wrapper.vm.advancedFieldsDefinitions;

      expect(result).toHaveLength(2);
      expect(result[0].name).toBe('email');
      expect(result[1].name).toBe('isActive');
    });

    it('should return empty array when no matching fields', async () => {
      await wrapper.setProps({ advancedFieldsNames: ['nonExistent'] });

      expect(wrapper.vm.advancedFieldsDefinitions).toEqual([]);
    });
  });

  describe('Test ACL of the fields', () => {
    it('should render only the default and advanced fields whose attribute ACL rule is allowed', async () => {
      await wrapper.setProps({
        fields: fields.map((field) =>
          ['lastName', 'email'].includes(field.name)
            ? { ...field, acl: ['refused'] }
            : field
        ),
      });

      expect(
        wrapper.vm.defaultFieldsDefinitions.map((field) => field.name)
      ).toEqual(['firstName']);
      expect(
        wrapper.vm.advancedFieldsDefinitions.map((field) => field.name)
      ).toEqual(['isActive']);
    });

    it('should hide the toggle button when every advanced field is refused', async () => {
      await wrapper.setProps({
        fields: fields.map((field) => ({ ...field, acl: ['refused'] })),
      });

      expect(wrapper.vm.advancedFieldsDefinitions).toEqual([]);
    });

    describe('Test computed: isAdvancedSectionDisplayed', () => {
      it('should be displayed when it is expanded and holds an allowed field', () => {
        wrapper.vm.toggleExpanded();

        expect(wrapper.vm.isAdvancedSectionDisplayed).toBe(true);
      });

      it('should not be displayed when it is collapsed', () => {
        expect(wrapper.vm.isAdvancedSectionDisplayed).toBe(false);
      });

      it('should not be displayed when every advanced field becomes refused while it is expanded, then again once one is allowed', async () => {
        wrapper.vm.toggleExpanded();

        await wrapper.setProps({
          fields: fields.map((field) =>
            ['email', 'isActive'].includes(field.name)
              ? { ...field, acl: ['refused'] }
              : field
          ),
        });

        expect(wrapper.vm.isAdvancedSectionDisplayed).toBe(false);

        await wrapper.setProps({ fields });

        expect(wrapper.vm.isAdvancedSectionDisplayed).toBe(true);
      });
    });

    describe('Test refused filters', () => {
      const refusedEmailFields = fields.map((field) =>
        field.name === 'email' ? { ...field, acl: ['refused'] } : field
      );

      it('should not emit the filter of a refused field on change', async () => {
        await wrapper.setProps({ fields: refusedEmailFields });

        wrapper.vm.onFilterChange({
          firstName: 'John',
          email: 'john@example.com',
        });

        expect(wrapper.emitted('update:filters')).toEqual([
          [{ firstName: 'John' }],
        ]);
      });

      it('should not emit the filter of a nested field refused for the changed filters', async () => {
        await wrapper.setProps({
          fields: [
            ...fields,
            {
              name: 'extraParameters.login',
              type: 'String',
              input: 'Text',
              inputSettings: {},
              acl: ['refused'],
            },
          ],
        });

        wrapper.vm.onFilterChange({
          firstName: 'John',
          extraParameters: { login: 'jdoe' },
        });

        expect(wrapper.emitted('update:filters')).toEqual([
          [{ firstName: 'John' }],
        ]);
      });

      it('should evaluate the refused fields with the changed filters', async () => {
        await wrapper.setProps({
          fields: fields.map((field) => ({ ...field, acl: ['allowed'] })),
        });
        const updatedFilters = { firstName: 'John' };

        wrapper.vm.onFilterChange(updatedFilters);

        expect(mockIsAllowed).toHaveBeenLastCalledWith(
          ['allowed'],
          updatedFilters
        );
      });

      it('should emit the received filters without the value of a refused field at once', () => {
        wrapper = shallowMount(AdvancedSearchCard, {
          props: {
            ...defaultProps,
            fields: refusedEmailFields,
            filters: { firstName: 'John', email: 'john@example.com' },
          },
        });

        expect(wrapper.emitted('update:filters')).toEqual([
          [{ firstName: 'John' }],
        ]);
      });

      it.each([
        ['no refused field', fields, { email: 'john@example.com' }],
        ['a refused field without value', refusedEmailFields, { email: null }],
      ])(
        'should not emit the received filters with %s',
        async (_, fieldsProp, filters) => {
          await wrapper.setProps({ fields: fieldsProp, filters });

          expect(wrapper.emitted('update:filters')).toBeUndefined();
        }
      );
    });

    it('should evaluate the attribute ACL rules with the filters', async () => {
      await wrapper.setProps({
        fields: fields.map((field) => ({ ...field, acl: ['allowed'] })),
      });

      expect(wrapper.vm.defaultFieldsDefinitions).toHaveLength(2);
      expect(mockIsAllowed).toHaveBeenCalledWith(
        ['allowed'],
        wrapper.vm.localFilters
      );
    });
  });

  describe('Test function: toggleExpanded', () => {
    it('should toggle isExpanded from false to true', () => {
      expect(wrapper.vm.isExpanded).toBe(false);

      wrapper.vm.toggleExpanded();

      expect(wrapper.vm.isExpanded).toBe(true);
    });

    it('should toggle isExpanded from true to false', async () => {
      wrapper.vm.isExpanded = true;

      wrapper.vm.toggleExpanded();

      expect(wrapper.vm.isExpanded).toBe(false);
    });
  });

  describe('Test function: onFilterChange', () => {
    it('should emit update:filters event with updated filters', () => {
      const updatedFilters = { firstName: 'John', lastName: 'Doe' };

      wrapper.vm.onFilterChange(updatedFilters);

      expect(wrapper.emitted('update:filters')).toBeTruthy();
      expect(wrapper.emitted('update:filters')[0]).toEqual([updatedFilters]);
    });

    it('should update localFilters', () => {
      const updatedFilters = { firstName: 'Jane' };

      wrapper.vm.onFilterChange(updatedFilters);

      expect(wrapper.vm.localFilters).toEqual(updatedFilters);
    });
  });

  describe('Test watch: filters', () => {
    it('should update localFilters when filters prop changes', async () => {
      const newFilters = { email: 'test@example.com' };

      await wrapper.setProps({ filters: newFilters });

      expect(wrapper.vm.localFilters).toEqual(newFilters);
    });

    it('should expand dot-notation filter keys for the fields', async () => {
      await wrapper.setProps({ filters: { 'extraParameters.login': 'jdoe' } });

      expect(wrapper.vm.localFilters).toEqual({
        extraParameters: { login: 'jdoe' },
      });
    });
  });

  describe('Test function: toFilters', () => {
    const nestedField = {
      name: 'extraParameters.login',
      type: 'String',
      required: false,
      hasValidations: false,
      input: 'Text',
      inputSettings: {},
    };

    const deepFields = [
      { ...nestedField, name: 'extraParameters.fullname.firstname' },
      { ...nestedField, name: 'extraParameters.fullname.lastname' },
    ];

    beforeEach(() => {
      wrapper = shallowMount(AdvancedSearchCard, {
        props: {
          ...defaultProps,
          fields: [...fields, nestedField],
          advancedFieldsNames: ['email', 'extraParameters.login'],
        },
      });
    });

    it('should emit filters keyed by dotted field name on change', () => {
      wrapper.vm.onFilterChange({
        firstName: 'John',
        extraParameters: { login: 'jdoe' },
      });

      expect(wrapper.emitted('update:filters')[0]).toEqual([
        { firstName: 'John', 'extraParameters.login': 'jdoe' },
      ]);
    });

    it('should not emit a key for an unset nested field', () => {
      wrapper.vm.onFilterChange({ firstName: 'John' });

      expect(wrapper.emitted('update:filters')[0]).toEqual([
        { firstName: 'John' },
      ]);
    });

    it('should flatten fields nested on several levels', () => {
      wrapper = shallowMount(AdvancedSearchCard, {
        props: {
          ...defaultProps,
          fields: [...fields, ...deepFields],
          advancedFieldsNames: [
            'extraParameters.fullname.firstname',
            'extraParameters.fullname.lastname',
          ],
        },
      });

      wrapper.vm.onFilterChange({
        extraParameters: { fullname: { firstname: 'John', lastname: 'Doe' } },
      });

      expect(wrapper.emitted('update:filters')[0]).toEqual([
        {
          'extraParameters.fullname.firstname': 'John',
          'extraParameters.fullname.lastname': 'Doe',
        },
      ]);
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

    it('should evaluate its ACL rule with an empty entity when it has none', async () => {
      await wrapper.setProps({ acl: ['allowed'] });

      expect(wrapper.vm.isAllowedByAcl).toBe(true);
      expect(mockIsAllowed).toHaveBeenCalledWith(['allowed'], {});
    });

    it('should be hidden when its ACL rule is refused', async () => {
      await wrapper.setProps({ acl: ['refused'] });

      expect(wrapper.vm.isAllowedByAcl).toBe(false);
    });

    it('should emit the received filters without the filters of its fields at once when its ACL rule is refused', () => {
      wrapper = shallowMount(AdvancedSearchCard, {
        props: {
          ...defaultProps,
          acl: ['refused'],
          filters: { firstName: 'John', email: 'john@example.com' },
        },
      });

      expect(wrapper.vm.refusedFields(wrapper.vm.localFilters)).toEqual(fields);
      expect(wrapper.emitted('update:filters')).toEqual([[{}]]);
    });

    it('should clear the filters of its fields when its ACL rule becomes refused', async () => {
      await wrapper.setProps({ filters: { firstName: 'John' } });

      await wrapper.setProps({ acl: ['refused'] });

      expect(wrapper.emitted('update:filters')).toEqual([[{}]]);
    });

    it('should not emit the filters when its ACL rule is refused and its fields hold no value', async () => {
      await wrapper.setProps({ acl: ['refused'] });

      expect(wrapper.emitted('update:filters')).toBeUndefined();
    });
  });
});
