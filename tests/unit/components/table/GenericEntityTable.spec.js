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
import GenericEntityTable from '../../../../src/components/table/GenericEntityTable.vue';

const mockFormatValue = vi.fn(() => 'formatted-value');
const mockHasZoneEntries = vi.fn(() => false);

const mockIsAllowed = vi.fn((acl) => !acl?.includes('refused'));

vi.mock('@linagora/lin-pulsar-core', async () => {
  const { getNestedValue } = await vi.importActual('@linagora/lin-pulsar-core');
  return {
    useLinPulsarAcl: () => ({ isAllowed: mockIsAllowed }),
    getNestedValue,
    LinPulsarZoneRenderer: {
      name: 'LinPulsarZoneRenderer',
      template: '<div />',
    },
    useLinPulsarZoneStore: () => ({
      hasZoneEntries: mockHasZoneEntries,
    }),
    useScopedI18n: () => ({
      t: vi.fn((v) => v),
      translateOrDefault: vi.fn((v) => v),
    }),
    useUiDesign: () => ({
      ui: vi.fn(() => ({})),
    }),
    useValueFormatter: () => ({
      formatValue: mockFormatValue,
    }),
  };
});

describe('Test component: GenericEntityTable', () => {
  let wrapper;

  const defaultProps = {
    uiNamespace: 'test-namespace',
    i18nScope: 'test-scope',
    columns: [
      { name: 'name', label: 'Name', field: 'name' },
      { name: 'table_actions', label: 'Actions', field: 'name' },
    ],
    rows: [{ id: '1', name: 'Entity 1' }],
  };

  /**
   * Mounts the component with the given slots.
   * @param slots - Slots to provide to the component.
   * @returns The component wrapper.
   */
  function mountWithSlots(slots = {}) {
    return shallowMount(GenericEntityTable, {
      props: defaultProps,
      slots,
    });
  }

  beforeEach(() => {
    vi.clearAllMocks();
    mockHasZoneEntries.mockReturnValue(false);
  });

  describe('Test props: rowKey', () => {
    it('should use default value', () => {
      wrapper = mountWithSlots();

      expect(wrapper.vm.rowKey).toEqual('id');
    });

    it('should use provided value', () => {
      wrapper = shallowMount(GenericEntityTable, {
        props: { ...defaultProps, rowKey: 'name' },
      });

      expect(wrapper.vm.rowKey).toEqual('name');
    });
  });

  describe('Test computed: hasActionScope', () => {
    it('should be false when the actions scope is not provided', () => {
      wrapper = mountWithSlots({ body: '<tr />' });

      expect(wrapper.vm.hasActionScope).toEqual(false);
    });

    it('should be true when the actions scope is provided', () => {
      wrapper = mountWithSlots({ actions: '<button />' });

      expect(wrapper.vm.hasActionScope).toEqual(true);
    });
  });

  describe('Test computed: forwardedSlotNames', () => {
    it('should forward non action scope slots to the underlying table', () => {
      wrapper = mountWithSlots({
        body: '<tr />',
        'top-row': '<tr />',
      });

      expect(wrapper.vm.forwardedSlotNames).toEqual(['body', 'top-row']);
    });

    it('should not forward the actions scope to the underlying table', () => {
      wrapper = mountWithSlots({
        actions: '<button />',
        'top-row': '<tr />',
      });

      expect(wrapper.vm.forwardedSlotNames).toEqual(['top-row']);
    });
  });

  describe('Test computed: zoneColumnNames', () => {
    it('should check the zone of each column against the store', () => {
      wrapper = mountWithSlots();

      expect(wrapper.vm.zoneColumnNames).toEqual([]);
      expect(mockHasZoneEntries).toHaveBeenCalledWith(
        'test-namespace.columns.name'
      );
      expect(mockHasZoneEntries).toHaveBeenCalledWith(
        'test-namespace.columns.table_actions'
      );
    });

    it('should include the columns whose zone has registered entries', () => {
      mockHasZoneEntries.mockImplementation(
        (zone) => zone === 'test-namespace.columns.name'
      );

      wrapper = mountWithSlots();

      expect(wrapper.vm.zoneColumnNames).toEqual(['name']);
    });

    it('should let a parent body-cell slot take precedence over the zone', () => {
      mockHasZoneEntries.mockReturnValue(true);

      wrapper = mountWithSlots({ 'body-cell-name': '<td />' });

      expect(wrapper.vm.zoneColumnNames).toEqual(['table_actions']);
    });

    it('should let the actions scope take precedence over a zone on the actions column', () => {
      mockHasZoneEntries.mockReturnValue(true);

      wrapper = mountWithSlots({ actions: '<button />' });

      expect(wrapper.vm.zoneColumnNames).toEqual(['name']);
    });
  });

  describe('Test computed: cellEntities', () => {
    const row = {
      id: '123',
      data: { items: [{ name: 'Item A' }, { name: 'Item B' }] },
    };

    /**
     * Mounts the component with a single column and the multi-item row.
     * @param column - Column configuration merged into the base column.
     * @returns The component wrapper.
     */
    function mountWithColumn(column = {}) {
      return shallowMount(GenericEntityTable, {
        props: {
          ...defaultProps,
          rows: [row],
          columns: [{ name: 'items', label: 'Items', field: 'id', ...column }],
        },
      });
    }

    it('should map each row to itself for a regular zone column', () => {
      mockHasZoneEntries.mockReturnValue(true);

      wrapper = mountWithColumn();

      expect(wrapper.vm.cellEntities.get('123')).toEqual({
        items: [row],
      });
    });

    it('should ignore the columns rendered without a zone', () => {
      wrapper = mountWithColumn();

      expect(wrapper.vm.cellEntities.get('123')).toEqual({});
    });

    it('should map a multi-item column to the items resolved from the path', () => {
      mockHasZoneEntries.mockReturnValue(true);

      wrapper = mountWithColumn({
        multiItem: true,
        itemPath: 'entity.data.items',
      });

      expect(wrapper.vm.cellEntities.get('123')).toEqual({
        items: [{ name: 'Item A' }, { name: 'Item B' }],
      });
    });

    it('should map no entity when the resolved value is not an array', () => {
      mockHasZoneEntries.mockReturnValue(true);

      wrapper = mountWithColumn({ multiItem: true, itemPath: 'entity.data' });

      expect(wrapper.vm.cellEntities.get('123')).toEqual({
        items: [],
      });
    });

    it('should map no entity when the path does not resolve', () => {
      mockHasZoneEntries.mockReturnValue(true);

      wrapper = mountWithColumn({
        multiItem: true,
        itemPath: 'entity.missing.items',
      });

      expect(wrapper.vm.cellEntities.get('123')).toEqual({
        items: [],
      });
    });

    it('should map no entity when the path is not provided', () => {
      mockHasZoneEntries.mockReturnValue(true);

      wrapper = mountWithColumn({ multiItem: true });

      expect(wrapper.vm.cellEntities.get('123')).toEqual({
        items: [],
      });
    });
  });

  describe('Test computed: columns', () => {
    const plainColumn = { name: 'name', label: 'Name', field: 'name' };

    const createdAtColumn = {
      name: 'createdAt',
      label: 'Created',
      field: 'createdAt',
      align: 'right',
      formatter: 'toDate',
      formatOptions: { formatKey: 'application.dateTimeFormat' },
    };

    const updatedAtColumn = {
      name: 'updatedAt',
      label: 'Updated',
      field: 'updatedAt',
      formatter: 'toDate',
      formatOptions: { formatKey: 'application.dateFormat' },
    };

    it('should forward columns without a formatter untouched', () => {
      const wrapper = shallowMount(GenericEntityTable, {
        props: { ...defaultProps, columns: [plainColumn] },
      });

      expect(wrapper.vm.columns[0]).toEqual(plainColumn);
    });

    it('should format each column with its own formatter and options', () => {
      const wrapper = shallowMount(GenericEntityTable, {
        props: {
          ...defaultProps,
          columns: [plainColumn, createdAtColumn, updatedAtColumn],
        },
      });

      const computedColumns = wrapper.vm.columns;
      expect(computedColumns).toHaveLength(3);

      computedColumns[1].format('2026-07-30');
      computedColumns[2].format('2026-08-15');

      expect(mockFormatValue).toHaveBeenCalledTimes(2);
      expect(mockFormatValue).toHaveBeenNthCalledWith(
        1,
        '2026-07-30',
        'toDate',
        createdAtColumn.formatOptions
      );
      expect(mockFormatValue).toHaveBeenNthCalledWith(
        2,
        '2026-08-15',
        'toDate',
        updatedAtColumn.formatOptions
      );
    });

    it('should return the formatted value produced by the shared formatter', () => {
      const wrapper = shallowMount(GenericEntityTable, {
        props: { ...defaultProps, columns: [createdAtColumn] },
      });

      expect(wrapper.vm.columns[0].format('2026-07-30')).toBe(
        'formatted-value'
      );
    });

    it('should copy the column properties without mutating the provided ones', () => {
      const columns = [{ ...createdAtColumn }];
      const wrapper = shallowMount(GenericEntityTable, {
        props: { ...defaultProps, columns },
      });

      expect(wrapper.vm.columns[0]).toMatchObject(createdAtColumn);
      expect(columns[0]).not.toHaveProperty('format');
    });

    it('should resolve a nested attribute field against the row', () => {
      const nestedColumn = {
        name: 'extraParameters.login',
        label: 'Login',
        field: 'extraParameters.login',
      };
      const wrapper = shallowMount(GenericEntityTable, {
        props: { ...defaultProps, columns: [nestedColumn] },
      });

      const { field } = wrapper.vm.columns[0];
      expect(field).toBeTypeOf('function');
      expect(field({ extraParameters: { login: 'jdoe' } })).toBe('jdoe');
      expect(field({})).toBeUndefined();
    });

    it('should keep a flat string field untouched', () => {
      const wrapper = shallowMount(GenericEntityTable, {
        props: { ...defaultProps, columns: [plainColumn] },
      });

      expect(wrapper.vm.columns[0].field).toBe('name');
    });
  });

  describe('Test ACL', () => {
    it('should be displayed without ACL rule', () => {
      wrapper = mountWithSlots();

      expect(wrapper.vm.isAllowedByAcl).toBe(true);
    });

    it('should be displayed when its ACL rule is allowed, evaluated with its entity', async () => {
      wrapper = mountWithSlots();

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
      wrapper = mountWithSlots();

      await wrapper.setProps({ acl: ['allowed'] });

      expect(wrapper.vm.isAllowedByAcl).toBe(true);
      expect(mockIsAllowed).toHaveBeenCalledWith(['allowed'], {});
    });

    it('should be hidden when its ACL rule is refused', async () => {
      wrapper = mountWithSlots();

      await wrapper.setProps({ acl: ['refused'] });

      expect(wrapper.vm.isAllowedByAcl).toBe(false);
    });
  });
});
