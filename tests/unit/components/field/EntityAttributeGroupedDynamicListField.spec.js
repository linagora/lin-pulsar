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

import { flushPromises, shallowMount } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import EntityAttributeGroupedDynamicListField from '../../../../src/components/field/EntityAttributeGroupedDynamicListField.vue';

const mockUi = vi.fn(() => ({}));
const mockTranslateOrDefault = vi.fn((defaultValue) => defaultValue);
const mockRequiredRule = vi.fn(() => true);
const mockApiRule = vi.fn(() => true);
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
    useUiDesign: () => ({ ui: mockUi }),
    useScopedI18n: () => ({
      translateOrDefault: mockTranslateOrDefault,
      t: (key) => key,
    }),
    useQuasarRules: (...args) => {
      mockUseQuasarRules(...args);
      const [, definition] = args;
      return [
        ...(definition.required ? [mockRequiredRule] : []),
        ...(definition.hasValidations ? [mockApiRule] : []),
      ];
    },
    useNunjucks: () => ({
      renderString: (value, context) =>
        value.replace(
          /\{\{\s*([\w.]+)\s*\}\}/g,
          (_, path) =>
            path.split('.').reduce((acc, key) => acc?.[key], context) ?? ''
        ),
    }),
  };
});

const mockFetchAllPages = vi.fn();
const mockResetValidation = vi.fn();

vi.mock('../../../../src/services/paginationService', () => ({
  fetchAllPages: (...args) => mockFetchAllPages(...args),
}));

describe('Test component: EntityAttributeGroupedDynamicListField', () => {
  let wrapper;
  let mountingOptions;

  const teamList = [
    { id: 'TEAM_42', name: 'Support', code: 'SUP-01' },
    { id: 43, name: 'Sales', code: 'SAL-02' },
  ];

  /**
   * Builds the mounting options of the field.
   * @param inputSettings - Settings merged into the default ones.
   * @param entity - Attributes merged into the default entity.
   * @returns The mounting options.
   */
  const buildOptions = (inputSettings = {}, entity = {}) => ({
    props: {
      uiNamespace: 'namespace',
      instanceId: 'id',
      i18nScope: 'scope',
      definition: {
        name: 'teamRoles',
        type: 'Array',
        required: false,
        hasValidations: false,
        input: 'GroupedDynamicList',
        inputSettings: {
          items: 'teams',
          itemLabel: '{{ item.name }}',
          field: {
            route: '/api/teams/{{ item.id }}/roles',
            optionLabel: '{{ name }}',
            optionValue: '{{ id }}',
            loadOnOpen: true,
          },
          ...inputSettings,
        },
      },
      entity: { name: 'entity-name', teams: teamList, ...entity },
    },
  });

  beforeEach(() => {
    vi.clearAllMocks();
    mockTranslateOrDefault.mockImplementation((defaultValue) => defaultValue);
    mountingOptions = buildOptions();
  });

  describe('Test computed: rows', () => {
    it('should list one row per item of the collection, with its rendered label', () => {
      wrapper = shallowMount(
        EntityAttributeGroupedDynamicListField,
        mountingOptions
      );

      expect(
        wrapper.vm.rows.map(({ key, label, caption }) => ({
          key,
          label,
          caption,
        }))
      ).toEqual([
        { key: 'TEAM_42', label: 'Support', caption: '' },
        { key: '43', label: 'Sales', caption: '' },
      ]);
    });

    it('should render the caption with the entity and the item', () => {
      mountingOptions = buildOptions({
        itemCaption: '{{ item.code }} - {{ entity.name }}',
      });
      wrapper = shallowMount(
        EntityAttributeGroupedDynamicListField,
        mountingOptions
      );

      expect(wrapper.vm.rows[0].caption).toEqual('SUP-01 - entity-name');
    });

    it('should read the item key from itemKey', () => {
      mountingOptions = buildOptions({ itemKey: 'code' });
      wrapper = shallowMount(
        EntityAttributeGroupedDynamicListField,
        mountingOptions
      );

      expect(wrapper.vm.rows.map((row) => row.key)).toEqual([
        'SUP-01',
        'SAL-02',
      ]);
    });

    it('should skip the items that are not objects or have no key', () => {
      mountingOptions = buildOptions(
        {},
        {
          teams: [
            null,
            'TEAM_1',
            { name: 'No key' },
            { id: '', name: 'Empty key' },
            { id: 0, name: 'Zero key' },
            teamList[0],
          ],
        }
      );
      wrapper = shallowMount(
        EntityAttributeGroupedDynamicListField,
        mountingOptions
      );

      expect(wrapper.vm.rows.map((row) => row.key)).toEqual(['0', 'TEAM_42']);
      expect(wrapper.emitted('update:entity')[0][0].teamRoles).toEqual([
        { id: 0, values: [] },
        { id: 'TEAM_42', values: [] },
      ]);
    });

    it('should list an item once when an earlier item holds its key', () => {
      mountingOptions = buildOptions(
        {},
        {
          teams: [
            teamList[0],
            { ...teamList[0], name: 'Duplicate' },
            { id: 43, name: 'Sales' },
          ],
        }
      );
      wrapper = shallowMount(
        EntityAttributeGroupedDynamicListField,
        mountingOptions
      );

      expect(wrapper.vm.rows.map((row) => row.key)).toEqual(['TEAM_42', '43']);
      expect(wrapper.emitted('update:entity')[0][0].teamRoles).toEqual([
        { id: 'TEAM_42', values: [] },
        { id: 43, values: [] },
      ]);
    });

    it('should list no row when the collection is missing or is not an array', () => {
      mountingOptions = buildOptions({}, { teams: 'none' });
      wrapper = shallowMount(
        EntityAttributeGroupedDynamicListField,
        mountingOptions
      );

      expect(wrapper.vm.rows).toEqual([]);
      expect(wrapper.vm.isEmpty).toBe(true);
    });

    it('should read the collection from a nested path', () => {
      mountingOptions = buildOptions(
        { items: 'department.teams' },
        { department: { teams: [teamList[0]] } }
      );
      wrapper = shallowMount(
        EntityAttributeGroupedDynamicListField,
        mountingOptions
      );

      expect(wrapper.vm.rows.map((row) => row.key)).toEqual(['TEAM_42']);
    });
  });

  describe('Test value', () => {
    it('should start every item with an empty selection, keyed by id and values', () => {
      wrapper = shallowMount(
        EntityAttributeGroupedDynamicListField,
        mountingOptions
      );

      expect(wrapper.emitted('update:entity')[0][0].teamRoles).toEqual([
        { id: 'TEAM_42', values: [] },
        { id: 43, values: [] },
      ]);
    });

    it('should name the key and the values with keyProperty and valuesProperty', () => {
      mountingOptions = buildOptions({
        keyProperty: 'teamId',
        valuesProperty: 'roleIds',
      });
      wrapper = shallowMount(
        EntityAttributeGroupedDynamicListField,
        mountingOptions
      );

      expect(wrapper.emitted('update:entity')[0][0].teamRoles).toEqual([
        { teamId: 'TEAM_42', roleIds: [] },
        { teamId: 43, roleIds: [] },
      ]);
    });

    it('should keep the stored selections, matching a numeric key with a string one', () => {
      mountingOptions = buildOptions(
        {},
        {
          teamRoles: [
            { id: '43', values: ['ROLE_3'] },
            { id: 'TEAM_42', values: ['ROLE_1', 'ROLE_2'] },
          ],
        }
      );
      wrapper = shallowMount(
        EntityAttributeGroupedDynamicListField,
        mountingOptions
      );

      expect(wrapper.vm.value).toEqual([
        { id: 'TEAM_42', values: ['ROLE_1', 'ROLE_2'] },
        { id: '43', values: ['ROLE_3'] },
      ]);
    });

    it('should not emit when the stored entries match in another order, with other properties', () => {
      mountingOptions = buildOptions(
        {},
        {
          teamRoles: [
            { values: ['ROLE_3'], id: '43', label: 'Sales' },
            { id: 'TEAM_42', values: ['ROLE_1'] },
          ],
        }
      );
      wrapper = shallowMount(
        EntityAttributeGroupedDynamicListField,
        mountingOptions
      );

      expect(wrapper.emitted('update:entity')).toBeUndefined();
    });

    it('should keep the other properties of the stored entries when the collection changes', async () => {
      mountingOptions = buildOptions(
        {},
        {
          teamRoles: [
            { id: 'TEAM_42', values: ['ROLE_1'], label: 'Support' },
            { id: '43', values: [], label: 'Sales' },
          ],
        }
      );
      wrapper = shallowMount(
        EntityAttributeGroupedDynamicListField,
        mountingOptions
      );

      await wrapper.setProps({
        entity: {
          ...mountingOptions.props.entity,
          teams: [...teamList, { id: 'TEAM_44', name: 'Marketing' }],
        },
      });

      expect(wrapper.emitted('update:entity')[0][0].teamRoles).toEqual([
        { id: 'TEAM_42', values: ['ROLE_1'], label: 'Support' },
        { id: '43', values: [], label: 'Sales' },
        { id: 'TEAM_44', values: [] },
      ]);
    });

    it('should prune the selections of items no longer in the collection', () => {
      mountingOptions = buildOptions(
        {},
        {
          teamRoles: [
            { id: 'TEAM_42', values: ['ROLE_1'] },
            { id: 'TEAM_99', values: ['ROLE_9'] },
          ],
        }
      );
      wrapper = shallowMount(
        EntityAttributeGroupedDynamicListField,
        mountingOptions
      );

      expect(wrapper.emitted('update:entity')[0][0].teamRoles).toEqual([
        { id: 'TEAM_42', values: ['ROLE_1'] },
        { id: 43, values: [] },
      ]);
    });

    it('should not emit when the stored value already matches the collection', () => {
      mountingOptions = buildOptions(
        {},
        {
          teamRoles: [
            { id: 'TEAM_42', values: ['ROLE_1'] },
            { id: 43, values: [] },
          ],
        }
      );
      wrapper = shallowMount(
        EntityAttributeGroupedDynamicListField,
        mountingOptions
      );

      expect(wrapper.emitted('update:entity')).toBeUndefined();
    });

    it('should store an empty array when the collection is empty and nothing is stored', () => {
      mountingOptions = buildOptions({}, { teams: [] });
      wrapper = shallowMount(
        EntityAttributeGroupedDynamicListField,
        mountingOptions
      );

      expect(wrapper.emitted('update:entity')[0][0].teamRoles).toEqual([]);
    });

    it('should ignore stored entries that are not objects', () => {
      mountingOptions = buildOptions(
        {},
        {
          teamRoles: [null, 'TEAM_42', { id: 'TEAM_42', values: 'ROLE_1' }],
        }
      );
      wrapper = shallowMount(
        EntityAttributeGroupedDynamicListField,
        mountingOptions
      );

      expect(wrapper.emitted('update:entity')[0][0].teamRoles).toEqual([
        { id: 'TEAM_42', values: [] },
        { id: 43, values: [] },
      ]);
    });

    it('should leave the stored value alone when the collection is not an array', () => {
      mountingOptions = buildOptions(
        {},
        {
          teams: undefined,
          teamRoles: [{ id: 'TEAM_42', values: ['ROLE_1'] }],
        }
      );
      wrapper = shallowMount(
        EntityAttributeGroupedDynamicListField,
        mountingOptions
      );

      expect(wrapper.emitted('update:entity')).toBeUndefined();
    });

    it('should follow a collection that changes', async () => {
      mountingOptions = buildOptions(
        {},
        {
          teamRoles: [
            { id: 'TEAM_42', values: ['ROLE_1'] },
            { id: 43, values: [] },
          ],
        }
      );
      wrapper = shallowMount(
        EntityAttributeGroupedDynamicListField,
        mountingOptions
      );

      await wrapper.setProps({
        entity: {
          ...mountingOptions.props.entity,
          teams: [teamList[0], { id: 'TEAM_44', name: 'Marketing' }],
        },
      });

      expect(wrapper.emitted('update:entity')[0][0].teamRoles).toEqual([
        { id: 'TEAM_42', values: ['ROLE_1'] },
        { id: 'TEAM_44', values: [] },
      ]);
    });

    it('should keep the selected values while another attribute changes, so that they are not validated again', async () => {
      mountingOptions = buildOptions(
        {},
        {
          teamRoles: [
            { id: 'TEAM_42', values: ['ROLE_1'] },
            { id: 43, values: ['ROLE_3'] },
          ],
        }
      );
      wrapper = shallowMount(
        EntityAttributeGroupedDynamicListField,
        mountingOptions
      );
      const selectedValues = wrapper.vm.selectedValues;

      await wrapper.setProps({
        entity: { ...mountingOptions.props.entity, name: 'renamed' },
      });

      expect(wrapper.vm.selectedValues).toBe(selectedValues);
    });

    it('should list every selected value for the rules', () => {
      mountingOptions = buildOptions(
        {},
        {
          teamRoles: [
            { id: 'TEAM_42', values: ['ROLE_1', 'ROLE_2'] },
            { id: 43, values: ['ROLE_3'] },
          ],
        }
      );
      wrapper = shallowMount(
        EntityAttributeGroupedDynamicListField,
        mountingOptions
      );

      expect(wrapper.vm.selectedValues).toEqual(['ROLE_1', 'ROLE_2', 'ROLE_3']);
    });
  });

  describe('Test setting: itemsRoute', () => {
    const stored = [
      { id: 'TEAM_42', values: ['ROLE_1'] },
      { id: 43, values: ['ROLE_3'] },
    ];

    /**
     * Mounts the field with an `itemsRoute` depending on the structure of the entity.
     * @param entity - The entity of the form.
     * @param inputSettings - Settings merged into the ones of the route.
     * @param props - Props merged into the default ones.
     */
    const mountWithRoute = (entity, inputSettings = {}, props = {}) => {
      const options = buildOptions({
        items: undefined,
        itemsRoute: '/structures/{{ entity.structureId }}/teams',
        itemsRouteDependencies: ['entity.structureId'],
        ...inputSettings,
      });
      wrapper = shallowMount(EntityAttributeGroupedDynamicListField, {
        props: { ...options.props, entity, ...props },
        global: {
          stubs: {
            QField: {
              template: '<div />',
              methods: { resetValidation: mockResetValidation },
            },
          },
        },
      });
    };

    /**
     * Gives the field a new entity, and lets the loads it starts end.
     * @param entity - The entity of the form.
     */
    const setEntity = async (entity) => {
      await wrapper.setProps({ entity });
      await flushPromises();
    };

    const rowKeys = () => wrapper.vm.rows.map((row) => row.key);
    const lastValue = () =>
      wrapper.emitted('update:entity')?.at(-1)[0].teamRoles;

    beforeEach(() => {
      mockFetchAllPages.mockReset();
      mockFetchAllPages.mockResolvedValue(teamList);
    });

    it('should request nothing and show the empty message while a dependency is empty', async () => {
      mountWithRoute({ structureId: '' });
      await flushPromises();

      expect(mockFetchAllPages).not.toHaveBeenCalled();
      expect(wrapper.vm.isEmpty).toBe(true);
      expect(wrapper.vm.isLoading).toBe(false);
    });

    it('should not emit on mount while a dependency is empty and nothing is stored', () => {
      mountWithRoute({});

      expect(wrapper.emitted('update:entity')).toBeUndefined();
    });

    it('should empty the stored value and the rows when a dependency becomes empty', async () => {
      mountWithRoute({ structureId: 'S1', teamRoles: stored });
      await flushPromises();
      await setEntity({ structureId: null, teamRoles: stored });

      expect(lastValue()).toEqual([]);
      expect(rowKeys()).toEqual([]);
      expect(wrapper.vm.isEmpty).toBe(true);
    });

    it('should load every page of the route with the default size, without writing the items in the entity', async () => {
      mountWithRoute({ structureId: 'S1' });
      expect(wrapper.vm.isLoading).toBe(true);
      expect(wrapper.vm.isEmpty).toBe(false);
      await flushPromises();

      expect(mockFetchAllPages).toHaveBeenCalledExactlyOnceWith(
        '/structures/S1/teams',
        100,
        expect.any(AbortSignal),
        { isStrict: true }
      );
      expect(wrapper.vm.isLoading).toBe(false);
      expect(rowKeys()).toEqual(['TEAM_42', '43']);
      expect(wrapper.emitted('update:entity')).toEqual([
        [
          {
            structureId: 'S1',
            teamRoles: [
              { id: 'TEAM_42', values: [] },
              { id: 43, values: [] },
            ],
          },
        ],
      ]);
    });

    it('should request pages of itemsSize items', async () => {
      mountWithRoute({ structureId: 'S1' }, { itemsSize: 10 });

      expect(mockFetchAllPages.mock.calls[0][1]).toBe(10);
    });

    it('should load a route without dependency, and prefer it to items', async () => {
      mountWithRoute(
        { teams: [{ id: 'OTHER' }] },
        {
          items: 'teams',
          itemsRoute: '/teams',
          itemsRouteDependencies: undefined,
        }
      );
      await flushPromises();

      expect(mockFetchAllPages.mock.calls[0][0]).toEqual('/teams');
      expect(rowKeys()).toEqual(['TEAM_42', '43']);
    });

    it('should show the empty message when the route returns no item', async () => {
      mockFetchAllPages.mockResolvedValue([]);
      mountWithRoute({ structureId: 'S1', teamRoles: stored });
      await flushPromises();

      expect(wrapper.vm.isEmpty).toBe(true);
      expect(lastValue()).toEqual([]);
    });

    it('should not load again when another attribute changes', async () => {
      mountWithRoute({ structureId: 'S1', teamRoles: stored });
      await flushPromises();
      await setEntity({ structureId: 'S1', name: 'new', teamRoles: stored });

      expect(mockFetchAllPages).toHaveBeenCalledOnce();
      expect(wrapper.emitted('update:entity')).toBeUndefined();
    });

    it('should keep the value of an entity loaded after the field is mounted', async () => {
      mountWithRoute({});
      await setEntity({ structureId: 'S1', teamRoles: stored });

      expect(rowKeys()).toEqual(['TEAM_42', '43']);
      expect(wrapper.emitted('update:entity')).toBeUndefined();
    });

    it('should drop the selections of the items a new route does not return, once it is loaded', async () => {
      mountWithRoute({ structureId: 'S1', teamRoles: stored });
      await flushPromises();

      let resolve;
      mockFetchAllPages.mockReturnValue(new Promise((r) => (resolve = r)));
      await setEntity({ structureId: 'S2', teamRoles: stored });

      expect(mockFetchAllPages.mock.calls[1][0]).toEqual(
        '/structures/S2/teams'
      );
      expect(rowKeys()).toEqual(['TEAM_42', '43']);
      expect(wrapper.emitted('update:entity')).toBeUndefined();

      resolve([teamList[0], { id: 'TEAM_44' }]);
      await flushPromises();

      expect(rowKeys()).toEqual(['TEAM_42', 'TEAM_44']);
      expect(lastValue()).toEqual([
        { id: 'TEAM_42', values: ['ROLE_1'] },
        { id: 'TEAM_44', values: [] },
      ]);
    });

    it('should keep the other selections when a list clears its own while the items load', async () => {
      mountWithRoute({ structureId: 'S1', teamRoles: stored });
      await flushPromises();
      mockFetchAllPages.mockReturnValue(new Promise(() => {}));
      await setEntity({ structureId: 'S2', teamRoles: stored });

      wrapper.vm.updateRow(wrapper.vm.rows[0], { field: [] });

      expect(lastValue()).toEqual([{ id: 'TEAM_42', values: [] }, stored[1]]);
    });

    it.each([
      ['succeeds', (settle) => settle.resolve([{ id: 'STALE' }])],
      ['fails', (settle) => settle.reject(new Error('late'))],
    ])(
      'should ignore the load of a previous route that %s late',
      async (_, end) => {
        let settle;
        mockFetchAllPages.mockReturnValueOnce(
          new Promise((resolve, reject) => (settle = { resolve, reject }))
        );
        mountWithRoute({ structureId: 'S1' });
        const signal = mockFetchAllPages.mock.calls[0][2];
        await setEntity({ structureId: 'S2' });
        end(settle);
        await flushPromises();

        expect(signal.aborted).toBe(true);
        expect(rowKeys()).toEqual(['TEAM_42', '43']);
        expect(wrapper.vm.error).toBeNull();
      }
    );

    it('should ignore a load ending after its dependency became empty', async () => {
      let resolve;
      mockFetchAllPages.mockReturnValue(new Promise((r) => (resolve = r)));
      mountWithRoute({ structureId: 'S1' });
      await setEntity({ structureId: '' });
      resolve(teamList);
      await flushPromises();

      expect(rowKeys()).toEqual([]);
      expect(wrapper.vm.isLoading).toBe(false);
    });

    it('should show fetchError and keep the stored value when the load fails', async () => {
      mountWithRoute({ structureId: 'S1', teamRoles: stored });
      await flushPromises();
      mockFetchAllPages.mockRejectedValueOnce(new Error('failed'));
      await setEntity({ structureId: 'S2', teamRoles: stored });

      expect(wrapper.vm.error).toEqual(
        'validation.groupedDynamicList.fetchError'
      );
      expect(wrapper.vm.isLoading).toBe(false);
      expect(wrapper.vm.isEmpty).toBe(false);
      expect(rowKeys()).toEqual([]);
      expect(wrapper.vm.selectedValues).toEqual(['ROLE_1', 'ROLE_3']);
      expect(wrapper.emitted('update:entity')).toBeUndefined();

      await setEntity({ structureId: 'S3', teamRoles: stored });

      expect(wrapper.vm.error).toBeNull();
      expect(rowKeys()).toEqual(['TEAM_42', '43']);
    });

    it('should validate no malformed stored entry while the items are unknown', () => {
      mockFetchAllPages.mockReturnValue(new Promise(() => {}));
      mountWithRoute({
        structureId: 'S1',
        teamRoles: [null, 'TEAM_42', { id: 43 }, stored[0]],
      });

      expect(wrapper.vm.selectedValues).toEqual(['ROLE_1']);
    });

    it('should load nothing while the ACL refuses the field, then load once it is displayed', async () => {
      mountWithRoute(
        { structureId: 'S1', teamRoles: stored },
        {},
        { acl: ['refused'] }
      );
      await flushPromises();

      expect(mockFetchAllPages).not.toHaveBeenCalled();
      expect(wrapper.emitted('update:entity')).toBeUndefined();

      await wrapper.setProps({ acl: ['allowed'] });
      await flushPromises();
      await wrapper.setProps({ acl: ['refused'] });
      await wrapper.setProps({ acl: ['allowed'] });

      expect(mockFetchAllPages).toHaveBeenCalledOnce();
      expect(rowKeys()).toEqual(['TEAM_42', '43']);
    });

    it('should empty the stored value when the route changes while the ACL refuses the field', async () => {
      mountWithRoute(
        { structureId: 'S1', teamRoles: stored },
        {},
        { acl: ['refused'] }
      );
      await setEntity({ structureId: 'S2', teamRoles: stored });

      expect(mockFetchAllPages).not.toHaveBeenCalled();
      expect(lastValue()).toEqual([]);
    });

    it('should require a selection while the items are unknown, not while a dependency is empty', async () => {
      mockFetchAllPages.mockRejectedValue(new Error('failed'));
      mountWithRoute({});
      await wrapper.setProps({
        definition: { ...wrapper.props('definition'), required: true },
      });
      expect(wrapper.vm.rules).toHaveLength(0);

      await setEntity({ structureId: 'S1' });
      expect(wrapper.vm.error).not.toBeNull();
      expect(wrapper.vm.rules).toHaveLength(1);
    });

    it('should empty the stored value again when another field gives it back while the field is hidden', async () => {
      mountWithRoute(
        { structureId: 'S1', teamRoles: stored },
        {},
        { acl: ['refused'] }
      );
      await setEntity({ structureId: 'S2', teamRoles: stored });
      await setEntity({ structureId: 'S2', teamRoles: [] });
      await setEntity({ structureId: 'S2', teamRoles: stored, unit: null });

      expect(wrapper.emitted('update:entity')).toHaveLength(2);
      expect(lastValue()).toEqual([]);
    });

    it('should emit nothing when the route changes while the field is hidden and nothing is stored', async () => {
      mountWithRoute({ structureId: 'S1' }, {}, { acl: ['refused'] });
      await setEntity({ structureId: 'S2' });

      expect(wrapper.emitted('update:entity')).toBeUndefined();
    });

    it('should cancel its load when the ACL refuses the field, then load again once it is displayed', async () => {
      let resolve;
      mockFetchAllPages.mockReturnValueOnce(new Promise((r) => (resolve = r)));
      mountWithRoute({ structureId: 'S1', teamRoles: stored });
      await wrapper.setProps({ acl: ['refused'] });
      resolve([]);
      await flushPromises();

      expect(mockFetchAllPages.mock.calls[0][2].aborted).toBe(true);
      expect(wrapper.vm.isLoading).toBe(false);
      expect(wrapper.emitted('update:entity')).toBeUndefined();

      await wrapper.setProps({ acl: ['allowed'] });
      await flushPromises();

      expect(mockFetchAllPages).toHaveBeenCalledTimes(2);
      expect(rowKeys()).toEqual(['TEAM_42', '43']);
    });

    it('should drop the selections of the previous route when the field is hidden before the new items are loaded', async () => {
      mountWithRoute({ structureId: 'S1', teamRoles: stored });
      await flushPromises();
      mockFetchAllPages.mockReturnValue(new Promise(() => {}));
      await setEntity({ structureId: 'S2', teamRoles: stored });
      await wrapper.setProps({ acl: ['refused'] });

      expect(lastValue()).toEqual([]);
      expect(rowKeys()).toEqual([]);
    });

    it('should load again after a failure once it is displayed again', async () => {
      mockFetchAllPages.mockRejectedValueOnce(new Error('failed'));
      mountWithRoute({ structureId: 'S1', teamRoles: stored });
      await flushPromises();
      await wrapper.setProps({ acl: ['refused'] });
      await wrapper.setProps({ acl: ['allowed'] });
      await flushPromises();

      expect(wrapper.vm.error).toBeNull();
      expect(rowKeys()).toEqual(['TEAM_42', '43']);
      expect(wrapper.emitted('update:entity')).toBeUndefined();
    });

    it('should not show the rows of an earlier route once its dependency was emptied', async () => {
      mountWithRoute({ structureId: 'S1' });
      await flushPromises();
      await setEntity({ structureId: '' });
      mockFetchAllPages.mockReturnValue(new Promise(() => {}));
      await setEntity({ structureId: 'S2' });

      expect(rowKeys()).toEqual([]);
    });

    it('should request nothing when the route renders blank', async () => {
      mountWithRoute(
        { structureId: '' },
        { itemsRoute: ' {{ entity.structureId }} ', itemsRouteDependencies: [] }
      );
      await flushPromises();

      expect(mockFetchAllPages).not.toHaveBeenCalled();
      expect(wrapper.vm.isEmpty).toBe(true);
    });

    it('should keep the selections given with another route by a new entity', async () => {
      mountWithRoute({ structureId: 'S1', teamRoles: stored });
      await flushPromises();
      mockFetchAllPages.mockResolvedValue([{ id: 'TEAM_44' }]);
      await setEntity({
        structureId: 'S2',
        teamRoles: [{ id: 'TEAM_44', values: ['ROLE_4'] }],
      });

      expect(wrapper.vm.value).toEqual([{ id: 'TEAM_44', values: ['ROLE_4'] }]);
      expect(wrapper.emitted('update:entity')).toBeUndefined();
    });

    it('should ignore the load of a route left for the one already loaded', async () => {
      mountWithRoute({ structureId: 'S1', teamRoles: stored });
      await flushPromises();
      let resolve;
      mockFetchAllPages.mockReturnValueOnce(new Promise((r) => (resolve = r)));
      await setEntity({ structureId: 'S2', teamRoles: stored });
      await setEntity({ structureId: 'S1', teamRoles: stored });
      resolve([{ id: 'STALE' }]);
      await flushPromises();

      expect(mockFetchAllPages.mock.calls[1][2].aborted).toBe(true);
      expect(wrapper.vm.isLoading).toBe(false);
      expect(rowKeys()).toEqual(['TEAM_42', '43']);
      expect(wrapper.emitted('update:entity')).toBeUndefined();
    });

    it('should keep the selections of the last loaded route when the field is hidden', async () => {
      mountWithRoute({ structureId: 'S1', teamRoles: stored });
      await flushPromises();
      await setEntity({ structureId: 'S2', teamRoles: stored });
      await wrapper.setProps({ acl: ['refused'] });

      expect(wrapper.emitted('update:entity')).toBeUndefined();
    });

    it('should keep the value of a new entity given to a hidden field after its dependency was emptied', async () => {
      mountWithRoute({ structureId: 'S1', teamRoles: stored });
      await flushPromises();
      await setEntity({ structureId: '', teamRoles: [] });
      await wrapper.setProps({
        acl: ['refused'],
        entity: { structureId: 'S2', teamRoles: stored },
      });

      expect(wrapper.emitted('update:entity')).toBeUndefined();
    });

    describe('Test computed: blockingMessage', () => {
      const runRules = () => wrapper.vm.rules.map((rule) => rule([]));

      it('should block the form while the items of a new route load, until they are loaded', async () => {
        mountWithRoute({ structureId: 'S1', teamRoles: stored });
        await flushPromises();
        expect(runRules()).toEqual([]);

        let resolve;
        mockFetchAllPages.mockReturnValue(new Promise((r) => (resolve = r)));
        await setEntity({ structureId: 'S2', teamRoles: stored });

        expect(runRules()).toEqual(['validation.groupedDynamicList.loading']);
        expect(mockResetValidation).not.toHaveBeenCalled();

        resolve(teamList);
        await flushPromises();

        expect(runRules()).toEqual([]);
        expect(mockResetValidation).toHaveBeenCalledOnce();
      });

      it('should block the form after a failed load, until a retry succeeds', async () => {
        mountWithRoute({ structureId: 'S1', teamRoles: stored });
        await flushPromises();
        mockFetchAllPages.mockRejectedValueOnce(new Error('failed'));
        await setEntity({ structureId: 'S2', teamRoles: stored });

        expect(runRules()).toEqual([
          'validation.groupedDynamicList.fetchError',
        ]);

        let resolve;
        mockFetchAllPages.mockReturnValueOnce(
          new Promise((r) => (resolve = r))
        );
        mockResetValidation.mockClear();
        wrapper.vm.retry();
        await flushPromises();
        expect(wrapper.vm.error).toBeNull();
        expect(wrapper.vm.isLoading).toBe(true);
        expect(runRules()).toEqual(['validation.groupedDynamicList.loading']);
        expect(mockResetValidation).toHaveBeenCalledOnce();

        resolve(teamList);
        await flushPromises();

        expect(mockFetchAllPages.mock.calls.map(([route]) => route)).toEqual([
          '/structures/S1/teams',
          '/structures/S2/teams',
          '/structures/S2/teams',
        ]);
        expect(runRules()).toEqual([]);
        expect(rowKeys()).toEqual(['TEAM_42', '43']);
        expect(wrapper.emitted('update:entity')).toBeUndefined();
      });

      it('should not block the form when the first load fails, its selections belonging to the route', async () => {
        mockFetchAllPages.mockRejectedValueOnce(new Error('failed'));
        mountWithRoute({ structureId: 'S1', teamRoles: stored });
        await flushPromises();

        expect(wrapper.vm.error).not.toBeNull();
        expect(runRules()).toEqual([]);
      });

      it('should block the form when the stored entries of the previous route hold no selection', async () => {
        const entries = [
          { id: 'TEAM_42', values: [] },
          { id: 43, values: [] },
        ];
        mountWithRoute({ structureId: 'S1', teamRoles: entries });
        await flushPromises();
        mockFetchAllPages.mockRejectedValueOnce(new Error('failed'));
        await setEntity({ structureId: 'S2', teamRoles: entries });

        expect(runRules()).toEqual([
          'validation.groupedDynamicList.fetchError',
        ]);
      });

      it('should enable a disabled field while it blocks the form, as Quasar never validates a disabled one', async () => {
        mountWithRoute(
          { structureId: 'S1', teamRoles: stored },
          { disable: true }
        );
        await flushPromises();
        expect(wrapper.vm.isDisabled).toBe(true);

        let reject;
        mockFetchAllPages.mockReturnValueOnce(
          new Promise((_, r) => (reject = r))
        );
        await setEntity({ structureId: 'S2', teamRoles: stored });
        expect(wrapper.vm.isDisabled).toBe(false);

        reject(new Error('failed'));
        await flushPromises();
        expect(wrapper.vm.isDisabled).toBe(false);
        expect(wrapper.vm.innerDefinition.inputSettings.disable).toBe(true);

        wrapper.vm.retry();
        await flushPromises();
        expect(wrapper.vm.isDisabled).toBe(true);
      });

      it('should enable a disabled field whose first load failed, so that its retry button can be clicked', async () => {
        mockFetchAllPages.mockRejectedValueOnce(new Error('failed'));
        mountWithRoute({ structureId: 'S1' }, { disable: true });
        await flushPromises();

        expect(wrapper.vm.isDisabled).toBe(false);
      });

      it('should not reset the validation when a dependency becomes empty', async () => {
        mountWithRoute({ structureId: 'S1', teamRoles: stored });
        await flushPromises();
        await setEntity({ structureId: '', teamRoles: stored });

        expect(mockResetValidation).not.toHaveBeenCalled();
      });

      it('should not block the form when no selection is stored', async () => {
        mockFetchAllPages.mockResolvedValueOnce([]);
        mountWithRoute({ structureId: 'S1', teamRoles: [] });
        await flushPromises();
        mockFetchAllPages.mockRejectedValueOnce(new Error('failed'));
        await setEntity({ structureId: 'S2', teamRoles: [] });

        expect(wrapper.vm.error).not.toBeNull();
        expect(runRules()).toEqual([]);
      });

      it.each([
        ['the settings ignore its rules', { ignoreRules: true }, {}],
        ['its rules are ignored', {}, { ignoreRules: true }],
      ])(
        'should block the form even when %s',
        async (_, inputSettings, props) => {
          mountWithRoute(
            { structureId: 'S1', teamRoles: stored },
            inputSettings,
            props
          );
          await flushPromises();
          expect(wrapper.vm.rules).toEqual([]);

          mockFetchAllPages.mockRejectedValueOnce(new Error('failed'));
          await setEntity({ structureId: 'S2', teamRoles: stored });

          expect(runRules()).toEqual([
            'validation.groupedDynamicList.fetchError',
          ]);
        }
      );

      it('should not block the form while the ACL refuses it', async () => {
        mountWithRoute({ structureId: 'S1', teamRoles: stored });
        await flushPromises();
        mockFetchAllPages.mockRejectedValueOnce(new Error('failed'));
        await setEntity({ structureId: 'S2', teamRoles: stored });
        await wrapper.setProps({ acl: ['refused'] });

        expect(wrapper.vm.rules).toEqual([]);
      });
    });

    it('should disable the lists of the previous items until the ones of a new route are loaded', async () => {
      const isListDisabled = () =>
        Boolean(wrapper.vm.innerDefinition.inputSettings.disable);
      mountWithRoute({ structureId: 'S1', teamRoles: stored });
      await flushPromises();
      expect(isListDisabled()).toBe(false);

      let resolve;
      mockFetchAllPages.mockReturnValue(new Promise((r) => (resolve = r)));
      await setEntity({ structureId: 'S2', teamRoles: stored });
      expect(rowKeys()).toEqual(['TEAM_42', '43']);
      expect(isListDisabled()).toBe(true);

      resolve(teamList);
      await flushPromises();
      expect(isListDisabled()).toBe(false);
    });

    it('should load nothing for a field reading its items from the entity', async () => {
      wrapper = shallowMount(
        EntityAttributeGroupedDynamicListField,
        buildOptions()
      );
      await flushPromises();
      await setEntity({ teams: [teamList[0]] });

      expect(mockFetchAllPages).not.toHaveBeenCalled();
      expect(wrapper.vm.isLoading).toBe(false);
      expect(wrapper.vm.error).toBeNull();
      expect(rowKeys()).toEqual(['TEAM_42']);
    });

    it('should cancel its load when it is unmounted', () => {
      mountWithRoute({ structureId: 'S1' });
      wrapper.unmount();

      expect(mockFetchAllPages.mock.calls[0][2].aborted).toBe(true);
    });
  });

  describe('Test inner dynamic lists', () => {
    it('should give each list the scope and namespace of the field, its keys under fields.field', () => {
      wrapper = shallowMount(
        EntityAttributeGroupedDynamicListField,
        mountingOptions
      );

      expect(wrapper.vm.localI18nScope).toEqual('scope.fields.teamRoles');
      expect(wrapper.vm.localUiNamespace).toEqual('namespace.teamRoles');
      expect(wrapper.vm.innerDefinition.name).toEqual('field');
      expect(wrapper.vm.rows[0].context).toEqual({ item: teamList[0] });
    });

    it('should define a multiple dynamic list named field, without rules', () => {
      wrapper = shallowMount(
        EntityAttributeGroupedDynamicListField,
        mountingOptions
      );

      expect(wrapper.vm.innerDefinition).toEqual({
        name: 'field',
        type: 'Array',
        required: false,
        hasValidations: false,
        input: 'DynamicList',
        inputSettings: {
          route: '/api/teams/{{ item.id }}/roles',
          optionLabel: '{{ name }}',
          optionValue: '{{ id }}',
          loadOnOpen: true,
          multiple: true,
        },
      });
    });

    it('should load each list when it is opened by default, so that many items send no request at once', () => {
      mountingOptions = buildOptions({
        field: { route: '/api/teams/{{ item.id }}/roles' },
      });
      wrapper = shallowMount(
        EntityAttributeGroupedDynamicListField,
        mountingOptions
      );

      expect(wrapper.vm.innerDefinition.inputSettings.loadOnOpen).toBe(true);
    });

    it('should load each list at once when the field settings ask for it', () => {
      mountingOptions = buildOptions({
        field: { route: '/api/teams/{{ item.id }}/roles', loadOnOpen: false },
      });
      wrapper = shallowMount(
        EntityAttributeGroupedDynamicListField,
        mountingOptions
      );

      expect(wrapper.vm.innerDefinition.inputSettings.loadOnOpen).toBe(false);
    });

    it('should give each list an entity holding the selection of its item, and the item as context', () => {
      mountingOptions = buildOptions(
        {},
        {
          teamRoles: [
            { id: 'TEAM_42', values: ['ROLE_1'] },
            { id: 43, values: [] },
          ],
        }
      );
      wrapper = shallowMount(
        EntityAttributeGroupedDynamicListField,
        mountingOptions
      );

      const [row] = wrapper.vm.rows;
      expect(row.entity).toEqual({ field: ['ROLE_1'] });
      expect(row.context).toEqual({ item: teamList[0] });
    });

    it('should store the selection of one item and keep the others', () => {
      mountingOptions = buildOptions(
        {},
        {
          teamRoles: [
            { id: 'TEAM_42', values: ['ROLE_1'] },
            { id: 43, values: ['ROLE_3'] },
          ],
        }
      );
      wrapper = shallowMount(
        EntityAttributeGroupedDynamicListField,
        mountingOptions
      );
      const [row] = wrapper.vm.rows;

      wrapper.vm.updateRow(row, { ...row.entity, field: ['ROLE_1', 'ROLE_2'] });

      expect(wrapper.emitted('update:entity')[0][0]).toEqual({
        ...mountingOptions.props.entity,
        teamRoles: [
          { id: 'TEAM_42', values: ['ROLE_1', 'ROLE_2'] },
          { id: 43, values: ['ROLE_3'] },
        ],
      });
    });
  });

  describe('Test updates before the parent renders again', () => {
    it('should keep every row update emitted before the entity comes back', () => {
      mountingOptions = buildOptions(
        {},
        {
          teamRoles: [
            { id: 'TEAM_42', values: ['ROLE_1'] },
            { id: 43, values: ['ROLE_3'] },
          ],
        }
      );
      wrapper = shallowMount(
        EntityAttributeGroupedDynamicListField,
        mountingOptions
      );
      const [first, second] = wrapper.vm.rows;

      wrapper.vm.updateRow(first, { field: [] });
      wrapper.vm.updateRow(second, { field: [] });

      expect(wrapper.emitted('update:entity')[1][0].teamRoles).toEqual([
        { id: 'TEAM_42', values: [] },
        { id: 43, values: [] },
      ]);
    });

    it('should build the next update from the entity given back by the parent', async () => {
      mountingOptions = buildOptions(
        {},
        {
          teamRoles: [
            { id: 'TEAM_42', values: ['ROLE_1'] },
            { id: 43, values: ['ROLE_3'] },
          ],
        }
      );
      wrapper = shallowMount(
        EntityAttributeGroupedDynamicListField,
        mountingOptions
      );
      const [first] = wrapper.vm.rows;

      wrapper.vm.updateRow(first, { field: [] });
      await wrapper.setProps({
        entity: {
          ...mountingOptions.props.entity,
          teamRoles: [
            { id: 'TEAM_42', values: ['ROLE_2'] },
            { id: 43, values: ['ROLE_3'] },
          ],
        },
      });
      wrapper.vm.updateRow(wrapper.vm.rows[1], { field: ['ROLE_4'] });

      expect(wrapper.emitted('update:entity')[1][0].teamRoles).toEqual([
        { id: 'TEAM_42', values: ['ROLE_2'] },
        { id: 43, values: ['ROLE_4'] },
      ]);
    });
  });

  describe('Test rows across entity changes', () => {
    const stored = {
      teamRoles: [
        { id: 'TEAM_42', values: ['ROLE_1'] },
        { id: 43, values: [] },
      ],
    };

    it('should keep the entity and context of each row when an attribute the lists do not read changes', async () => {
      mountingOptions = buildOptions({}, stored);
      wrapper = shallowMount(
        EntityAttributeGroupedDynamicListField,
        mountingOptions
      );
      const [before] = wrapper.vm.rows;

      await wrapper.setProps({
        entity: { ...mountingOptions.props.entity, name: 'renamed' },
      });

      const [after] = wrapper.vm.rows;
      expect(after.entity).toBe(before.entity);
      expect(after.context).toBe(before.context);
      expect(after.entity).toEqual({ field: ['ROLE_1'] });
      expect(after.templateEntity).toBeUndefined();
    });

    it('should give the list templates the whole entity, unshadowed, when they read it', async () => {
      mountingOptions = buildOptions(
        {
          field: {
            route: '/api/teams/{{ item.id }}/roles',
            optionDisabled: '{{ entity.locked }}',
          },
        },
        stored
      );
      wrapper = shallowMount(
        EntityAttributeGroupedDynamicListField,
        mountingOptions
      );

      await wrapper.setProps({
        entity: {
          ...mountingOptions.props.entity,
          name: 'renamed',
          field: 'own attribute',
        },
      });

      expect(wrapper.vm.rows[0].entity).toEqual({ field: ['ROLE_1'] });
      expect(wrapper.vm.rows[0].templateEntity.name).toEqual('renamed');
      expect(wrapper.vm.rows[0].templateEntity.field).toEqual('own attribute');
    });

    it('should give a row a new entity when its selection changes', async () => {
      mountingOptions = buildOptions({}, stored);
      wrapper = shallowMount(
        EntityAttributeGroupedDynamicListField,
        mountingOptions
      );

      await wrapper.setProps({
        entity: {
          ...mountingOptions.props.entity,
          teamRoles: [
            { id: 'TEAM_42', values: ['ROLE_1', 'ROLE_2'] },
            { id: 43, values: [] },
          ],
        },
      });

      expect(wrapper.vm.rows[0].entity).toEqual({
        field: ['ROLE_1', 'ROLE_2'],
      });
    });
  });

  describe('Test rendering', () => {
    it('should read a ui entry for every element of the field', () => {
      wrapper = shallowMount(
        EntityAttributeGroupedDynamicListField,
        mountingOptions
      );

      expect(
        mockUi.mock.calls.map(
          ([namespace, component]) => `${namespace}|${component}`
        )
      ).toEqual([
        'namespace.teamRoles|q-field',
        'namespace.teamRoles.list|q-list',
        'namespace.teamRoles.item|q-item',
        'namespace.teamRoles.item-section|q-item-section',
        'namespace.teamRoles.item-label|q-item-label',
        'namespace.teamRoles.item-caption|q-item-label',
        'namespace.teamRoles.field-section|q-item-section',
        'namespace.teamRoles.empty|q-item',
        'namespace.teamRoles.empty-avatar|q-item-section',
        'namespace.teamRoles.empty-icon|q-icon',
        'namespace.teamRoles.empty-message|q-item-section',
        'namespace.teamRoles.retry-button|q-btn',
      ]);
    });

    it('should show the empty state when the collection holds no item', () => {
      wrapper = shallowMount(
        EntityAttributeGroupedDynamicListField,
        buildOptions({}, { teams: [] })
      );

      expect(wrapper.vm.isEmpty).toBe(true);
      expect(wrapper.vm.rows).toEqual([]);
    });
  });

  describe('Test computed: rules', () => {
    it('should check the selected values of every item with the required rule', () => {
      mountingOptions.props.definition.required = true;
      wrapper = shallowMount(
        EntityAttributeGroupedDynamicListField,
        mountingOptions
      );

      expect(wrapper.vm.rules).toHaveLength(1);
      wrapper.vm.rules[0](['ROLE_1']);
      expect(mockRequiredRule).toHaveBeenCalledWith(['ROLE_1']);
      expect(mockUseQuasarRules).toHaveBeenCalledWith(
        'id',
        { ...mountingOptions.props.definition, hasValidations: false },
        [],
        'scope.fields.teamRoles',
        mockApiEndpointContext
      );
    });

    it('should not require a selection while the collection holds no item to pick from', () => {
      mountingOptions = buildOptions({}, { teams: [] });
      mountingOptions.props.definition.required = true;
      wrapper = shallowMount(
        EntityAttributeGroupedDynamicListField,
        mountingOptions
      );

      expect(wrapper.vm.rules).toHaveLength(0);
      expect(mockUseQuasarRules).toHaveBeenCalledWith(
        'id',
        {
          ...mountingOptions.props.definition,
          hasValidations: false,
          required: false,
        },
        [],
        'scope.fields.teamRoles',
        mockApiEndpointContext
      );
    });

    it('should send the stored value to the API validation, not the selected values', () => {
      mountingOptions = buildOptions(
        {},
        {
          teamRoles: [
            { id: 'TEAM_42', values: ['ROLE_1'] },
            { id: 43, values: [] },
          ],
        }
      );
      mountingOptions.props.definition.hasValidations = true;
      wrapper = shallowMount(
        EntityAttributeGroupedDynamicListField,
        mountingOptions
      );

      expect(wrapper.vm.rules).toHaveLength(1);
      wrapper.vm.rules[0](['ROLE_1']);
      expect(mockApiRule.mock.calls[0][0]).toEqual([
        { id: 'TEAM_42', values: ['ROLE_1'] },
        { id: 43, values: [] },
      ]);
      expect(mockUseQuasarRules).toHaveBeenCalledWith(
        'id',
        { ...mountingOptions.props.definition, required: false },
        [],
        'scope.fields.teamRoles',
        mockApiEndpointContext
      );
    });

    it('should have no rule when ignoreRules is set', () => {
      mountingOptions.props.ignoreRules = true;
      wrapper = shallowMount(
        EntityAttributeGroupedDynamicListField,
        mountingOptions
      );

      expect(wrapper.vm.rules).toEqual([]);
    });

    it('should have no rule when the settings ignore them', () => {
      mountingOptions = buildOptions({ ignoreRules: true });
      wrapper = shallowMount(
        EntityAttributeGroupedDynamicListField,
        mountingOptions
      );

      expect(wrapper.vm.rules).toEqual([]);
    });
  });

  describe('Test ACL', () => {
    it('should be displayed without ACL rule', () => {
      wrapper = shallowMount(
        EntityAttributeGroupedDynamicListField,
        mountingOptions
      );

      expect(wrapper.vm.isAllowedByAcl).toBe(true);
    });

    it('should be displayed when its ACL rule is allowed, evaluated with its entity', async () => {
      wrapper = shallowMount(
        EntityAttributeGroupedDynamicListField,
        mountingOptions
      );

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
      wrapper = shallowMount(
        EntityAttributeGroupedDynamicListField,
        mountingOptions
      );

      await wrapper.setProps({ acl: ['refused'] });

      expect(wrapper.vm.isAllowedByAcl).toBe(false);
    });

    it('should be hidden when the ACL rule of its attribute is refused', async () => {
      wrapper = shallowMount(
        EntityAttributeGroupedDynamicListField,
        mountingOptions
      );

      await wrapper.setProps({
        definition: { ...wrapper.props('definition'), acl: ['refused'] },
      });

      expect(wrapper.vm.isAllowedByAcl).toBe(false);
    });

    it('should have no rule while it is hidden, since its q-field stays mounted for the lists of its items', async () => {
      mountingOptions.props.definition.required = true;
      wrapper = shallowMount(
        EntityAttributeGroupedDynamicListField,
        mountingOptions
      );

      expect(wrapper.vm.rules).toHaveLength(1);

      await wrapper.setProps({ acl: ['refused'] });

      expect(wrapper.vm.rules).toEqual([]);
    });
  });
});
