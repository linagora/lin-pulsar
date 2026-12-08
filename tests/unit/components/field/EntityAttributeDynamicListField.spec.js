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
import { nextTick } from 'vue';
import EntityAttributeDynamicListField from '../../../../src/components/field/EntityAttributeDynamicListField.vue';

const mockUi = vi.fn(() => ({}));
const mockT = vi.fn((key) => key);
const mockTranslateOrDefault = vi.fn((defaultValue) => defaultValue);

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
    useScopedI18n: () => ({
      translateOrDefault: mockTranslateOrDefault,
      t: mockT,
    }),
    useQuasarRules: (...args) => {
      mockUseQuasarRules(...args);
      return [vi.fn(), vi.fn(), vi.fn()];
    },
    useNunjucks: () => ({
      renderString: (value, context) =>
        value.includes('{%')
          ? (() => {
              throw new Error('template error');
            })()
          : value.replace(
              /\{\{\s*([\w.]+)\s*\}\}/g,
              (_, path) =>
                path.split('.').reduce((acc, key) => acc?.[key], context) ?? ''
            ),
    }),
  };
});

const mockGetDynamicListPage = vi.fn();

vi.mock('../../../../src/services/dynamicListService', () => ({
  getDynamicListPage: (...args) => mockGetDynamicListPage(...args),
}));

describe('Test component: EntityAttributeDynamicListField', () => {
  let wrapper;
  const mockPage = {
    content: [
      { label: 'Value 1', value: 'value1' },
      { label: 'Value 2', value: 'value2' },
      { label: 'Value 3', value: 'value3' },
    ],
    totalElements: 50,
    totalPages: 5,
    number: 0,
    size: 10,
    last: false,
    first: true,
    numberOfElements: 3,
    empty: false,
    sort: { sorted: false, unsorted: true, empty: true },
    pageable: {
      sort: { sorted: false, unsorted: true, empty: true },
      pageNumber: 0,
      pageSize: 10,
      offset: 0,
      paged: true,
      unpaged: false,
    },
  };

  const initialMountingOptions = {
    props: {
      uiNamespace: 'namespace',
      instanceId: 'id',
      i18nScope: 'scope',
      definition: {
        name: 'type',
        type: 'String',
        required: false,
        hasValidations: false,
        input: 'DynamicList',
        inputSettings: {
          route: '/api/types',
          size: 10,
        },
      },
      entity: {
        name: 'entity-name',
      },
    },
    global: {
      stubs: {
        QSelect: {
          template: '<select><slot name="no-option" /></select>',
          props: [
            'modelValue',
            'prefix',
            'suffix',
            'options',
            'optionLabel',
            'optionValue',
            'emitValue',
            'mapOptions',
            'rules',
            'hint',
            'loading',
          ],
          emits: ['update:modelValue', 'virtualScroll'],
        },
        QItem: {
          template: '<div class="q-item"><slot /></div>',
        },
        QItemSection: {
          template: '<div><slot /></div>',
        },
      },
    },
  };
  let mountingOptions;

  beforeEach(() => {
    vi.clearAllMocks();
    mockTranslateOrDefault.mockImplementation((defaultValue) => defaultValue);
    mockGetDynamicListPage.mockResolvedValue(mockPage);
    mountingOptions = {
      ...initialMountingOptions,
      props: {
        ...initialMountingOptions.props,
        definition: {
          name: 'type',
          ...initialMountingOptions.props.definition,
          inputSettings: {
            ...initialMountingOptions.props.definition.inputSettings,
          },
        },
        entity: { ...initialMountingOptions.props.entity },
      },
    };
  });

  describe('Test props: ignoreRules', () => {
    beforeEach(() => {
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
    });

    it('should use default value', () => {
      expect(wrapper.vm.ignoreRules).toEqual(false);
    });

    it('should use provided value', async () => {
      await wrapper.setProps({ ignoreRules: true });

      expect(wrapper.vm.ignoreRules).toEqual(true);
    });
  });

  describe('Test ref: localValue', () => {
    it('should be initialized with entity value', () => {
      mountingOptions.props.entity.type = 'entity-type';
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);

      expect(wrapper.vm.localValue).toEqual('entity-type');
    });

    it('should be initialized to null if entity value is not set', () => {
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);

      expect(wrapper.vm.localValue).toBeNull();
    });
  });

  describe('Test function: toOptionValue', () => {
    beforeEach(() => {
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
    });

    it('should convert a number to a string', () => {
      expect(wrapper.vm.toOptionValue(2)).toBe('2');
    });

    it('should keep a string as it is', () => {
      expect(wrapper.vm.toOptionValue('value1')).toBe('value1');
    });

    it('should read an unset value as null', () => {
      expect(wrapper.vm.toOptionValue(undefined)).toBeNull();
      expect(wrapper.vm.toOptionValue(null)).toBeNull();
    });
  });

  describe('Test computed: pageSize', () => {
    beforeEach(() => {
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
    });

    it('should return size from inputSettings', () => {
      expect(wrapper.vm.pageSize).toEqual(10);
    });

    it('should return default size when not configured', async () => {
      await wrapper.setProps({
        definition: {
          name: 'type',
          ...mountingOptions.props.definition,
          inputSettings: {
            route: mountingOptions.props.definition.inputSettings.route,
          },
        },
      });

      expect(wrapper.vm.pageSize).toEqual(20);
    });
  });

  describe('Test computed: renderedRoute', () => {
    beforeEach(() => {
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
    });

    it('should return an empty string if route is missing', async () => {
      await wrapper.setProps({
        definition: {
          name: 'type',
          ...mountingOptions.props.definition,
          inputSettings: {
            size: 10,
          },
        },
      });

      expect(wrapper.vm.renderedRoute).toEqual('');
    });

    it('should render the route template against the entity', async () => {
      await wrapper.setProps({
        entity: { name: 'entity-name', organizationId: 'org-1' },
        definition: {
          name: 'type',
          ...mountingOptions.props.definition,
          inputSettings: {
            route: '/api/organizations/{{ entity.organizationId }}/units',
            size: 10,
          },
        },
      });

      expect(wrapper.vm.renderedRoute).toEqual(
        '/api/organizations/org-1/units'
      );
    });
  });

  describe('Test computed: configurationError', () => {
    it('should report a route missing from inputSettings', async () => {
      mountingOptions.props.definition.inputSettings = {};
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await nextTick();
      await nextTick();

      expect(wrapper.vm.configurationError).toEqual(
        'validation.dynamicList.missingRoute'
      );
      expect(wrapper.vm.displayedError).toEqual(
        'validation.dynamicList.missingRoute'
      );
      expect(mockGetDynamicListPage).not.toHaveBeenCalled();
    });

    // A templated route that has not resolved yet is a load waiting for its values, not a broken
    // configuration: the setting is there, so nothing is reported.
    it('should report nothing when a configured route renders empty', async () => {
      mountingOptions.props.definition.inputSettings.route =
        '{{ entity.listRoute }}';
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await nextTick();
      await nextTick();

      expect(wrapper.vm.renderedRoute).toEqual('');
      expect(wrapper.vm.configurationError).toBeNull();
      expect(wrapper.vm.displayedError).toBeNull();
      expect(mockGetDynamicListPage).not.toHaveBeenCalled();
    });

    // Being derived from the props, it cannot be cleared by the loading flow — unlike the `error`
    // ref, which every suspension resets.
    it('should stay reported once a dependency is filled in', async () => {
      mountingOptions.props.definition.inputSettings = {
        routeDependencies: ['entity.organizationId'],
      };
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await nextTick();
      await nextTick();

      await wrapper.setProps({
        entity: { name: 'entity-name', organizationId: 'org-1' },
      });
      await nextTick();
      await nextTick();

      expect(wrapper.vm.error).toBeNull();
      expect(wrapper.vm.displayedError).toEqual(
        'validation.dynamicList.missingRoute'
      );
      expect(mockGetDynamicListPage).not.toHaveBeenCalled();
    });

    it('should let a fetch error through when the configuration is sound', async () => {
      mockGetDynamicListPage.mockRejectedValue(new Error('Network error'));
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await nextTick();
      await nextTick();

      expect(wrapper.vm.configurationError).toBeNull();
      expect(wrapper.vm.displayedError).toEqual(
        'validation.dynamicList.fetchError'
      );
    });
  });

  describe('Test watch: fetch trigger — rendered route', () => {
    // A route that rendered empty is a suspension, not a configuration error: nothing can be
    // requested, but nothing is invalidated either. `missingRoute` is derived from the `route`
    // setting alone, so a template that resolved to nothing never reports it.
    it('should suspend without requesting anything when the rendered route becomes empty', async () => {
      mountingOptions.props.entity.listRoute = '/api/types';
      mountingOptions.props.entity.type = 'value2';
      mountingOptions.props.definition.inputSettings.route =
        '{{ entity.listRoute }}';
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await nextTick();
      await nextTick();
      expect(wrapper.vm.allOptions.length).toEqual(3);
      mockGetDynamicListPage.mockClear();

      await wrapper.setProps({
        entity: { name: 'entity-name', listRoute: '', type: 'value2' },
      });
      await nextTick();
      await nextTick();

      expect(mockGetDynamicListPage).not.toHaveBeenCalled();
      expect(wrapper.vm.displayedError).toBeNull();
      expect(wrapper.vm.allOptions.length).toEqual(3);
      expect(wrapper.vm.localValue).toEqual('value2');
      expect(wrapper.vm.currentFetch).not.toBeNull();
    });

    it('should call fetchPage on mount', async () => {
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await nextTick();
      await nextTick();

      expect(mockGetDynamicListPage).toHaveBeenCalledTimes(1);
      expect(mockGetDynamicListPage).toHaveBeenCalledWith(
        '/api/types',
        {
          page: 0,
          size: 10,
        },
        expect.any(AbortSignal)
      );
    });

    it('should not request a failed first page again when the value of the entity changes', async () => {
      mockGetDynamicListPage.mockRejectedValueOnce(new Error('Network error'));
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await flushPromises();
      expect(wrapper.vm.error).toEqual('validation.dynamicList.fetchError');

      await wrapper.setProps({
        entity: { ...mountingOptions.props.entity, type: 'value2' },
      });
      await flushPromises();

      expect(mockGetDynamicListPage).toHaveBeenCalledTimes(1);
      expect(wrapper.vm.error).toEqual('validation.dynamicList.fetchError');
    });

    it('should not reload when the entity changes outside of the route', async () => {
      mountingOptions.props.entity.organizationId = 'org-1';
      mountingOptions.props.definition.inputSettings.route =
        '/api/organizations/{{ entity.organizationId }}/units';
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await nextTick();
      await nextTick();
      mockGetDynamicListPage.mockClear();

      await wrapper.setProps({
        entity: { name: 'renamed', organizationId: 'org-1' },
      });
      await nextTick();
      await nextTick();

      expect(mockGetDynamicListPage).not.toHaveBeenCalled();
    });

    // `clearSelection()` runs before the reload, so `ensurePresetValueInOptions()` finds no value
    // left to represent: the new list never presents the old selection as one of its own options.
    // A route change abandons everything the previous one produced: page 0 of the new route is
    // requested, the list is replaced, the cursor restarts — and the selection is dropped before
    // the reload, so `ensurePresetValueInOptions()` finds no value left to re-inject as a
    // placeholder. A unit chosen under org-1 must not survive as an option of org-2's list.
    it('should reload from page 0 and drop the selection when the rendered route changes', async () => {
      mountingOptions.props.entity.organizationId = 'org-1';
      mountingOptions.props.entity.type = 'unit-a';
      mountingOptions.props.definition.inputSettings.route =
        '/api/organizations/{{ entity.organizationId }}/units';
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await nextTick();
      await nextTick();
      expect(wrapper.vm.localValue).toEqual('unit-a');
      expect(wrapper.vm.allOptions[0]).toEqual({
        label: 'unit-a',
        value: 'unit-a',
      });
      mockGetDynamicListPage.mockClear();
      mockGetDynamicListPage.mockResolvedValue({
        ...mockPage,
        content: [{ label: 'Unit B', value: 'unit-b' }],
        last: true,
      });

      await wrapper.setProps({
        entity: {
          name: 'entity-name',
          organizationId: 'org-2',
          type: 'unit-a',
        },
      });
      await nextTick();
      await nextTick();

      expect(mockGetDynamicListPage).toHaveBeenCalledWith(
        '/api/organizations/org-2/units',
        { page: 0, size: 10 },
        expect.any(AbortSignal)
      );
      expect(wrapper.vm.allOptions).toEqual([
        { label: 'Unit B', value: 'unit-b' },
      ]);
      expect(wrapper.vm.currentFetch.nextPage).toEqual(1);
      expect(wrapper.vm.localValue).toBeNull();
      expect(wrapper.emitted('update:entity')[0]).toEqual([
        {
          name: 'entity-name',
          organizationId: 'org-2',
          type: null,
        },
      ]);
    });

    // A -> B -> A while the very first request for A is still in flight. The response that lands
    // first belongs to a fetch that was replaced, even though the fetch now current reads from the
    // same URL: the guard compares identities, not routes, so page 0 must be appended only once.
    it('should discard a superseded response targeting the same route', async () => {
      const resolvers = [];
      mockGetDynamicListPage.mockImplementation(
        () => new Promise((resolve) => resolvers.push(resolve))
      );
      mountingOptions.props.entity.organizationId = 'org-1';
      mountingOptions.props.definition.inputSettings.route =
        '/api/organizations/{{ entity.organizationId }}/units';
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await nextTick();

      await wrapper.setProps({
        entity: { name: 'entity-name', organizationId: 'org-2' },
      });
      await nextTick();
      await wrapper.setProps({
        entity: { name: 'entity-name', organizationId: 'org-1' },
      });
      await nextTick();

      expect(mockGetDynamicListPage).toHaveBeenCalledTimes(3);
      resolvers[0]({
        ...mockPage,
        content: [{ label: 'Stale', value: 'stale' }],
        last: true,
      });
      await nextTick();
      await nextTick();

      // The stale response owns none of the shared state anymore: not the list, not the spinner,
      // which the fetch that replaced it is still driving.
      expect(wrapper.vm.allOptions).toEqual([]);
      expect(wrapper.vm.isLoading).toEqual(true);
      expect(wrapper.vm.error).toBeNull();

      resolvers[2]({
        ...mockPage,
        content: [{ label: 'Unit A', value: 'unit-a' }],
        last: true,
      });
      await nextTick();
      await nextTick();

      expect(wrapper.vm.allOptions).toEqual([
        { label: 'Unit A', value: 'unit-a' },
      ]);
      expect(wrapper.vm.isLoading).toEqual(false);
      expect(wrapper.vm.currentFetch.nextPage).toEqual(1);
      expect(wrapper.vm.currentFetch.hasMore).toEqual(false);
    });
  });

  describe('Test computed: areDependenciesSatisfied', () => {
    const mountWith = (routeDependencies, entity) => {
      mountingOptions.props.definition.inputSettings.routeDependencies =
        routeDependencies;
      mountingOptions.props.entity = entity;
      return shallowMount(EntityAttributeDynamicListField, mountingOptions);
    };

    it('should be true when no dependency is declared', () => {
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);

      expect(wrapper.vm.areDependenciesSatisfied).toEqual(true);
    });

    it('should be true when every dependency holds a value', () => {
      wrapper = mountWith(['entity.organizationId', 'entity.unitId'], {
        organizationId: 'org-1',
        unitId: 'unit-1',
      });

      expect(wrapper.vm.areDependenciesSatisfied).toEqual(true);
    });

    it('should be false when a dependency is undefined', () => {
      wrapper = mountWith(['entity.organizationId'], { name: 'entity-name' });

      expect(wrapper.vm.areDependenciesSatisfied).toEqual(false);
    });

    it('should be false when a dependency is a blank string', () => {
      wrapper = mountWith(['entity.organizationId'], {
        organizationId: '   ',
      });

      expect(wrapper.vm.areDependenciesSatisfied).toEqual(false);
    });

    it('should be false when a dependency is an empty array', () => {
      wrapper = mountWith(['entity.roles'], { roles: [] });

      expect(wrapper.vm.areDependenciesSatisfied).toEqual(false);
    });

    it('should be true when a dependency holds a falsy but non-empty value', () => {
      wrapper = mountWith(['entity.count', 'entity.enabled'], {
        count: 0,
        enabled: false,
      });

      expect(wrapper.vm.areDependenciesSatisfied).toEqual(true);
    });

    // A present-but-empty value rather than an absent path, so this covers a combination none of the
    // single-dependency cases above reach: `every` must reject on a later entry, not only the first.
    it('should be false when only part of the dependencies are set', () => {
      wrapper = mountWith(['entity.organizationId', 'entity.unitId'], {
        organizationId: 'org-1',
        unitId: '',
      });

      expect(wrapper.vm.areDependenciesSatisfied).toEqual(false);
    });

    it('should resolve a dependency located in a nested path', () => {
      wrapper = mountWith(['entity.extraParameters.organizationId'], {
        extraParameters: { organizationId: 'org-1' },
      });

      expect(wrapper.vm.areDependenciesSatisfied).toEqual(true);
    });
  });

  describe('Test computed: isDisabled', () => {
    it('should be false when no dependency is declared and disable is unset', () => {
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);

      expect(wrapper.vm.isDisabled).toEqual(false);
    });

    it('should be true when disable is set in inputSettings', () => {
      mountingOptions.props.definition.inputSettings.disable = true;
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);

      expect(wrapper.vm.isDisabled).toEqual(true);
    });

    // inputSettings come from a JSON configuration, so disable is read as truthy rather than
    // compared to true: a "true" string must disable this field as it disables the other ones.
    it('should be true when disable is truthy without being a boolean', () => {
      mountingOptions.props.definition.inputSettings.disable = 'true';
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);

      expect(wrapper.vm.isDisabled).toEqual(true);
    });

    it('should be true when a dependency is empty', () => {
      mountingOptions.props.definition.inputSettings.routeDependencies = [
        'entity.organizationId',
      ];
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);

      expect(wrapper.vm.isDisabled).toEqual(true);
    });
  });

  describe('Test watch: fetch trigger — dependencies', () => {
    beforeEach(() => {
      mountingOptions.props.definition.inputSettings.route =
        '/api/organizations/{{ entity.organizationId }}/units';
      mountingOptions.props.definition.inputSettings.routeDependencies = [
        'entity.organizationId',
      ];
    });

    it('should not fetch while a dependency is empty', async () => {
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await nextTick();
      await nextTick();

      expect(mockGetDynamicListPage).not.toHaveBeenCalled();
      expect(wrapper.vm.error).toBeNull();
    });

    // Covers the single-dependency case too: the fetch only happens on the last one filled in.
    it('should fetch once every dependency holds a value', async () => {
      mountingOptions.props.definition.inputSettings.routeDependencies = [
        'entity.organizationId',
        'entity.unitId',
      ];
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await nextTick();
      await nextTick();

      await wrapper.setProps({ entity: { organizationId: 'org-1' } });
      await nextTick();
      await nextTick();

      expect(mockGetDynamicListPage).not.toHaveBeenCalled();

      await wrapper.setProps({
        entity: { organizationId: 'org-1', unitId: 'unit-1' },
      });
      await nextTick();
      await nextTick();

      expect(mockGetDynamicListPage).toHaveBeenCalledWith(
        '/api/organizations/org-1/units',
        { page: 0, size: 10 },
        expect.any(AbortSignal)
      );
    });

    it('should reload only once when a dependency also changes the rendered route', async () => {
      mountingOptions.props.entity.organizationId = 'org-1';
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await nextTick();
      await nextTick();
      mockGetDynamicListPage.mockClear();

      await wrapper.setProps({
        entity: { name: 'entity-name', organizationId: 'org-2' },
      });
      await nextTick();
      await nextTick();

      expect(mockGetDynamicListPage).toHaveBeenCalledTimes(1);
      expect(mockGetDynamicListPage).toHaveBeenCalledWith(
        '/api/organizations/org-2/units',
        { page: 0, size: 10 },
        expect.any(AbortSignal)
      );
    });

    it('should keep the options and the selection when a dependency becomes empty', async () => {
      mountingOptions.props.entity.organizationId = 'org-1';
      mountingOptions.props.entity.type = 'value2';
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await nextTick();
      await nextTick();
      expect(wrapper.vm.allOptions.length).toEqual(3);
      mockGetDynamicListPage.mockClear();

      await wrapper.setProps({
        entity: { name: 'entity-name', organizationId: '', type: 'value2' },
      });
      await nextTick();
      await nextTick();

      // The field is disabled, so the list is unreachable — but keeping it is what lets q-select
      // still resolve the selected value to its label instead of showing the raw value. The fetch
      // is suspended, not abandoned: it keeps its cursor so restoring the dependency resumes it.
      expect(wrapper.vm.allOptions.length).toEqual(3);
      expect(mockGetDynamicListPage).not.toHaveBeenCalled();
      expect(wrapper.vm.localValue).toEqual('value2');
      expect(wrapper.emitted('update:entity')).toBeUndefined();
      expect(wrapper.vm.currentFetch).not.toBeNull();
      expect(wrapper.vm.currentFetch.nextPage).toEqual(1);
    });

    // Suspending does not abort: the request reads the route the field is still on, so its response
    // belongs to the list being displayed and is kept, placeholder included.
    it('should keep a page arriving after a dependency was emptied', async () => {
      let resolvePage;
      mockGetDynamicListPage.mockImplementation(
        () =>
          new Promise((resolve) => {
            resolvePage = resolve;
          })
      );
      mountingOptions.props.entity.organizationId = 'org-1';
      mountingOptions.props.entity.type = 'unit-b';
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await nextTick();

      await wrapper.setProps({
        entity: { name: 'entity-name', organizationId: '', type: 'unit-b' },
      });
      await nextTick();
      resolvePage({
        ...mockPage,
        content: [{ label: 'Unit A', value: 'unit-a' }],
        last: true,
      });
      await nextTick();
      await nextTick();

      expect(wrapper.vm.localValue).toEqual('unit-b');
      expect(wrapper.vm.allOptions).toEqual([
        { label: 'unit-b', value: 'unit-b' },
        { label: 'Unit A', value: 'unit-a' },
      ]);
    });

    // The whole point of suspending rather than abandoning: the route is unchanged, so the callback
    // returns at once and nothing is reloaded — options, selection and cursor all carry on, and the
    // next scroll asks for page 1 rather than replaying page 0.
    it('should resume where it stopped when the dependency is restored to the same value', async () => {
      mountingOptions.props.entity.organizationId = 'org-1';
      mountingOptions.props.entity.type = 'unit-a';
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await nextTick();
      await nextTick();
      await wrapper.setProps({
        entity: { name: 'entity-name', organizationId: '', type: 'unit-a' },
      });
      await nextTick();
      await nextTick();
      mockGetDynamicListPage.mockClear();

      await wrapper.setProps({
        entity: {
          name: 'entity-name',
          organizationId: 'org-1',
          type: 'unit-a',
        },
      });
      await nextTick();
      await nextTick();

      expect(mockGetDynamicListPage).not.toHaveBeenCalled();
      expect(wrapper.vm.localValue).toEqual('unit-a');
      expect(wrapper.emitted('update:entity')).toBeUndefined();
      // The placeholder built on the first load is still there — nothing rebuilt it, nothing
      // dropped it.
      expect(wrapper.vm.allOptions[0]).toEqual({
        label: 'unit-a',
        value: 'unit-a',
      });
      expect(wrapper.vm.allOptions.length).toEqual(4);

      wrapper.vm.onVirtualScroll({ to: 3, ref: null });
      await nextTick();
      await nextTick();

      expect(mockGetDynamicListPage).toHaveBeenCalledWith(
        '/api/organizations/org-1/units',
        { page: 1, size: 10 },
        expect.any(AbortSignal)
      );
    });

    // The error belongs to the fetch, and a suspension keeps the fetch — so it keeps the error. The
    // alternative would make the message depend on *when* the request failed: one cleared by the
    // suspension if it failed before, one left standing if it failed while suspended.
    it('should keep a previous fetch error when a dependency becomes empty', async () => {
      mockGetDynamicListPage.mockRejectedValue(new Error('Network error'));
      mountingOptions.props.entity.organizationId = 'org-1';
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await nextTick();
      await nextTick();
      expect(wrapper.vm.error).toEqual('validation.dynamicList.fetchError');

      await wrapper.setProps({
        entity: { name: 'entity-name', organizationId: null },
      });
      await nextTick();
      await nextTick();

      expect(wrapper.vm.error).toEqual('validation.dynamicList.fetchError');
    });

    // An abandoned fetch does clear it: `cancelFetch()` is what kills the fetch the error belonged
    // to, so the route change starts from a clean state.
    it('should clear a previous fetch error when the route changes', async () => {
      mockGetDynamicListPage.mockRejectedValue(new Error('Network error'));
      mountingOptions.props.entity.organizationId = 'org-1';
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await nextTick();
      await nextTick();
      expect(wrapper.vm.error).toEqual('validation.dynamicList.fetchError');
      mockGetDynamicListPage.mockResolvedValue(mockPage);

      await wrapper.setProps({
        entity: { name: 'entity-name', organizationId: 'org-2' },
      });
      await nextTick();
      await nextTick();

      expect(wrapper.vm.error).toBeNull();
      expect(wrapper.vm.allOptions.length).toEqual(3);
    });

    it('should keep the preset value on the first load', async () => {
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await nextTick();
      await nextTick();

      await wrapper.setProps({
        entity: {
          name: 'entity-name',
          organizationId: 'org-1',
          type: 'unit-a',
        },
      });
      await nextTick();
      await nextTick();

      expect(wrapper.vm.localValue).toEqual('unit-a');
      expect(wrapper.vm.allOptions[0]).toEqual({
        label: 'unit-a',
        value: 'unit-a',
      });
      expect(wrapper.emitted('update:entity')).toBeUndefined();
    });

    // The mirror of `should resume … restored to the same value`: coming back to the same route
    // keeps everything, moving to another one drops the selection — even when the field went
    // through the suspended state in between, a path the direct org-1 -> org-2 test never takes.
    it('should drop the selection when the route changes through an emptied dependency', async () => {
      mountingOptions.props.entity.organizationId = 'org-1';
      mountingOptions.props.entity.type = 'unit-a';
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await nextTick();
      await nextTick();

      await wrapper.setProps({
        entity: { name: 'entity-name', organizationId: '', type: 'unit-a' },
      });
      await nextTick();
      await nextTick();
      expect(wrapper.vm.localValue).toEqual('unit-a');

      await wrapper.setProps({
        entity: {
          name: 'entity-name',
          organizationId: 'org-2',
          type: 'unit-a',
        },
      });
      await nextTick();
      await nextTick();

      expect(wrapper.vm.localValue).toBeNull();
      expect(wrapper.emitted('update:entity')[0]).toEqual([
        { name: 'entity-name', organizationId: 'org-2', type: null },
      ]);
    });
  });

  describe('Test function: cancelFetch', () => {
    beforeEach(async () => {
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await nextTick();
      await nextTick();
      mockGetDynamicListPage.mockClear();
    });

    it('should abandon the current fetch, abort its request and clear the states it owns', () => {
      const { controller } = wrapper.vm.currentFetch;
      wrapper.vm.error = 'validation.dynamicList.fetchError';
      wrapper.vm.isLoading = true;

      wrapper.vm.cancelFetch();

      // Dropping `currentFetch` is what makes `isStale` work: without it, a response that already
      // landed would be applied to the list that replaced it.
      expect(wrapper.vm.currentFetch).toBeNull();
      expect(controller.signal.aborted).toBe(true);
      expect(wrapper.vm.isLoading).toEqual(false);
      expect(wrapper.vm.error).toBeNull();
    });

    it('should be called on unmount so the in-flight request is aborted', () => {
      const { controller } = wrapper.vm.currentFetch;
      expect(controller.signal.aborted).toBe(false);

      wrapper.unmount();

      expect(controller.signal.aborted).toBe(true);
    });
  });

  describe('Test function: fetchPage', () => {
    beforeEach(async () => {
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await nextTick();
      await nextTick();
      mockGetDynamicListPage.mockClear();
    });

    it('should not fetch when a request of the current fetch is already pending', async () => {
      wrapper.vm.currentFetch.hasPendingRequest = true;

      await wrapper.vm.fetchPage();

      expect(mockGetDynamicListPage).not.toHaveBeenCalled();
    });

    it('should not fetch when hasMore is false', async () => {
      wrapper.vm.currentFetch.hasMore = false;
      await wrapper.vm.fetchPage();

      expect(mockGetDynamicListPage).not.toHaveBeenCalled();
    });

    it('should call getDynamicListPage with size from props and current page', async () => {
      await wrapper.vm.fetchPage();

      expect(mockGetDynamicListPage).toHaveBeenCalledWith(
        '/api/types',
        {
          page: 1, // 1 because already fetched page 0 on mount
          size: 10,
        },
        expect.any(AbortSignal)
      );
    });

    it('should not change options if response content is empty', async () => {
      mockGetDynamicListPage.mockResolvedValue({
        ...mockPage,
        content: [],
      });

      wrapper.vm.allOptions = [
        { label: 'Value 1', value: 'value1' },
        { label: 'Value 2', value: 'value2' },
      ];
      await wrapper.vm.fetchPage();

      expect(wrapper.vm.allOptions).toEqual([
        { label: 'Value 1', value: 'value1' },
        { label: 'Value 2', value: 'value2' },
      ]);
    });

    it('should populate options after successful fetch', async () => {
      wrapper.vm.allOptions = [];
      await wrapper.vm.fetchPage();
      expect(wrapper.vm.allOptions).toEqual([
        { label: 'Value 1', value: 'value1' },
        { label: 'Value 2', value: 'value2' },
        { label: 'Value 3', value: 'value3' },
      ]);
    });

    // `inputSettings` is optional on the attribute configuration, and every read of it in the
    // component is optional-chained. `toOption` falls back to `{}`, so elements are used as-is.
    // Dropping the settings suspends the load rather than abandoning it, which is what leaves the
    // fetch installed and still requestable here.
    it('should use the fetched element as-is when inputSettings is absent', async () => {
      await wrapper.setProps({
        definition: { name: 'type', type: 'String', input: 'DynamicList' },
      });
      await nextTick();
      wrapper.vm.allOptions = [];

      await wrapper.vm.fetchPage();

      expect(wrapper.vm.allOptions).toEqual([
        { label: 'Value 1', value: 'value1' },
        { label: 'Value 2', value: 'value2' },
        { label: 'Value 3', value: 'value3' },
      ]);
    });

    it('should map fetched elements with the option label and value templates', async () => {
      mountingOptions.props.definition.inputSettings.optionLabel =
        '{{ lastname }} {{ firstname }}';
      mountingOptions.props.definition.inputSettings.optionValue = '{{ id }}';
      mockGetDynamicListPage.mockResolvedValue({
        ...mockPage,
        content: [
          { id: 'account-1', lastname: 'Doe', firstname: 'John' },
          { id: 'account-2', lastname: 'Smith', firstname: 'Jane' },
        ],
      });
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      wrapper.vm.allOptions = [];

      await wrapper.vm.fetchPage();

      expect(wrapper.vm.allOptions).toEqual([
        { label: 'Doe John', value: 'account-1' },
        { label: 'Smith Jane', value: 'account-2' },
      ]);
    });

    it('should keep the element value when only the option label template is set', async () => {
      mountingOptions.props.definition.inputSettings.optionLabel =
        '{{ lastname }} {{ firstname }}';
      mockGetDynamicListPage.mockResolvedValue({
        ...mockPage,
        content: [
          {
            lastname: 'Doe',
            firstname: 'John',
            label: 'raw label',
            value: 'raw-value',
          },
        ],
      });
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      wrapper.vm.allOptions = [];

      await wrapper.vm.fetchPage();

      expect(wrapper.vm.allOptions).toEqual([
        { label: 'Doe John', value: 'raw-value' },
      ]);
    });

    it('should keep the element label when only the option value template is set', async () => {
      mountingOptions.props.definition.inputSettings.optionValue = '{{ id }}';
      mockGetDynamicListPage.mockResolvedValue({
        ...mockPage,
        content: [{ id: 'account-1', label: 'raw label', value: 'raw-value' }],
      });
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      wrapper.vm.allOptions = [];

      await wrapper.vm.fetchPage();

      expect(wrapper.vm.allOptions).toEqual([
        { label: 'raw label', value: 'account-1' },
      ]);
    });

    it('should disable an option when its disabled template renders to true', async () => {
      mountingOptions.props.definition.inputSettings.optionDisabled =
        '{{ disabled }}';
      mockGetDynamicListPage.mockResolvedValue({
        ...mockPage,
        content: [
          { label: 'Taken', value: 'taken', disabled: true },
          { label: 'Free', value: 'free', disabled: false },
        ],
      });
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      wrapper.vm.allOptions = [];

      await wrapper.vm.fetchPage();

      expect(wrapper.vm.allOptions).toEqual([
        { label: 'Taken', value: 'taken', disable: true },
        { label: 'Free', value: 'free', disable: false },
      ]);
    });

    it('should keep an option enabled when its disabled template renders to anything but true', async () => {
      mountingOptions.props.definition.inputSettings.optionDisabled =
        '{{ disabled }}';
      mockGetDynamicListPage.mockResolvedValue({
        ...mockPage,
        content: [
          { label: 'Yes', value: 'yes', disabled: 'yes' },
          { label: 'One', value: 'one', disabled: 1 },
          { label: 'Unset', value: 'unset' },
        ],
      });
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      wrapper.vm.allOptions = [];

      await wrapper.vm.fetchPage();

      expect(wrapper.vm.allOptions).toEqual([
        { label: 'Yes', value: 'yes', disable: false },
        { label: 'One', value: 'one', disable: false },
        { label: 'Unset', value: 'unset', disable: false },
      ]);
    });

    it('should expose the edited entity to the disabled template without shadowing the element', async () => {
      mountingOptions.props.definition.inputSettings.optionDisabled =
        '{{ entity.ownerId }}';
      mountingOptions.props.entity = { ownerId: true };
      mockGetDynamicListPage.mockResolvedValue({
        ...mockPage,
        content: [
          { label: 'Plain', value: 'plain' },
          {
            label: 'Shadowing',
            value: 'shadowing',
            entity: { ownerId: false },
          },
        ],
      });
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      wrapper.vm.allOptions = [];

      await wrapper.vm.fetchPage();

      expect(wrapper.vm.allOptions).toEqual([
        { label: 'Plain', value: 'plain', disable: true },
        { label: 'Shadowing', value: 'shadowing', disable: false },
      ]);
    });

    it('should never disable the option holding the preset value', async () => {
      mountingOptions.props.definition.inputSettings.optionDisabled =
        '{{ disabled }}';
      mountingOptions.props.entity = { name: 'entity-name', type: 'taken' };
      mockGetDynamicListPage.mockResolvedValue({
        ...mockPage,
        content: [
          { label: 'Taken', value: 'taken', disabled: true },
          { label: 'Other', value: 'other', disabled: true },
        ],
      });
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      wrapper.vm.allOptions = [];

      await wrapper.vm.fetchPage();

      expect(wrapper.vm.allOptions).toEqual([
        { label: 'Taken', value: 'taken', disable: false },
        { label: 'Other', value: 'other', disable: true },
      ]);
    });

    it('should never disable the option holding a numeric preset value', async () => {
      mountingOptions.props.definition.inputSettings.optionValue = '{{ id }}';
      mountingOptions.props.definition.inputSettings.optionDisabled =
        '{{ disabled }}';
      mountingOptions.props.entity = { name: 'entity-name', type: 2 };
      mockGetDynamicListPage.mockResolvedValue({
        ...mockPage,
        content: [
          { id: 2, label: 'Two', disabled: true },
          { id: 3, label: 'Three', disabled: true },
        ],
      });
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      wrapper.vm.allOptions = [];

      await wrapper.vm.fetchPage();

      expect(wrapper.vm.allOptions).toEqual([
        { label: 'Two', value: '2', disable: false },
        { label: 'Three', value: '3', disable: true },
      ]);
    });

    it('should report a template that fails to render as a fetch error and leave the page to be requested again', async () => {
      mountingOptions.props.definition.inputSettings.optionDisabled =
        '{% broken';
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await nextTick();
      await nextTick();

      expect(wrapper.vm.error).toBe('validation.dynamicList.fetchError');
      expect(wrapper.vm.allOptions).toEqual([]);
      expect(wrapper.vm.isLoading).toBe(false);
      expect(wrapper.vm.currentFetch.nextPage).toBe(0);
      expect(wrapper.vm.currentFetch.hasMore).toBe(true);
    });

    it('should leave the option without a disabled state when no disabled template is set', async () => {
      mountingOptions.props.definition.inputSettings.optionValue = '{{ id }}';
      mockGetDynamicListPage.mockResolvedValue({
        ...mockPage,
        content: [{ id: 'account-1', label: 'Taken', disabled: true }],
      });
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      wrapper.vm.allOptions = [];

      await wrapper.vm.fetchPage();

      expect(wrapper.vm.allOptions).toEqual([
        { label: 'Taken', value: 'account-1' },
      ]);
    });

    it('should set hasMore based on last page flag', async () => {
      wrapper.vm.currentFetch.hasMore = true;
      mockGetDynamicListPage.mockResolvedValue({
        ...mockPage,
        last: true,
      });

      await wrapper.vm.fetchPage();

      expect(wrapper.vm.currentFetch.hasMore).toEqual(false);
    });

    it('should set error on fetch failure', async () => {
      mockGetDynamicListPage.mockRejectedValue(new Error('Network error'));
      await wrapper.vm.fetchPage();

      expect(wrapper.vm.error).toEqual('validation.dynamicList.fetchError');
      expect(wrapper.vm.isLoading).toEqual(false);
    });

    it('should set error when the response carries no content', async () => {
      wrapper.vm.currentFetch.nextPage = 7;
      mockGetDynamicListPage.mockResolvedValue({});

      await wrapper.vm.fetchPage();

      expect(wrapper.vm.error).toEqual('validation.dynamicList.fetchError');
      expect(wrapper.vm.isLoading).toEqual(false);
      expect(wrapper.vm.currentFetch.nextPage).toEqual(7);
    });

    it('should discard a failure from a fetch that was replaced', async () => {
      let rejectPage;
      mockGetDynamicListPage.mockImplementation(
        () =>
          new Promise((_, reject) => {
            rejectPage = reject;
          })
      );

      const stalePage = wrapper.vm.fetchPage();
      wrapper.vm.cancelFetch();
      rejectPage(new Error('Network error'));
      await stalePage;

      expect(wrapper.vm.error).toBeNull();
    });
  });

  describe('Test ref: presetValue', () => {
    beforeEach(() => {
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
    });

    it('should be initialized with the entity value', async () => {
      mountingOptions.props.entity.type = 'value1';
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);

      expect(wrapper.vm.presetValue).toBe('value1');
    });

    it('should follow a value set from outside the field', async () => {
      await wrapper.setProps({
        entity: { name: 'entity-name', type: 'value2' },
      });

      expect(wrapper.vm.presetValue).toBe('value2');
      expect(wrapper.vm.localValue).toBe('value2');
    });

    it('should read a numeric entity value as a string, like the rendered option values', () => {
      mountingOptions.props.entity.type = 2;
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);

      expect(wrapper.vm.presetValue).toBe('2');
      expect(wrapper.vm.localValue).toBe('2');
    });

    it('should read a numeric value set from outside the field as a string', async () => {
      await wrapper.setProps({
        entity: { name: 'entity-name', type: 3 },
      });

      expect(wrapper.vm.presetValue).toBe('3');
      expect(wrapper.vm.localValue).toBe('3');
    });

    it('should match a numeric entity value with its rendered option, without placeholder', async () => {
      mountingOptions.props.entity.type = 2;
      mountingOptions.props.definition.inputSettings.optionLabel =
        '{{ label }}';
      mountingOptions.props.definition.inputSettings.optionValue = '{{ id }}';
      mockGetDynamicListPage.mockResolvedValue({
        ...mockPage,
        last: true,
        content: [
          { id: 1, label: 'One' },
          { id: 2, label: 'Two' },
        ],
      });
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await nextTick();
      await nextTick();

      expect(wrapper.vm.allOptions).toEqual([
        { label: 'One', value: '1' },
        { label: 'Two', value: '2' },
      ]);
      expect(wrapper.emitted('update:entity')).toBeUndefined();
    });

    it('should match a numeric entity value with a numeric option value from the backend, without placeholder', async () => {
      mountingOptions.props.entity.type = 2;
      mockGetDynamicListPage.mockResolvedValue({
        ...mockPage,
        last: true,
        content: [
          { label: 'One', value: 1 },
          { label: 'Two', value: 2 },
        ],
      });
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await nextTick();
      await nextTick();

      expect(wrapper.vm.allOptions).toEqual([
        { label: 'One', value: '1' },
        { label: 'Two', value: '2' },
      ]);
      expect(wrapper.emitted('update:entity')).toBeUndefined();
    });

    it('should not follow a value picked in the field once the parent sends it back', async () => {
      wrapper.vm.localValue = 'value3';
      wrapper.vm.updateValue();
      await wrapper.setProps({
        entity: { name: 'entity-name', type: 'value3' },
      });

      expect(wrapper.vm.presetValue).toBeNull();
      expect(wrapper.vm.localValue).toBe('value3');
    });

    it('should be dropped with the selection when the route changes', async () => {
      mountingOptions.props.entity = {
        name: 'entity-name',
        organizationId: 'org-1',
        type: 'unit-a',
      };
      mountingOptions.props.definition.inputSettings.route =
        '/api/organizations/{{ entity.organizationId }}/units';
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await nextTick();
      await nextTick();
      expect(wrapper.vm.presetValue).toBe('unit-a');

      await wrapper.setProps({
        entity: {
          name: 'entity-name',
          organizationId: 'org-2',
          type: 'unit-a',
        },
      });
      await nextTick();

      expect(wrapper.vm.presetValue).toBeNull();
    });
  });

  describe('Test function: refreshOptions', () => {
    beforeEach(async () => {
      mountingOptions.props.definition.inputSettings.optionDisabled =
        '{{ hasItem }}';
      mockGetDynamicListPage.mockResolvedValue({
        ...mockPage,
        content: [{ label: 'Value 1', value: 'value1', hasItem: false }],
      });
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await nextTick();
      await nextTick();
      mockGetDynamicListPage.mockClear();
    });

    it('should render the loaded options again when the entity changes, without any request', async () => {
      mockGetDynamicListPage.mockResolvedValue({
        ...mockPage,
        content: [{ label: 'Value 1', value: 'value1', hasItem: true }],
      });
      wrapper.vm.loadedElements[0].hasItem = true;

      await wrapper.setProps({ entity: { name: 'renamed' } });

      expect(wrapper.vm.allOptions).toEqual([
        { label: 'Value 1', value: 'value1', disable: true },
      ]);
      expect(mockGetDynamicListPage).not.toHaveBeenCalled();
    });

    it('should keep the placeholder of a value the options do not hold', async () => {
      await wrapper.setProps({
        entity: { name: 'entity-name', type: 'missing' },
      });

      expect(wrapper.vm.allOptions).toEqual([
        { label: 'missing', value: 'missing' },
        { label: 'Value 1', value: 'value1', disable: false },
      ]);
    });

    it('should keep the options as they are when a template fails to render', async () => {
      await wrapper.setProps({
        definition: {
          ...mountingOptions.props.definition,
          inputSettings: {
            ...mountingOptions.props.definition.inputSettings,
            optionDisabled: '{% broken',
          },
        },
      });
      await wrapper.setProps({ entity: { name: 'renamed' } });

      expect(wrapper.vm.error).toBe('validation.dynamicList.fetchError');
      expect(wrapper.vm.allOptions).toEqual([
        { label: 'Value 1', value: 'value1', disable: false },
      ]);
    });

    it('should do nothing while no element is loaded', async () => {
      wrapper.vm.loadedElements.length = 0;
      wrapper.vm.allOptions = [];

      await wrapper.setProps({ entity: { name: 'renamed' } });

      expect(wrapper.vm.allOptions).toEqual([]);
    });
  });

  describe('Test computed: disabledText', () => {
    it('should be empty when the field has no disabledText translation', () => {
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);

      expect(wrapper.vm.disabledText).toBe('');
      expect(mockTranslateOrDefault).toHaveBeenCalledWith('', 'disabledText');
    });

    it('should hold the disabledText translation when the field has one', () => {
      mockTranslateOrDefault.mockImplementation((defaultValue, key) =>
        key === 'disabledText' ? 'Already assigned' : defaultValue
      );
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);

      expect(wrapper.vm.disabledText).toBe('Already assigned');
    });
  });

  describe('Test function: onVirtualScroll', () => {
    beforeEach(async () => {
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await nextTick();
      await nextTick();
      mockGetDynamicListPage.mockClear();
    });

    it('should not fetch when not at the end of the list', async () => {
      wrapper.vm.allOptions = [
        { label: 'Value 4', value: 'value4' },
        { label: 'Value 5', value: 'value5' },
      ];
      wrapper.vm.onVirtualScroll({ to: 0, ref: null });
      await nextTick();

      expect(mockGetDynamicListPage).not.toHaveBeenCalled();
    });

    it('should fetch next page when scroll reaches end', async () => {
      wrapper.vm.allOptions = [
        { label: 'Value 4', value: 'value4' },
        { label: 'Value 5', value: 'value5' },
      ];
      wrapper.vm.onVirtualScroll({ to: 2, ref: null });
      await nextTick();

      expect(mockGetDynamicListPage).toHaveBeenCalled();
    });
  });

  describe('Test computed: rules', () => {
    beforeEach(() => {
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
    });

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
          name: 'type',
          hasValidations: true,
          required: true,
          inputSettings: {
            route: '/api/types',
            unique: true,
          },
        },
      });

      expect(wrapper.vm.rules).toEqual([]);
    });

    it('should return empty array if ignoreRules field from inputSettings is true', async () => {
      await wrapper.setProps({
        ignoreRules: false,
        definition: {
          name: 'type',
          hasValidations: true,
          required: true,
          inputSettings: {
            route: '/api/types',
            unique: true,
            ignoreRules: true,
          },
        },
      });

      expect(wrapper.vm.rules).toEqual([]);
    });

    it('should return rules if ignoreRules is false', async () => {
      await wrapper.setProps({
        ignoreRules: false,
        definition: {
          name: 'type',
          hasValidations: true,
          required: true,
          inputSettings: {
            route: '/api/types',
            unique: true,
            ignoreRules: false,
          },
        },
      });

      expect(wrapper.vm.rules.length).toEqual(3);
    });

    it('should return rules if ignoreRules is unset', async () => {
      await wrapper.setProps({
        definition: {
          name: 'type',
          hasValidations: true,
          required: true,
          inputSettings: {
            route: '/api/types',
            unique: true,
          },
        },
      });

      expect(wrapper.vm.rules.length).toEqual(3);
    });
  });

  describe('Test function: ensurePresetValueInOptions', () => {
    it('should add placeholder when entity has preset value not in options', async () => {
      mountingOptions.props.entity.type = 'unknown-value';
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await nextTick();
      await nextTick();

      expect(wrapper.vm.allOptions[0]).toEqual({
        label: 'unknown-value',
        value: 'unknown-value',
      });
      expect(wrapper.vm.allOptions.length).toEqual(4);
    });

    it('should not add placeholder when entity value is found in options', async () => {
      mountingOptions.props.entity.type = 'value2';
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await nextTick();
      await nextTick();

      expect(wrapper.vm.allOptions.length).toEqual(3);
      expect(wrapper.vm.allOptions.every((o) => o.label !== 'value2')).toBe(
        true
      );
    });

    it('should not add placeholder when entity has no value', async () => {
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await nextTick();
      await nextTick();

      expect(wrapper.vm.allOptions.length).toEqual(3);
    });
  });

  describe('Test function: clearSelection', () => {
    beforeEach(() => {
      mountingOptions.props.entity.type = 'unit-a';
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
    });

    it('should reset localValue and emit the entity without the value', () => {
      expect(wrapper.vm.localValue).toEqual('unit-a');

      wrapper.vm.clearSelection();

      expect(wrapper.vm.localValue).toBeNull();
      expect(wrapper.emitted('update:entity')[0]).toEqual([
        {
          name: 'entity-name',
          type: null,
        },
      ]);
    });

    it('should not emit when nothing is selected', () => {
      wrapper.vm.localValue = null;

      wrapper.vm.clearSelection();

      expect(wrapper.vm.localValue).toBeNull();
      expect(wrapper.emitted('update:entity')).toBeUndefined();
    });
  });

  describe('Test function: removePlaceholderIfResolved', () => {
    it('should remove placeholder when real option is loaded on subsequent page', async () => {
      mountingOptions.props.entity.type = 'value-on-page2';
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await nextTick();
      await nextTick();

      expect(wrapper.vm.allOptions[0]).toEqual({
        label: 'value-on-page2',
        value: 'value-on-page2',
      });

      mockGetDynamicListPage.mockResolvedValue({
        ...mockPage,
        content: [{ label: 'Real Label', value: 'value-on-page2' }],
        last: true,
      });
      await wrapper.vm.fetchPage();

      const matching = wrapper.vm.allOptions.filter(
        (o) => o.value === 'value-on-page2'
      );
      expect(matching.length).toEqual(1);
      expect(matching[0].label).toEqual('Real Label');
    });

    // Two real options sharing a value is a backend duplicate, not a placeholder: a placeholder is
    // identified by `label === value`, and neither of these is. Nothing must be removed — the
    // duplicate-count check alone would otherwise delete a legitimate option.
    it('should remove nothing when duplicate options are not placeholders', async () => {
      mountingOptions.props.entity.type = 'value1';
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await nextTick();
      await nextTick();
      wrapper.vm.allOptions = [{ label: 'First label', value: 'value1' }];
      mockGetDynamicListPage.mockResolvedValue({
        ...mockPage,
        content: [{ label: 'Second label', value: 'value1' }],
        last: true,
      });

      await wrapper.vm.fetchPage();

      expect(wrapper.vm.allOptions).toEqual([
        { label: 'First label', value: 'value1' },
        { label: 'Second label', value: 'value1' },
      ]);
    });
  });

  describe('Test function: updateValue', () => {
    beforeEach(() => {
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
    });

    it('should emit event', () => {
      wrapper.vm.localValue = 'admin';

      wrapper.vm.updateValue();

      expect(wrapper.emitted('update:entity')).toBeTruthy();
      expect(wrapper.emitted('update:entity')[0]).toEqual([
        {
          name: 'entity-name',
          type: 'admin',
        },
      ]);
    });
  });

  describe('Test watch: entity', () => {
    beforeEach(() => {
      mountingOptions.props.entity.type = 'standard';
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
    });

    it('should update localValue when entity attribute value changes', async () => {
      expect(wrapper.vm.localValue).toEqual('standard');

      await wrapper.setProps({
        entity: {
          name: 'entity-name',
          type: 'premium',
        },
      });

      expect(wrapper.vm.localValue).toEqual('premium');
    });

    it('should set localValue to null when attribute is undefined', async () => {
      expect(wrapper.vm.localValue).toEqual('standard');

      await wrapper.setProps({
        entity: {
          name: 'entity-name',
        },
      });

      expect(wrapper.vm.localValue).toEqual(null);
    });

    it('should set localValue to null when attribute is null', async () => {
      expect(wrapper.vm.localValue).toEqual('standard');

      await wrapper.setProps({
        entity: {
          name: 'entity-name',
          type: null,
        },
      });

      expect(wrapper.vm.localValue).toEqual(null);
    });

    it('should update localValue when entity reference changes', async () => {
      const newEntity = {
        name: 'updated-name',
        type: 'enterprise',
      };
      expect(wrapper.vm.localValue).toEqual('standard');

      await wrapper.setProps({ entity: newEntity });

      expect(wrapper.vm.localValue).toEqual('enterprise');
    });

    it('should not update localValue when another entity attribute changes', async () => {
      wrapper.vm.localValue = 'free';

      await wrapper.setProps({
        entity: {
          name: 'updated-name',
          type: 'standard',
        },
      });

      expect(wrapper.vm.localValue).toEqual('free');
    });
  });

  describe('Test nested attributes', () => {
    beforeEach(() => {
      mountingOptions.props.definition.name = 'extraParameters.type';
      mountingOptions.props.entity.extraParameters = {
        type: 'value1',
        login: 'jdoe',
      };
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
    });

    it('should read the value from the nested path', () => {
      expect(wrapper.vm.localValue).toEqual('value1');
    });

    it('should emit the complete entity with only the nested value updated', () => {
      wrapper.vm.localValue = 'value2';

      wrapper.vm.updateValue();

      expect(wrapper.emitted('update:entity')[0]).toEqual([
        {
          name: 'entity-name',
          extraParameters: { type: 'value2', login: 'jdoe' },
        },
      ]);
    });

    it('should create missing intermediate objects when updating', () => {
      delete mountingOptions.props.entity.extraParameters;
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      wrapper.vm.localValue = 'value2';

      wrapper.vm.updateValue();

      expect(wrapper.emitted('update:entity')[0]).toEqual([
        {
          name: 'entity-name',
          extraParameters: { type: 'value2' },
        },
      ]);
    });
  });

  describe('Test setting: multiple', () => {
    beforeEach(() => {
      mountingOptions.props.definition.inputSettings.multiple = true;
    });

    it('should select several options', () => {
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);

      expect(wrapper.vm.isMultiple).toBe(true);
    });

    it('should select a single option by default', () => {
      delete mountingOptions.props.definition.inputSettings.multiple;
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);

      expect(wrapper.vm.isMultiple).toBe(false);
    });

    it('should read the entity value as an array of option values', () => {
      mountingOptions.props.entity.type = [1, 'value2'];
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);

      expect(wrapper.vm.localValue).toEqual(['1', 'value2']);
    });

    it('should emit as numbers the numeric values an optionValue lookup renders', async () => {
      mountingOptions.props.entity.type = [42];
      mountingOptions.props.definition.inputSettings.optionValue = '{{ id }}';
      mountingOptions.props.definition.inputSettings.optionLabel =
        '{{ label }} ({{ id }})';
      mockGetDynamicListPage.mockResolvedValue({
        ...mockPage,
        content: [
          { label: 'A', id: 42 },
          { label: 'B', id: 43 },
          { label: 'C', id: 'C-44' },
        ],
      });
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await flushPromises();

      wrapper.vm.localValue = ['42', '43', 'C-44'];
      wrapper.vm.updateValue();

      expect(wrapper.emitted('update:entity')[0][0].type).toEqual([
        42,
        43,
        'C-44',
      ]);
    });

    it('should keep as strings the values a composed optionValue renders', async () => {
      mountingOptions.props.definition.inputSettings.optionValue =
        'ROLE_{{ id }}';
      mockGetDynamicListPage.mockResolvedValue({
        ...mockPage,
        content: [{ label: 'A', id: 42 }],
      });
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await flushPromises();

      wrapper.vm.localValue = ['ROLE_42'];
      wrapper.vm.updateValue();

      expect(wrapper.emitted('update:entity')[0][0].type).toEqual(['ROLE_42']);
    });

    it('should emit the numeric values as numbers, whether preset or picked', async () => {
      mountingOptions.props.entity.type = [1, 'value2'];
      mockGetDynamicListPage.mockResolvedValue({
        ...mockPage,
        content: [{ label: 'Three', value: 3 }],
      });
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await flushPromises();

      wrapper.vm.localValue = ['1', 'value2', '3'];
      wrapper.vm.updateValue();

      expect(wrapper.emitted('update:entity')[0][0].type).toEqual([
        1,
        'value2',
        3,
      ]);
    });

    it('should read an unset entity value as an empty selection', () => {
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);

      expect(wrapper.vm.localValue).toEqual([]);
    });

    it('should add one placeholder per preset value not loaded yet', async () => {
      mountingOptions.props.entity.type = ['value2', 'later-1', 'later-2'];
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await nextTick();
      await nextTick();

      expect(wrapper.vm.allOptions.map((option) => option.value)).toEqual([
        'later-2',
        'later-1',
        'value1',
        'value2',
        'value3',
      ]);
    });

    it('should remove the placeholder of a preset value once its option is loaded', async () => {
      mountingOptions.props.entity.type = ['later-1', 'later-2'];
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await nextTick();
      await nextTick();
      mockGetDynamicListPage.mockResolvedValue({
        ...mockPage,
        content: [{ label: 'Later 1', value: 'later-1' }],
        last: true,
      });

      await wrapper.vm.fetchPage();

      expect(
        wrapper.vm.allOptions.filter((option) => option.value === 'later-1')
      ).toEqual([{ label: 'Later 1', value: 'later-1' }]);
      expect(wrapper.vm.allOptions[0]).toEqual({
        label: 'later-2',
        value: 'later-2',
      });
    });

    it('should never disable the options holding a preset value', async () => {
      mountingOptions.props.definition.inputSettings.optionDisabled =
        '{{ disabled }}';
      mountingOptions.props.entity.type = ['taken-1', 'taken-2'];
      mockGetDynamicListPage.mockResolvedValue({
        ...mockPage,
        content: [
          { label: 'Taken 1', value: 'taken-1', disabled: true },
          { label: 'Taken 2', value: 'taken-2', disabled: true },
          { label: 'Other', value: 'other', disabled: true },
        ],
      });
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      wrapper.vm.allOptions = [];

      await wrapper.vm.fetchPage();

      expect(wrapper.vm.allOptions).toEqual([
        { label: 'Taken 1', value: 'taken-1', disable: false },
        { label: 'Taken 2', value: 'taken-2', disable: false },
        { label: 'Other', value: 'other', disable: true },
      ]);
    });

    it('should never disable a selected option, so that its chip can still be removed', async () => {
      mountingOptions.props.definition.inputSettings.optionDisabled =
        '{{ entity.locked }}';
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await flushPromises();

      wrapper.vm.localValue = ['value1'];
      await wrapper.setProps({
        entity: {
          ...mountingOptions.props.entity,
          type: ['value1'],
          locked: 'true',
        },
      });

      expect(
        wrapper.vm.allOptions.find((option) => option.value === 'value1')
          .disable
      ).toBe(false);
      expect(
        wrapper.vm.allOptions.find((option) => option.value === 'value2')
          .disable
      ).toBe(true);
    });

    it('should clear the selection to an empty array', () => {
      mountingOptions.props.entity.type = ['value1'];
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);

      wrapper.vm.clearSelection();

      expect(wrapper.vm.localValue).toEqual([]);
      expect(wrapper.emitted('update:entity')[0]).toEqual([
        { name: 'entity-name', type: [] },
      ]);
    });

    it('should not emit when the selection is already empty', () => {
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);

      wrapper.vm.clearSelection();

      expect(wrapper.emitted('update:entity')).toBeUndefined();
    });

    it('should not take a selection sent back by the parent as the preset', async () => {
      mountingOptions.props.entity.type = ['value1'];
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      wrapper.vm.localValue = ['value1', 'value2'];

      await wrapper.setProps({
        entity: { name: 'entity-name', type: ['value1', 'value2'] },
      });

      expect(wrapper.vm.presetValue).toEqual(['value1']);
    });

    it('should take a value set from outside the field as the preset', async () => {
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);

      await wrapper.setProps({
        entity: { name: 'entity-name', type: [3, 'value2'] },
      });

      expect(wrapper.vm.presetValue).toEqual(['3', 'value2']);
      expect(wrapper.vm.localValue).toEqual(['3', 'value2']);
    });
  });

  describe('Test prop: templateEntity', () => {
    it('should render the templates with it as entity, the value being read from the entity', () => {
      mountingOptions.props.definition.inputSettings.route =
        '/api/{{ entity.name }}';
      mountingOptions.props.templateEntity = { name: 'whole-entity' };
      mountingOptions.props.entity = { type: 'value1' };
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);

      expect(wrapper.vm.renderedRoute).toEqual('/api/whole-entity');
      expect(wrapper.vm.localValue).toEqual('value1');
    });

    it('should render the loaded options again when it changes, without any request', async () => {
      mountingOptions.props.definition.inputSettings.optionDisabled =
        '{{ entity.locked }}';
      mountingOptions.props.templateEntity = { name: 'entity-name' };
      mockGetDynamicListPage.mockResolvedValue({
        ...mockPage,
        content: [{ label: 'Value 1', value: 'value1' }],
      });
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await flushPromises();
      mockGetDynamicListPage.mockClear();

      await wrapper.setProps({
        templateEntity: { name: 'entity-name', locked: 'true' },
      });

      expect(wrapper.vm.allOptions).toEqual([
        { label: 'Value 1', value: 'value1', disable: true },
      ]);
      expect(mockGetDynamicListPage).not.toHaveBeenCalled();
    });
  });

  describe('Test prop: context', () => {
    beforeEach(() => {
      mountingOptions.props.context = { item: { id: 'TEAM_42' } };
    });

    it('should render the route template against the context', async () => {
      mountingOptions.props.definition.inputSettings.route =
        '/api/teams/{{ item.id }}/roles';
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await nextTick();

      expect(wrapper.vm.renderedRoute).toEqual('/api/teams/TEAM_42/roles');
      expect(mockGetDynamicListPage).toHaveBeenCalledWith(
        '/api/teams/TEAM_42/roles',
        expect.anything(),
        expect.anything()
      );
    });

    it('should resolve the route dependencies against the context', async () => {
      mountingOptions.props.definition.inputSettings.routeDependencies = [
        'item.id',
      ];
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);

      expect(wrapper.vm.areDependenciesSatisfied).toEqual(true);

      await wrapper.setProps({ context: { item: { id: '' } } });

      expect(wrapper.vm.areDependenciesSatisfied).toEqual(false);
    });

    it('should render the option templates with the context', async () => {
      mountingOptions.props.definition.inputSettings.optionLabel =
        '{{ name }} ({{ item.id }})';
      mountingOptions.props.definition.inputSettings.optionValue = '{{ id }}';
      mountingOptions.props.definition.inputSettings.optionDisabled =
        '{{ item.locked }}';
      mountingOptions.props.context = {
        item: { id: 'TEAM_42', locked: 'true' },
      };
      mockGetDynamicListPage.mockResolvedValue({
        ...mockPage,
        content: [{ id: 'ROLE_1', name: 'Manager' }],
      });
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      wrapper.vm.allOptions = [];

      await wrapper.vm.fetchPage();

      expect(wrapper.vm.allOptions).toEqual([
        { label: 'Manager (TEAM_42)', value: 'ROLE_1', disable: true },
      ]);
    });

    it('should let the element win over the context', async () => {
      mountingOptions.props.definition.inputSettings.optionLabel = '{{ item }}';
      mountingOptions.props.context = { item: 'from-context' };
      mockGetDynamicListPage.mockResolvedValue({
        ...mockPage,
        content: [{ item: 'from-element', value: 'v1' }],
      });
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      wrapper.vm.allOptions = [];

      await wrapper.vm.fetchPage();

      expect(wrapper.vm.allOptions[0].label).toEqual('from-element');
    });

    it('should keep the entity available next to the context', async () => {
      mountingOptions.props.definition.inputSettings.route =
        '/api/{{ entity.name }}/{{ item.id }}';
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);

      expect(wrapper.vm.renderedRoute).toEqual('/api/entity-name/TEAM_42');
    });

    it('should keep the entity over a context variable named entity', () => {
      mountingOptions.props.definition.inputSettings.route =
        '/api/{{ entity.name }}';
      mountingOptions.props.context = { entity: { name: 'from-context' } };
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);

      expect(wrapper.vm.renderedRoute).toEqual('/api/entity-name');
    });

    it('should reload the options when the context changes the route', async () => {
      mountingOptions.props.definition.inputSettings.route =
        '/api/teams/{{ item.id }}/roles';
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await nextTick();

      await wrapper.setProps({ context: { item: { id: 'TEAM_43' } } });
      await nextTick();

      expect(mockGetDynamicListPage).toHaveBeenLastCalledWith(
        '/api/teams/TEAM_43/roles',
        expect.anything(),
        expect.anything()
      );
    });
  });

  describe('Test setting: loadOnOpen', () => {
    beforeEach(() => {
      mountingOptions.props.definition.inputSettings.loadOnOpen = true;
    });

    it('should not request anything until the list is opened', async () => {
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await nextTick();
      await nextTick();

      expect(mockGetDynamicListPage).not.toHaveBeenCalled();
      expect(wrapper.vm.allOptions).toEqual([]);
    });

    it('should load at once a list holding preset values, so that they show their labels', async () => {
      mountingOptions.props.definition.inputSettings.multiple = true;
      mountingOptions.props.entity.type = ['value1', 'value9'];
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await flushPromises();

      expect(mockGetDynamicListPage).toHaveBeenCalledTimes(1);
      expect(wrapper.vm.allOptions).toEqual([
        { label: 'value9', value: 'value9' },
        ...mockPage.content,
      ]);
    });

    it('should load the first page when the list is opened', async () => {
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await nextTick();

      await wrapper.vm.onPopupShow();

      expect(mockGetDynamicListPage).toHaveBeenCalledTimes(1);
      expect(mockGetDynamicListPage).toHaveBeenCalledWith(
        '/api/types',
        { page: 0, size: 10 },
        expect.anything()
      );
      expect(wrapper.vm.allOptions).toEqual(mockPage.content);
    });

    it('should not load the first page again when the list is opened again', async () => {
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await nextTick();

      await wrapper.vm.onPopupShow();
      await wrapper.vm.onPopupShow();

      expect(mockGetDynamicListPage).toHaveBeenCalledTimes(1);
    });

    it('should load at once a route changed after the list was opened', async () => {
      mountingOptions.props.definition.inputSettings.route =
        '/api/{{ entity.name }}';
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await nextTick();
      await wrapper.vm.onPopupShow();

      await wrapper.setProps({ entity: { name: 'other' } });
      await nextTick();

      expect(mockGetDynamicListPage).toHaveBeenLastCalledWith(
        '/api/other',
        { page: 0, size: 10 },
        expect.anything()
      );
    });

    it('should not load anything when opened while a dependency is empty', async () => {
      mountingOptions.props.definition.inputSettings.routeDependencies = [
        'entity.organizationId',
      ];
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await nextTick();

      await wrapper.vm.onPopupShow();

      expect(mockGetDynamicListPage).not.toHaveBeenCalled();
    });

    it('should say that a loaded list is empty when it has a noOption translation', async () => {
      mockTranslateOrDefault.mockImplementation((defaultValue, key) =>
        key === 'noOption' ? 'No role for this team' : defaultValue
      );
      mockGetDynamicListPage.mockResolvedValue({
        ...mockPage,
        content: [],
        last: true,
      });
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await flushPromises();

      await wrapper.vm.onPopupShow();

      expect(mockGetDynamicListPage).toHaveBeenCalledTimes(1);
      expect(wrapper.vm.allOptions).toEqual([]);
      expect(wrapper.vm.noOptionText).toEqual('No role for this team');
    });

    it('should load at once a disabled list holding preset values', async () => {
      mountingOptions.props.definition.inputSettings.disable = true;
      mountingOptions.props.entity.type = 'value2';
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await flushPromises();

      expect(mockGetDynamicListPage).toHaveBeenCalledTimes(1);
      expect(wrapper.vm.allOptions).toEqual(mockPage.content);
    });

    it('should load a list once its preset values arrive, such as an entity loaded after the form', async () => {
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await flushPromises();

      await wrapper.setProps({
        entity: { ...mountingOptions.props.entity, type: 'value2' },
      });
      await flushPromises();

      expect(mockGetDynamicListPage).toHaveBeenCalledTimes(1);
      expect(wrapper.vm.allOptions).toEqual(mockPage.content);
    });

    it('should not load the previous route when a value arrives while a dependency is empty', async () => {
      mountingOptions.props.definition.inputSettings.route =
        '/api/{{ entity.organizationId }}/types';
      mountingOptions.props.definition.inputSettings.routeDependencies = [
        'entity.organizationId',
      ];
      mountingOptions.props.entity.organizationId = 'ORG_1';
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await flushPromises();

      await wrapper.setProps({
        entity: { ...mountingOptions.props.entity, organizationId: '' },
      });
      await wrapper.setProps({
        entity: {
          ...mountingOptions.props.entity,
          organizationId: '',
          type: 'value2',
        },
      });
      await flushPromises();

      expect(mockGetDynamicListPage).not.toHaveBeenCalled();
    });

    it('should not load a disabled list without preset value', async () => {
      mountingOptions.props.definition.inputSettings.disable = true;
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await flushPromises();

      expect(mockGetDynamicListPage).not.toHaveBeenCalled();
    });

    it('should request a failed first page again when the list is opened again', async () => {
      mockGetDynamicListPage.mockRejectedValueOnce(new Error('network'));
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await nextTick();

      await wrapper.vm.onPopupShow();
      expect(wrapper.vm.error).toBe('validation.dynamicList.fetchError');

      await wrapper.vm.onPopupShow();

      expect(mockGetDynamicListPage).toHaveBeenCalledTimes(2);
      expect(wrapper.vm.error).toBeNull();
      expect(wrapper.vm.allOptions).toEqual(mockPage.content);
    });

    it('should request a failed first page again on opening without loadOnOpen', async () => {
      delete mountingOptions.props.definition.inputSettings.loadOnOpen;
      mockGetDynamicListPage.mockRejectedValueOnce(new Error('network'));
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await flushPromises();

      await wrapper.vm.onPopupShow();

      expect(mockGetDynamicListPage).toHaveBeenCalledTimes(2);
      expect(wrapper.vm.allOptions).toEqual(mockPage.content);
    });

    it('should load on mount without loadOnOpen, and ignore the opening', async () => {
      delete mountingOptions.props.definition.inputSettings.loadOnOpen;
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await nextTick();
      await nextTick();

      await wrapper.vm.onPopupShow();

      expect(mockGetDynamicListPage).toHaveBeenCalledTimes(1);
    });
  });

  describe('Test ACL', () => {
    it('should be displayed without ACL rule', () => {
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);

      expect(wrapper.vm.isAllowedByAcl).toBe(true);
    });

    it('should be displayed when its ACL rule is allowed, evaluated with its entity', async () => {
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);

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
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);

      await wrapper.setProps({ acl: ['refused'] });

      expect(wrapper.vm.isAllowedByAcl).toBe(false);
    });

    it('should be hidden when the ACL rule of its attribute is refused', async () => {
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);

      await wrapper.setProps({
        definition: { ...wrapper.props('definition'), acl: ['refused'] },
      });

      expect(wrapper.vm.isAllowedByAcl).toBe(false);
    });

    it.each([
      ['its ACL rule', { acl: ['refused'] }],
      [
        'the ACL rule of its attribute',
        {
          definition: {
            ...initialMountingOptions.props.definition,
            acl: ['refused'],
          },
        },
      ],
    ])(
      'should load nothing while %s is refused, then load once it is allowed',
      async (_, refusedProps) => {
        mountingOptions.props = { ...mountingOptions.props, ...refusedProps };
        wrapper = shallowMount(
          EntityAttributeDynamicListField,
          mountingOptions
        );
        await flushPromises();

        expect(mockGetDynamicListPage).not.toHaveBeenCalled();

        await wrapper.setProps({
          acl: undefined,
          definition: initialMountingOptions.props.definition,
        });
        await flushPromises();

        expect(mockGetDynamicListPage).toHaveBeenCalledTimes(1);
      }
    );

    it('should drop the selection when its route changes while it is hidden, without loading, then load the new route once displayed', async () => {
      mountingOptions.props.acl = ['refused'];
      mountingOptions.props.entity.organizationId = 'org-1';
      mountingOptions.props.entity.type = 'unit-a';
      mountingOptions.props.definition.inputSettings.route =
        '/api/organizations/{{ entity.organizationId }}/units';
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await flushPromises();

      await wrapper.setProps({
        entity: {
          name: 'entity-name',
          organizationId: 'org-2',
          type: 'unit-a',
        },
      });
      await flushPromises();

      expect(mockGetDynamicListPage).not.toHaveBeenCalled();
      expect(wrapper.vm.localValue).toBeNull();
      expect(wrapper.emitted('update:entity')).toEqual([
        [{ name: 'entity-name', organizationId: 'org-2', type: null }],
      ]);

      await wrapper.setProps({ acl: ['allowed'] });
      await flushPromises();

      expect(mockGetDynamicListPage).toHaveBeenCalledExactlyOnceWith(
        '/api/organizations/org-2/units',
        { page: 0, size: 10 },
        expect.any(AbortSignal)
      );
    });

    it('should load nothing while the field holding it hides it, still drop the selection when its route changes, then load the new route once displayed', async () => {
      mountingOptions.props.hidden = true;
      mountingOptions.props.entity.organizationId = 'org-1';
      mountingOptions.props.entity.type = 'unit-a';
      mountingOptions.props.definition.inputSettings.route =
        '/api/organizations/{{ entity.organizationId }}/units';
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await flushPromises();

      expect(wrapper.vm.isDisplayed).toBe(false);

      await wrapper.setProps({
        entity: {
          name: 'entity-name',
          organizationId: 'org-2',
          type: 'unit-a',
        },
      });
      await flushPromises();

      expect(mockGetDynamicListPage).not.toHaveBeenCalled();
      expect(wrapper.emitted('update:entity')).toEqual([
        [{ name: 'entity-name', organizationId: 'org-2', type: null }],
      ]);

      await wrapper.setProps({ hidden: false });
      await flushPromises();

      expect(wrapper.vm.isDisplayed).toBe(true);
      expect(mockGetDynamicListPage).toHaveBeenCalledExactlyOnceWith(
        '/api/organizations/org-2/units',
        { page: 0, size: 10 },
        expect.any(AbortSignal)
      );
    });

    it('should not load its route again when it is displayed again after its first page', async () => {
      mountingOptions.props.acl = ['allowed'];
      wrapper = shallowMount(EntityAttributeDynamicListField, mountingOptions);
      await flushPromises();

      await wrapper.setProps({ acl: ['refused'] });
      await wrapper.setProps({ acl: ['allowed'] });
      await flushPromises();

      expect(mockGetDynamicListPage).toHaveBeenCalledTimes(1);
    });

    describe('with loadOnOpen', () => {
      beforeEach(() => {
        mountingOptions.props.definition.inputSettings.loadOnOpen = true;
      });

      it('should not load the preset values received while it is hidden, then load them once it is displayed again', async () => {
        mountingOptions.props.acl = ['allowed'];
        wrapper = shallowMount(
          EntityAttributeDynamicListField,
          mountingOptions
        );
        await flushPromises();

        await wrapper.setProps({
          acl: ['refused'],
          entity: { ...mountingOptions.props.entity, type: 'value2' },
        });
        await flushPromises();

        expect(mockGetDynamicListPage).not.toHaveBeenCalled();
        expect(wrapper.vm.isWaitingForOpening).toBe(true);

        await wrapper.setProps({ acl: ['allowed'] });
        await flushPromises();

        expect(mockGetDynamicListPage).toHaveBeenCalledTimes(1);
        expect(wrapper.vm.allOptions).toEqual(mockPage.content);
      });

      it('should keep waiting for its opening when it is displayed again without preset value', async () => {
        mountingOptions.props.acl = ['allowed'];
        wrapper = shallowMount(
          EntityAttributeDynamicListField,
          mountingOptions
        );
        await flushPromises();

        await wrapper.setProps({ acl: ['refused'] });
        await wrapper.setProps({ acl: ['allowed'] });
        await flushPromises();

        expect(mockGetDynamicListPage).not.toHaveBeenCalled();
        expect(wrapper.vm.isWaitingForOpening).toBe(true);
      });
    });
  });
});
