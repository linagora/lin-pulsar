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

import { uiEventSubject } from '@linagora/lin-pulsar-core';
import { flushPromises, shallowMount } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import GenericSortableListCard from '../../../../src/components/card/GenericSortableListCard.vue';

const mockNotify = vi.fn();
let mockZones = {};
let mockResizeCallback;
let mockUiEventCallback;
const mockUnsubscribe = vi.fn();
const mockHttpGet = vi.fn();
const mockHttpPost = vi.fn(() => Promise.resolve({ data: {} }));
const mockHttpPut = vi.fn(() => Promise.resolve({ data: {} }));
const mockHttpDelete = vi.fn(() => Promise.resolve({ data: {} }));
/** Design props returned for the `draggable` component. */
let mockDraggableUi = {};

/**
 * Resolves the rule of an ACL type as lin-pulsar-core does, then refuses the rules containing `refused`.
 */
const mockIsActionAllowed = vi.fn((acl, type) => {
  const rule = !acl || Array.isArray(acl) ? acl : (acl[type] ?? acl.default);
  return !rule?.includes('refused');
});

/**
 * Refuses the display rules containing `refused`, and the rules containing `needsName` evaluated with an entity
 * without `name`.
 */
const mockIsAllowed = vi.fn(
  (rule, entity) =>
    !rule?.includes('refused') &&
    (!rule?.includes('needsName') || entity?.name != null)
);

vi.mock('@linagora/lin-pulsar-core', async () => {
  const { deepEqual, getNestedValue, setNestedValue } = await vi.importActual(
    '@linagora/lin-pulsar-core'
  );
  return {
    useLinPulsarAcl: () => ({
      isActionAllowed: mockIsActionAllowed,
      isAllowed: mockIsAllowed,
    }),
    getNestedValue,
    setNestedValue,
    getHttpClient: () => ({
      get: mockHttpGet,
      post: mockHttpPost,
      put: mockHttpPut,
      delete: mockHttpDelete,
    }),
    useScopedI18n: () => ({
      t: vi.fn((key) => `translated:${key}`),
      te: vi.fn(() => false),
      translateOrDefault: vi.fn((defaultValue) => defaultValue),
    }),
    useNotify: () => ({
      Notify: mockNotify,
    }),
    useUiDesign: () => ({
      ui: (_namespace, component) =>
        component === 'draggable' ? mockDraggableUi : {},
    }),
    useLinPulsarZoneStore: () => ({
      hasZoneEntries: (zone) => (mockZones[zone]?.length ?? 0) > 0,
    }),
    useValueFormatter: () => ({
      formatValue: vi.fn((value, formatter, options) =>
        value == null || !formatter
          ? value
          : `${value}_formatted_${options?.formatKey}`
      ),
    }),
    useNunjucks: () => ({
      renderString: (value, context) =>
        value
          .replace('{{ entity.id }}', context.entity?.id ?? '')
          .replace('{{ item.id }}', context.item?.id ?? ''),
    }),
    uiEventSubject: {
      next: vi.fn(),
      subscribe: (callback) => {
        mockUiEventCallback = callback;
        return { unsubscribe: mockUnsubscribe };
      },
    },
    deepEqual,
  };
});

vi.mock('vuedraggable', () => ({ default: { template: '<div />' } }));

vi.mock('@vueuse/core', () => ({
  useResizeObserver: vi.fn((_target, callback) => {
    mockResizeCallback = callback;
  }),
}));

describe('Test component: GenericSortableListCard', () => {
  let wrapper;

  const defaultProps = {
    uiNamespace: 'test-namespace',
    i18nScope: 'test-scope',
    instanceId: 'test-instance',
    entity: { id: 'parent-1' },
    formFields: [
      {
        name: 'name',
        type: 'String',
        input: 'Text',
        required: true,
        inputSettings: {},
      },
      {
        name: 'order',
        type: 'Number',
        input: 'Number',
        required: true,
        inputSettings: {},
      },
    ],
    endpoints: {
      find: '/api/parents/{{ entity.id }}/items',
      create: '/api/parents/{{ entity.id }}/items',
      delete: '/api/parents/{{ entity.id }}/items/{{ item.id }}',
      update: '/api/parents/{{ entity.id }}/items/{{ item.id }}',
    },
    itemKey: 'id',
    orderKey: 'order',
    fields: [
      { name: 'name', label: 'columns.name' },
      { name: 'order', label: 'columns.order' },
    ],
  };

  const singlePageResponse = (items) => ({
    data: { content: items, last: true },
  });

  function mountComponent(props = {}, slots = {}) {
    return shallowMount(GenericSortableListCard, {
      props: { ...defaultProps, ...props },
      slots,
      global: { stubs: { LinPulsarZoneRenderer: true } },
    });
  }

  /**
   * Prefix every plugin zone is registered under, derived from localUiNamespace.
   */
  const zonePrefix = 'test-namespace.generic-sortable-list-card';

  /**
   * Mounts the component without a uiNamespace, silencing the resulting Vue warning
   * about the missing required prop.
   * @returns The component wrapper.
   */
  function mountWithoutUiNamespace() {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const mounted = mountComponent({ uiNamespace: undefined });
    warn.mockRestore();

    return mounted;
  }

  beforeEach(() => {
    vi.clearAllMocks();
    mockZones = {};
    mockDraggableUi = {};
    mockResizeCallback = undefined;
    mockHttpGet.mockResolvedValue(singlePageResponse([]));
    wrapper = mountComponent();
  });

  describe('Test computed: localI18nScope', () => {
    it('should append .GenericSortableListCard to the provided i18nScope', () => {
      expect(wrapper.vm.localI18nScope).toBe(
        'test-scope.GenericSortableListCard'
      );
    });

    it('should fall back to instanceId when i18nScope is not provided', () => {
      wrapper = mountComponent({ i18nScope: undefined });
      expect(wrapper.vm.localI18nScope).toBe(
        'test-instance.GenericSortableListCard'
      );
    });

    it('should use GenericSortableListCard alone when neither i18nScope nor instanceId is provided', () => {
      wrapper = mountComponent({ i18nScope: undefined, instanceId: undefined });
      expect(wrapper.vm.localI18nScope).toBe('GenericSortableListCard');
    });
  });

  describe('Test computed: localUiNamespace', () => {
    it('should append .generic-sortable-list-card to the provided uiNamespace', () => {
      expect(wrapper.vm.localUiNamespace).toBe(
        'test-namespace.generic-sortable-list-card'
      );
    });

    it('should fall back to instanceId when uiNamespace is not provided', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      wrapper = mountComponent({ uiNamespace: undefined });
      warn.mockRestore();
      expect(wrapper.vm.localUiNamespace).toBe(
        'test-instance.generic-sortable-list-card'
      );
    });

    it('should use generic-sortable-list-card alone when neither uiNamespace nor instanceId is provided', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      wrapper = mountComponent({
        uiNamespace: undefined,
        instanceId: undefined,
      });
      warn.mockRestore();
      expect(wrapper.vm.localUiNamespace).toBe('generic-sortable-list-card');
    });
  });

  describe('Test computed: beforeFieldLabelsZoneName', () => {
    it('should suffix the local ui namespace with field-labels.before', () => {
      expect(wrapper.vm.beforeFieldLabelsZoneName).toBe(
        `${zonePrefix}.field-labels.before`
      );
    });

    it('should follow the instanceId fallback when uiNamespace is not provided', () => {
      wrapper = mountWithoutUiNamespace();

      expect(wrapper.vm.beforeFieldLabelsZoneName).toBe(
        'test-instance.generic-sortable-list-card.field-labels.before'
      );
    });
  });

  describe('Test computed: afterFieldLabelsZoneName', () => {
    it('should suffix the local ui namespace with field-labels.after', () => {
      expect(wrapper.vm.afterFieldLabelsZoneName).toBe(
        `${zonePrefix}.field-labels.after`
      );
    });
  });

  describe('Test computed: beforeFieldValuesZoneName', () => {
    it('should suffix the local ui namespace with field-values.before', () => {
      expect(wrapper.vm.beforeFieldValuesZoneName).toBe(
        `${zonePrefix}.field-values.before`
      );
    });
  });

  describe('Test computed: afterFieldValuesZoneName', () => {
    it('should suffix the local ui namespace with field-values.after', () => {
      expect(wrapper.vm.afterFieldValuesZoneName).toBe(
        `${zonePrefix}.field-values.after`
      );
    });
  });

  describe('Test computed: hasBeforeFieldsSection', () => {
    it('should be false when neither the slots nor the zones provide content', () => {
      expect(wrapper.vm.hasBeforeFieldsSection).toBe(false);
    });

    it('should be true when the label slot is provided', () => {
      wrapper = mountComponent({}, { 'before-field-labels': '<div />' });
      expect(wrapper.vm.hasBeforeFieldsSection).toBe(true);
    });

    it('should be true when the value slot is provided', () => {
      wrapper = mountComponent({}, { 'before-field-values': '<div />' });
      expect(wrapper.vm.hasBeforeFieldsSection).toBe(true);
    });

    it('should be true when the label zone has an entry', () => {
      mockZones = { [`${zonePrefix}.field-labels.before`]: [{}] };
      wrapper = mountComponent();
      expect(wrapper.vm.hasBeforeFieldsSection).toBe(true);
    });

    it('should be true when the value zone has an entry', () => {
      mockZones = { [`${zonePrefix}.field-values.before`]: [{}] };
      wrapper = mountComponent();
      expect(wrapper.vm.hasBeforeFieldsSection).toBe(true);
    });

    it('should not be impacted by the after fields sources', () => {
      mockZones = { [`${zonePrefix}.field-values.after`]: [{}] };
      wrapper = mountComponent({}, { 'after-field-labels': '<div />' });
      expect(wrapper.vm.hasBeforeFieldsSection).toBe(false);
    });
  });

  describe('Test computed: hasAfterFieldsSection', () => {
    it('should be false when neither the slots nor the zones provide content', () => {
      expect(wrapper.vm.hasAfterFieldsSection).toBe(false);
    });

    it('should be true when the label slot is provided', () => {
      wrapper = mountComponent({}, { 'after-field-labels': '<div />' });
      expect(wrapper.vm.hasAfterFieldsSection).toBe(true);
    });

    it('should be true when the value slot is provided', () => {
      wrapper = mountComponent({}, { 'after-field-values': '<div />' });
      expect(wrapper.vm.hasAfterFieldsSection).toBe(true);
    });

    it('should be true when the label zone has an entry', () => {
      mockZones = { [`${zonePrefix}.field-labels.after`]: [{}] };
      wrapper = mountComponent();
      expect(wrapper.vm.hasAfterFieldsSection).toBe(true);
    });

    it('should be true when the value zone has an entry', () => {
      mockZones = { [`${zonePrefix}.field-values.after`]: [{}] };
      wrapper = mountComponent();
      expect(wrapper.vm.hasAfterFieldsSection).toBe(true);
    });

    it('should not be impacted by the before fields sources', () => {
      mockZones = { [`${zonePrefix}.field-values.before`]: [{}] };
      wrapper = mountComponent({}, { 'before-field-labels': '<div />' });
      expect(wrapper.vm.hasAfterFieldsSection).toBe(false);
    });
  });

  describe('Test computed: resolvedFields', () => {
    it('should translate the label of each field', () => {
      expect(wrapper.vm.resolvedFields.map((field) => field.label)).toEqual([
        'translated:columns.name',
        'translated:columns.order',
      ]);
    });

    it('should preserve the other field properties', () => {
      wrapper = mountComponent({
        fields: [
          {
            name: 'createdAt',
            label: 'columns.createdAt',
            formatter: 'toDate',
            formatOptions: { formatKey: 'application.dateFormat' },
          },
        ],
      });

      expect(wrapper.vm.resolvedFields[0]).toEqual({
        name: 'createdAt',
        label: 'translated:columns.createdAt',
        formatter: 'toDate',
        formatOptions: { formatKey: 'application.dateFormat' },
      });
    });

    it('should return an empty array when no field is configured', () => {
      wrapper = mountComponent({ fields: [] });

      expect(wrapper.vm.resolvedFields).toEqual([]);
    });
  });

  describe('Test computed: formattedItems', () => {
    it('should expose one entry per configured field and drop the other item properties', async () => {
      mockHttpGet.mockResolvedValue(
        singlePageResponse([{ id: 'item-1', order: 1, name: 'First' }])
      );
      wrapper = mountComponent();
      await flushPromises();

      expect(wrapper.vm.formattedItems).toEqual([{ name: 'First', order: 1 }]);
    });

    it('should apply the formatter of each field with its options', async () => {
      mockHttpGet.mockResolvedValue(
        singlePageResponse([
          { id: 'item-1', order: 1, createdAt: '2026-07-30' },
        ])
      );
      wrapper = mountComponent({
        fields: [
          {
            name: 'createdAt',
            label: 'columns.createdAt',
            formatter: 'toDate',
            formatOptions: { formatKey: 'application.dateFormat' },
          },
        ],
      });
      await flushPromises();

      expect(wrapper.vm.formattedItems).toEqual([
        { createdAt: '2026-07-30_formatted_application.dateFormat' },
      ]);
    });

    it('should be empty when no item is loaded', () => {
      expect(wrapper.vm.formattedItems).toEqual([]);
    });

    it.each([
      ['the item has no value for the field', { id: 'item-1', order: 1 }],
      ['the value is null', { id: 'item-1', order: 1, name: null }],
    ])('should fall back to an empty string when %s', async (_label, item) => {
      mockHttpGet.mockResolvedValue(singlePageResponse([item]));
      wrapper = mountComponent();
      await flushPromises();

      expect(wrapper.vm.formattedItems[0].name).toBe('');
    });

    it('should keep a falsy value that is not nullish', async () => {
      mockHttpGet.mockResolvedValue(
        singlePageResponse([{ id: 'item-1', order: 0, name: '' }])
      );
      wrapper = mountComponent();
      await flushPromises();

      expect(wrapper.vm.formattedItems).toEqual([{ name: '', order: 0 }]);
    });

    it('should resolve a nested attribute field against the item', async () => {
      mockHttpGet.mockResolvedValue(
        singlePageResponse([
          { id: 'item-1', order: 1, extraParameters: { login: 'jdoe' } },
        ])
      );
      wrapper = mountComponent({
        fields: [
          { name: 'extraParameters.login', label: 'columns.login' },
          { name: 'order', label: 'columns.order' },
        ],
      });
      await flushPromises();

      expect(wrapper.vm.formattedItems).toEqual([
        { 'extraParameters.login': 'jdoe', order: 1 },
      ]);
    });
  });

  describe('Test function: loadData', () => {
    it('should load items on mount from the rendered find endpoint', async () => {
      mockHttpGet.mockResolvedValue(
        singlePageResponse([
          { id: 'item-1', order: 1, name: 'First' },
          { id: 'item-2', order: 2, name: 'Second' },
        ])
      );
      wrapper = mountComponent();

      await flushPromises();

      expect(mockHttpGet).toHaveBeenCalledWith(
        '/api/parents/parent-1/items',
        expect.objectContaining({ params: { page: 0, size: 50 } })
      );
      expect(wrapper.vm.items).toEqual([
        { id: 'item-1', order: 1, name: 'First' },
        { id: 'item-2', order: 2, name: 'Second' },
      ]);
      expect(wrapper.vm.isLoading).toBe(false);
    });

    it('should sort items by orderKey ascending', async () => {
      mockHttpGet.mockResolvedValue(
        singlePageResponse([
          { id: 'item-2', order: 2, name: 'Second' },
          { id: 'item-1', order: 1, name: 'First' },
        ])
      );
      wrapper = mountComponent();

      await flushPromises();

      expect(wrapper.vm.items[0].id).toBe('item-1');
      expect(wrapper.vm.items[1].id).toBe('item-2');
    });

    it('should apply itemMapperFn to each item before storing', async () => {
      mockHttpGet.mockResolvedValue(
        singlePageResponse([{ id: 'item-1', order: 1, raw: true }])
      );
      wrapper = mountComponent({
        itemMapperFn: (item) => ({ ...item, mapped: true }),
      });

      await flushPromises();

      expect(wrapper.vm.items[0].mapped).toBe(true);
    });

    it('should overwrite items with an empty array when the response is empty', async () => {
      wrapper.vm.items = [{ id: 'existing', order: 1 }];
      mockHttpGet.mockResolvedValue(singlePageResponse([]));

      await wrapper.vm.loadData();

      expect(wrapper.vm.items).toEqual([]);
    });

    it('should reload when the entity is resolved asynchronously by the hosting page', async () => {
      wrapper = mountComponent({ entity: {} });
      await flushPromises();
      mockHttpGet.mockClear();

      await wrapper.setProps({ entity: { id: 'parent-1' } });
      await flushPromises();

      expect(mockHttpGet).toHaveBeenCalledWith(
        '/api/parents/parent-1/items',
        expect.anything()
      );
    });

    it('should not reload when the resolved endpoint is unchanged', async () => {
      wrapper = mountComponent();
      await flushPromises();
      mockHttpGet.mockClear();

      await wrapper.setProps({ entity: { id: 'parent-1', extra: 'value' } });
      await flushPromises();

      expect(mockHttpGet).not.toHaveBeenCalled();
    });

    it('should clear items and notify on loading error', async () => {
      wrapper.vm.items = [{ id: 'item-1', order: 1 }];
      mockHttpGet.mockRejectedValue(new Error('load failed'));

      await wrapper.vm.loadData();

      expect(wrapper.vm.items).toEqual([]);
      expect(mockNotify).toHaveBeenCalledWith({
        type: 'negative',
        message: 'translated:loadError',
      });
      expect(wrapper.vm.isLoading).toBe(false);
    });
  });

  describe('Test function: openCreateDialog', () => {
    it('should open the form dialog with the correct data including a default order value', async () => {
      mockHttpGet.mockResolvedValue(
        singlePageResponse([{ id: 'item-1', order: 1 }])
      );
      wrapper = mountComponent();
      await flushPromises();

      wrapper.vm.openCreateDialog();

      expect(uiEventSubject.next).toHaveBeenCalledWith({
        key: 'form',
        data: {
          type: 'open',
          title: 'translated:CreateFormDialog.title',
          content: '',
          uiNamespace: 'test-namespace.generic-sortable-list-card',
          i18nScope: 'test-scope.GenericSortableListCard.CreateFormDialog',
          instanceId: 'test-instance',
          formFields: defaultProps.formFields,
          initialFormData: { order: 2 },
          onSubmit: wrapper.vm.createItem,
        },
      });
    });

    it('should set the initial order to 1 when the list is empty', () => {
      wrapper.vm.openCreateDialog();

      const event = uiEventSubject.next.mock.calls[0][0];
      expect(event.data.initialFormData).toEqual({ order: 1 });
    });

    it('should set the initial order after the last stored order when the stored orders have gaps', async () => {
      mockHttpGet.mockResolvedValue(
        singlePageResponse([
          { id: 'item-1', order: 5 },
          { id: 'item-2', order: 10 },
          { id: 'item-3', order: 15 },
        ])
      );
      wrapper = mountComponent();
      await flushPromises();

      wrapper.vm.openCreateDialog();

      const event = uiEventSubject.next.mock.calls[0][0];
      expect(event.data.initialFormData).toEqual({ order: 16 });
    });

    it('should set the initial order after the items pending deletion, which the creation reloads', async () => {
      mockHttpGet.mockResolvedValue(
        singlePageResponse([
          { id: 'item-1', order: 1 },
          { id: 'item-2', order: 2 },
        ])
      );
      wrapper = mountComponent();
      await flushPromises();
      wrapper.vm.deleteItemLocally({ id: 'item-2', order: 2 }, 1);

      wrapper.vm.openCreateDialog();

      const event = uiEventSubject.next.mock.calls[0][0];
      expect(event.data.initialFormData).toEqual({ order: 3 });
    });

    it('should ignore the stored items without numeric order', async () => {
      mockHttpGet.mockResolvedValue(
        singlePageResponse([{ id: 'item-1', order: 'none' }, { id: 'item-2' }])
      );
      wrapper = mountComponent();
      await flushPromises();

      wrapper.vm.openCreateDialog();

      const event = uiEventSubject.next.mock.calls[0][0];
      expect(event.data.initialFormData).toEqual({ order: 1 });
    });

    it('should prefill each field with the default value of its input settings', () => {
      wrapper = mountComponent({
        formFields: [
          {
            name: 'name',
            type: 'String',
            input: 'Text',
            required: true,
            inputSettings: { defaultValue: 'unnamed' },
          },
          ...defaultProps.formFields.slice(1),
        ],
      });

      wrapper.vm.openCreateDialog();

      const event = uiEventSubject.next.mock.calls[0][0];
      expect(event.data.initialFormData).toEqual({ name: 'unnamed', order: 1 });
    });

    it('should prefill a nested field default under its nested path', () => {
      wrapper = mountComponent({
        formFields: [
          {
            name: 'extraParameters.login',
            type: 'String',
            input: 'Text',
            required: false,
            inputSettings: { defaultValue: 'jdoe' },
          },
          ...defaultProps.formFields.slice(1),
        ],
      });

      wrapper.vm.openCreateDialog();

      const event = uiEventSubject.next.mock.calls[0][0];
      expect(event.data.initialFormData).toEqual({
        extraParameters: { login: 'jdoe' },
        order: 1,
      });
    });

    it('should prefill the order even when it is not declared in the form fields', () => {
      wrapper = mountComponent({ formFields: [defaultProps.formFields[0]] });

      wrapper.vm.openCreateDialog();

      const event = uiEventSubject.next.mock.calls[0][0];
      expect(event.data.initialFormData).toEqual({ order: 1 });
    });

    it('should keep the computed order over the default value of the order field', () => {
      wrapper = mountComponent({
        formFields: [
          defaultProps.formFields[0],
          {
            ...defaultProps.formFields[1],
            inputSettings: { defaultValue: 99 },
          },
        ],
      });

      wrapper.vm.openCreateDialog();

      const event = uiEventSubject.next.mock.calls[0][0];
      expect(event.data.initialFormData).toEqual({ order: 1 });
    });

    it('should omit a field declaring no default value', () => {
      wrapper = mountComponent({
        formFields: [{ name: 'name', type: 'String', input: 'Text' }],
      });

      wrapper.vm.openCreateDialog();

      const event = uiEventSubject.next.mock.calls[0][0];
      expect(event.data.initialFormData).toEqual({ order: 1 });
    });

    it.each([
      ['false', false],
      ['zero', 0],
      ['an empty string', ''],
    ])('should keep %s as a default value', (_label, defaultValue) => {
      wrapper = mountComponent({
        formFields: [
          {
            ...defaultProps.formFields[0],
            inputSettings: { defaultValue },
          },
        ],
      });

      wrapper.vm.openCreateDialog();

      const event = uiEventSubject.next.mock.calls[0][0];
      expect(event.data.initialFormData).toEqual({
        name: defaultValue,
        order: 1,
      });
    });

    it('should leave out the default value of a field hidden by its ACL rule', () => {
      wrapper = mountComponent({
        formFields: [
          {
            ...defaultProps.formFields[0],
            inputSettings: { defaultValue: 'unnamed' },
          },
          {
            name: 'login',
            type: 'String',
            input: 'Text',
            acl: ['refused'],
            inputSettings: { defaultValue: 'jdoe' },
          },
        ],
      });

      wrapper.vm.openCreateDialog();

      const event = uiEventSubject.next.mock.calls[0][0];
      expect(event.data.initialFormData).toEqual({ name: 'unnamed', order: 1 });
    });

    it('should evaluate the ACL rule of a field with the default values of the other fields', () => {
      wrapper = mountComponent({
        formFields: [
          {
            ...defaultProps.formFields[0],
            inputSettings: { defaultValue: 'unnamed' },
          },
          {
            name: 'login',
            type: 'String',
            input: 'Text',
            acl: ['needsName'],
            inputSettings: { defaultValue: 'jdoe' },
          },
        ],
      });

      wrapper.vm.openCreateDialog();

      const event = uiEventSubject.next.mock.calls[0][0];
      expect(event.data.initialFormData).toEqual({
        name: 'unnamed',
        login: 'jdoe',
        order: 1,
      });
    });

    it('should leave out a default value whose ACL rule reads the default value of a hidden field', () => {
      wrapper = mountComponent({
        formFields: [
          {
            ...defaultProps.formFields[0],
            acl: ['refused'],
            inputSettings: { defaultValue: 'unnamed' },
          },
          {
            name: 'login',
            type: 'String',
            input: 'Text',
            acl: ['needsName'],
            inputSettings: { defaultValue: 'jdoe' },
          },
        ],
      });

      wrapper.vm.openCreateDialog();

      const event = uiEventSubject.next.mock.calls[0][0];
      expect(event.data.initialFormData).toEqual({ order: 1 });
    });

    it('should keep the computed order when the order field is hidden by its ACL rule', () => {
      wrapper = mountComponent({
        formFields: [
          defaultProps.formFields[0],
          { ...defaultProps.formFields[1], acl: ['refused'] },
        ],
      });

      wrapper.vm.openCreateDialog();

      const event = uiEventSubject.next.mock.calls[0][0];
      expect(event.data.initialFormData).toEqual({ order: 1 });
    });
  });

  describe('Test function: createItem', () => {
    it('should post the form data, notify, emit created and reload items', async () => {
      mockHttpPost.mockResolvedValueOnce({
        data: { id: 'new-id', name: 'new item' },
      });
      mockHttpGet.mockClear();

      await wrapper.vm.createItem({ name: 'new item' });

      expect(mockHttpPost).toHaveBeenCalledWith('/api/parents/parent-1/items', {
        name: 'new item',
      });
      expect(mockNotify).toHaveBeenCalledWith({
        type: 'positive',
        message: 'translated:createSuccess',
      });
      expect(wrapper.emitted('created')).toEqual([
        [{ id: 'new-id', name: 'new item' }],
      ]);
      expect(mockHttpGet).toHaveBeenCalledOnce();
    });

    it('should notify and rethrow on creation error without reloading', async () => {
      const error = new Error('create failed');
      mockHttpPost.mockRejectedValueOnce(error);
      mockHttpGet.mockClear();

      await expect(wrapper.vm.createItem({ name: 'new item' })).rejects.toBe(
        error
      );

      expect(mockNotify).toHaveBeenCalledWith({
        type: 'negative',
        message: 'translated:createError',
      });
      expect(wrapper.emitted('created')).toBeUndefined();
      expect(mockHttpGet).not.toHaveBeenCalled();
    });

    it('should not emit any event on uiEventSubject when emitOnCreate is not configured', async () => {
      mockHttpPost.mockResolvedValueOnce({
        data: { id: 'new-id', name: 'new item' },
      });
      uiEventSubject.next.mockClear();

      await wrapper.vm.createItem({ name: 'new item' });

      expect(uiEventSubject.next).not.toHaveBeenCalled();
    });

    it('should emit the configured event on uiEventSubject with the created item after a successful creation', async () => {
      wrapper = mountComponent({
        emitOnCreate: 'rules:created',
        itemMapperFn: (item) => ({ ...item, mapped: true }),
      });
      await flushPromises();
      mockHttpPost.mockResolvedValueOnce({
        data: { id: 'new-id', name: 'new item' },
      });
      uiEventSubject.next.mockClear();

      await wrapper.vm.createItem({ name: 'new item' });

      expect(uiEventSubject.next).toHaveBeenCalledWith({
        key: 'rules:created',
        data: { id: 'new-id', name: 'new item', mapped: true },
      });
    });

    it('should run the success steps in the right order', async () => {
      const steps = [];
      wrapper = mountComponent({
        emitOnCreate: 'rules:created',
        onCreated: () => steps.push('created'),
      });
      await flushPromises();
      mockHttpPost.mockResolvedValueOnce({
        data: { id: 'new-id', name: 'new item' },
      });
      mockNotify.mockImplementationOnce(() => steps.push('notify'));
      mockHttpGet.mockImplementationOnce(() =>
        Promise.resolve().then(() => {
          steps.push('reload');
          return singlePageResponse([]);
        })
      );
      uiEventSubject.next.mockImplementationOnce(() =>
        steps.push('emitOnCreate')
      );

      await wrapper.vm
        .createItem({ name: 'new item' })
        .then(() => steps.push('dialog closes'));

      expect(steps).toEqual([
        'notify',
        'created',
        'reload',
        'emitOnCreate',
        'dialog closes',
      ]);
    });

    it('should not emit the configured event when the creation fails', async () => {
      wrapper = mountComponent({ emitOnCreate: 'rules:created' });
      await flushPromises();
      mockHttpPost.mockRejectedValueOnce(new Error('create failed'));
      uiEventSubject.next.mockClear();

      await expect(wrapper.vm.createItem({ name: 'new item' })).rejects.toThrow(
        'create failed'
      );

      expect(uiEventSubject.next).not.toHaveBeenCalled();
    });
  });

  describe('Test function: deleteItemLocally', () => {
    it('should remove the item from the local list without sending any request', () => {
      wrapper.vm.items = [
        { id: 'item-1', order: 1 },
        { id: 'item-2', order: 2 },
      ];

      wrapper.vm.deleteItemLocally({ id: 'item-1', order: 1 }, 0);

      expect(wrapper.vm.items).toEqual([{ id: 'item-2', order: 2 }]);
      expect(mockHttpDelete).not.toHaveBeenCalled();
      expect(mockHttpPut).not.toHaveBeenCalled();
      expect(mockNotify).not.toHaveBeenCalled();
      expect(wrapper.emitted('deleted')).toBeUndefined();
    });

    it('should add the item to pendingDeletions', () => {
      const item = { id: 'item-1', order: 1 };
      wrapper.vm.items = [item];

      wrapper.vm.deleteItemLocally(item, 0);

      expect(wrapper.vm.pendingDeletions).toEqual([item]);
    });

    it('should mark the changes as unsaved', () => {
      wrapper.vm.items = [{ id: 'item-1', order: 1 }];

      wrapper.vm.deleteItemLocally({ id: 'item-1', order: 1 }, 0);

      expect(wrapper.vm.hasUnsavedChanges).toBe(true);
    });

    it('should accumulate several pending deletions', () => {
      wrapper.vm.items = [
        { id: 'item-1', order: 1 },
        { id: 'item-2', order: 2 },
      ];

      wrapper.vm.deleteItemLocally({ id: 'item-1', order: 1 }, 0);
      wrapper.vm.deleteItemLocally({ id: 'item-2', order: 2 }, 0);

      expect(wrapper.vm.pendingDeletions).toEqual([
        { id: 'item-1', order: 1 },
        { id: 'item-2', order: 2 },
      ]);
      expect(wrapper.vm.items).toEqual([]);
    });
  });

  describe('Test function: openEditDialog', () => {
    it('should open the form dialog pre-filled with the item data', () => {
      const item = { id: 'item-1', order: 1, name: 'First' };

      wrapper.vm.openEditDialog(item);

      expect(uiEventSubject.next).toHaveBeenCalledWith({
        key: 'form',
        data: {
          type: 'open',
          title: 'translated:EditFormDialog.title',
          content: '',
          uiNamespace: 'test-namespace.generic-sortable-list-card',
          i18nScope: 'test-scope.GenericSortableListCard.EditFormDialog',
          instanceId: 'test-instance',
          formFields: defaultProps.formFields,
          initialFormData: item,
          onSubmit: expect.any(Function),
        },
      });
    });

    it('should bind the onSubmit callback to updateItemLocally for the given item', async () => {
      const item = { id: 'item-1', order: 1, name: 'First' };
      wrapper.vm.items = [item];
      wrapper.vm.openEditDialog(item);

      const { onSubmit } = uiEventSubject.next.mock.calls[0][0].data;
      await onSubmit({ name: 'Updated' });

      expect(mockHttpPut).not.toHaveBeenCalled();
      expect(wrapper.vm.items).toEqual([
        { id: 'item-1', order: 1, name: 'Updated' },
      ]);
    });
  });

  describe('Test function: updateItemLocally', () => {
    beforeEach(async () => {
      mockHttpGet.mockResolvedValue(
        singlePageResponse([
          { id: 'item-1', order: 1, name: 'First' },
          { id: 'item-2', order: 2, name: 'Second' },
        ])
      );
      wrapper = mountComponent();
      await flushPromises();
    });

    it('should replace the matching item in the local list without sending any request', () => {
      wrapper.vm.updateItemLocally({ id: 'item-2', order: 2, name: 'Renamed' });

      expect(wrapper.vm.items).toEqual([
        { id: 'item-1', order: 1, name: 'First' },
        { id: 'item-2', order: 2, name: 'Renamed' },
      ]);
      expect(mockHttpPut).not.toHaveBeenCalled();
      expect(mockNotify).not.toHaveBeenCalled();
      expect(wrapper.emitted('updated')).toBeUndefined();
    });

    it('should mark the changes as unsaved when the item diverges from the loaded one', () => {
      wrapper.vm.updateItemLocally({ id: 'item-2', order: 2, name: 'Renamed' });

      expect(wrapper.vm.hasUnsavedChanges).toBe(true);
    });

    it('should not flag anything when the item is updated back to its loaded values', () => {
      wrapper.vm.updateItemLocally({ id: 'item-2', order: 2, name: 'Renamed' });
      wrapper.vm.updateItemLocally({ id: 'item-2', order: 2, name: 'Second' });

      expect(wrapper.vm.hasUnsavedChanges).toBe(false);
    });

    it.each([
      ['refused for all the actions', ['refused']],
      ['refused while the deletion is allowed', { update: ['refused'] }],
    ])(
      'should leave the list untouched when the update ACL is %s',
      async (_, acl) => {
        wrapper = mountComponent({ acl });
        await flushPromises();

        wrapper.vm.updateItemLocally({
          id: 'item-2',
          order: 2,
          name: 'Renamed',
        });

        expect(wrapper.vm.items).toEqual([
          { id: 'item-1', order: 1, name: 'First' },
          { id: 'item-2', order: 2, name: 'Second' },
        ]);
        expect(wrapper.vm.hasUnsavedChanges).toBe(false);
      }
    );

    it('should leave the list untouched when no item matches the updated one', () => {
      wrapper.vm.updateItemLocally({ id: 'unknown', order: 9, name: 'Ghost' });

      expect(wrapper.vm.items).toEqual([
        { id: 'item-1', order: 1, name: 'First' },
        { id: 'item-2', order: 2, name: 'Second' },
      ]);
      expect(wrapper.vm.hasUnsavedChanges).toBe(false);
    });
  });

  describe('Test computed: pendingUpdates', () => {
    beforeEach(async () => {
      mockHttpGet.mockResolvedValue(
        singlePageResponse([
          { id: 'item-1', order: 1, name: 'First' },
          { id: 'item-2', order: 2, name: 'Second' },
        ])
      );
      wrapper = mountComponent();
      await flushPromises();
    });

    it('should be empty when nothing changed', () => {
      expect(wrapper.vm.pendingUpdates).toEqual([]);
    });

    it('should include an item whose value was edited locally', () => {
      wrapper.vm.items = [
        { id: 'item-1', order: 1, name: 'Renamed' },
        { id: 'item-2', order: 2, name: 'Second' },
      ];

      expect(wrapper.vm.pendingUpdates).toEqual([
        { item: { id: 'item-1', order: 1, name: 'Renamed' }, index: 0 },
      ]);
    });

    it('should include every item whose effective position changed, without any dedicated reorder tracking', () => {
      wrapper.vm.items = [
        { id: 'item-2', order: 2, name: 'Second' },
        { id: 'item-1', order: 1, name: 'First' },
      ];

      expect(wrapper.vm.pendingUpdates).toEqual([
        { item: { id: 'item-2', order: 2, name: 'Second' }, index: 0 },
        { item: { id: 'item-1', order: 1, name: 'First' }, index: 1 },
      ]);
    });

    it('should exclude an item that is unchanged and did not move', () => {
      wrapper.vm.items = [
        { id: 'item-1', order: 1, name: 'First' },
        { id: 'item-2', order: 2, name: 'Renamed' },
      ];

      expect(wrapper.vm.pendingUpdates).toEqual([
        { item: { id: 'item-2', order: 2, name: 'Renamed' }, index: 1 },
      ]);
    });

    it('should exclude an item that has no match in the loaded baseline', () => {
      wrapper.vm.items = [
        { id: 'item-1', order: 1, name: 'First' },
        { id: 'item-2', order: 2, name: 'Second' },
        { id: 'item-3', order: 3, name: 'Third' },
      ];

      expect(wrapper.vm.pendingUpdates).toEqual([]);
    });

    it('should be empty right after load even with non-contiguous stored orderKey values', async () => {
      mockHttpGet.mockResolvedValue(
        singlePageResponse([
          { id: 'item-1', order: 5, name: 'First' },
          { id: 'item-2', order: 10, name: 'Second' },
          { id: 'item-3', order: 15, name: 'Third' },
        ])
      );
      wrapper = mountComponent();
      await flushPromises();

      expect(wrapper.vm.pendingUpdates).toEqual([]);
    });

    it('should track a reorder correctly with non-contiguous stored orderKey values', async () => {
      mockHttpGet.mockResolvedValue(
        singlePageResponse([
          { id: 'item-1', order: 5, name: 'First' },
          { id: 'item-2', order: 10, name: 'Second' },
          { id: 'item-3', order: 15, name: 'Third' },
        ])
      );
      wrapper = mountComponent();
      await flushPromises();

      wrapper.vm.items = [
        { id: 'item-2', order: 10, name: 'Second' },
        { id: 'item-1', order: 5, name: 'First' },
        { id: 'item-3', order: 15, name: 'Third' },
      ];

      expect(wrapper.vm.pendingUpdates).toEqual([
        { item: { id: 'item-2', order: 10, name: 'Second' }, index: 0 },
        { item: { id: 'item-1', order: 5, name: 'First' }, index: 1 },
      ]);
    });

    it('should include a subsequent item once deleteItemLocally shifts its position, with no manual reassignment', async () => {
      mockHttpGet.mockResolvedValue(
        singlePageResponse([
          { id: 'item-1', order: 1, name: 'First' },
          { id: 'item-2', order: 2, name: 'Second' },
          { id: 'item-3', order: 3, name: 'Third' },
        ])
      );
      wrapper = mountComponent();
      await flushPromises();

      wrapper.vm.deleteItemLocally(
        { id: 'item-2', order: 2, name: 'Second' },
        1
      );

      expect(wrapper.vm.pendingUpdates).toEqual([
        { item: { id: 'item-3', order: 3, name: 'Third' }, index: 1 },
      ]);
    });
  });

  describe('Test function: submitPendingDeletions', () => {
    it('should send a DELETE for every pending deletion, in parallel', async () => {
      wrapper.vm.items = [{ id: 'item-1' }, { id: 'item-2' }];
      wrapper.vm.deleteItemLocally({ id: 'item-1' }, 0);
      wrapper.vm.deleteItemLocally({ id: 'item-2' }, 0);

      await wrapper.vm.submitPendingDeletions();

      expect(mockHttpDelete).toHaveBeenCalledWith(
        '/api/parents/parent-1/items/item-1'
      );
      expect(mockHttpDelete).toHaveBeenCalledWith(
        '/api/parents/parent-1/items/item-2'
      );
      expect(mockHttpDelete).toHaveBeenCalledTimes(2);
    });

    it('should send no request when nothing is pending deletion', async () => {
      await wrapper.vm.submitPendingDeletions();

      expect(mockHttpDelete).not.toHaveBeenCalled();
    });

    it('should return the settlement status of each request', async () => {
      wrapper.vm.items = [{ id: 'item-1' }];
      wrapper.vm.deleteItemLocally({ id: 'item-1' }, 0);
      mockHttpDelete.mockRejectedValueOnce(new Error('delete failed'));

      const results = await wrapper.vm.submitPendingDeletions();

      expect(results).toEqual(['rejected']);
    });
  });

  describe('Test function: submitPendingUpdates', () => {
    beforeEach(async () => {
      mockHttpGet.mockResolvedValue(
        singlePageResponse([
          { id: 'item-1', order: 1, name: 'First' },
          { id: 'item-2', order: 2, name: 'Second' },
        ])
      );
      wrapper = mountComponent();
      await flushPromises();
    });

    it('should send no request when no item changed', async () => {
      await wrapper.vm.submitPendingUpdates();

      expect(mockHttpPut).not.toHaveBeenCalled();
    });

    it('should send a PUT only for the item that actually changed', async () => {
      wrapper.vm.items = [
        { id: 'item-1', order: 1, name: 'Renamed' },
        { id: 'item-2', order: 2, name: 'Second' },
      ];

      await wrapper.vm.submitPendingUpdates();

      expect(mockHttpPut).toHaveBeenCalledWith(
        '/api/parents/parent-1/items/item-1',
        { id: 'item-1', order: 1, name: 'Renamed' }
      );
      expect(mockHttpPut).toHaveBeenCalledTimes(1);
    });

    it('should send a PUT for every item whose effective position changed, in parallel', async () => {
      wrapper.vm.items = [
        { id: 'item-2', order: 2, name: 'Second' },
        { id: 'item-1', order: 1, name: 'First' },
      ];

      await wrapper.vm.submitPendingUpdates();

      expect(mockHttpPut).toHaveBeenCalledWith(
        '/api/parents/parent-1/items/item-2',
        { id: 'item-2', order: 1, name: 'Second' }
      );
      expect(mockHttpPut).toHaveBeenCalledWith(
        '/api/parents/parent-1/items/item-1',
        { id: 'item-1', order: 2, name: 'First' }
      );
      expect(mockHttpPut).toHaveBeenCalledTimes(2);
    });

    it('should return the settlement status of each request', async () => {
      wrapper.vm.items = [
        { id: 'item-1', order: 1, name: 'Renamed' },
        { id: 'item-2', order: 2, name: 'Second' },
      ];
      mockHttpPut.mockRejectedValueOnce(new Error('update failed'));

      const results = await wrapper.vm.submitPendingUpdates();

      expect(results).toEqual(['rejected']);
    });
  });

  describe('Test function: saveChanges', () => {
    beforeEach(async () => {
      mockHttpGet.mockResolvedValue(
        singlePageResponse([
          { id: 'item-1', order: 1, name: 'First' },
          { id: 'item-2', order: 2, name: 'Second' },
        ])
      );
      wrapper = mountComponent();
      await flushPromises();
    });

    it('should send no request when nothing actually changed', async () => {
      mockHttpGet.mockClear();

      await wrapper.vm.saveChanges();

      expect(mockHttpPut).not.toHaveBeenCalled();
      expect(mockHttpDelete).not.toHaveBeenCalled();
      expect(mockHttpGet).not.toHaveBeenCalled();
      expect(mockNotify).not.toHaveBeenCalled();
    });

    it('should send a PUT only for the items that changed', async () => {
      wrapper.vm.items = [
        { id: 'item-1', order: 1, name: 'Renamed' },
        { id: 'item-2', order: 2, name: 'Second' },
      ];
      mockHttpGet.mockClear();

      await wrapper.vm.saveChanges();

      expect(mockHttpPut).toHaveBeenCalledWith(
        '/api/parents/parent-1/items/item-1',
        { id: 'item-1', order: 1, name: 'Renamed' }
      );
      expect(mockHttpPut).toHaveBeenCalledTimes(1);
    });

    it('should send a DELETE for every item pending deletion', async () => {
      // Deleting the last item leaves the remaining ones at their original position, so no PUT
      // is expected alongside the DELETE.
      wrapper.vm.deleteItemLocally(
        { id: 'item-2', order: 2, name: 'Second' },
        1
      );
      mockHttpGet.mockClear();

      await wrapper.vm.saveChanges();

      expect(mockHttpDelete).toHaveBeenCalledWith(
        '/api/parents/parent-1/items/item-2'
      );
      expect(mockHttpPut).not.toHaveBeenCalled();
    });

    it('should combine deletions and selective updates in a single save', async () => {
      wrapper.vm.deleteItemLocally(
        { id: 'item-1', order: 1, name: 'First' },
        0
      );
      wrapper.vm.items = [{ id: 'item-2', order: 1, name: 'Renamed' }];
      mockHttpGet.mockClear();

      await wrapper.vm.saveChanges();

      expect(mockHttpDelete).toHaveBeenCalledWith(
        '/api/parents/parent-1/items/item-1'
      );
      expect(mockHttpPut).toHaveBeenCalledWith(
        '/api/parents/parent-1/items/item-2',
        { id: 'item-2', order: 1, name: 'Renamed' }
      );
      expect(mockHttpDelete).toHaveBeenCalledTimes(1);
      expect(mockHttpPut).toHaveBeenCalledTimes(1);
    });

    it('should notify success, emit deleted with the removed items, emit updated and reload when all requests succeed', async () => {
      wrapper.vm.deleteItemLocally(
        { id: 'item-1', order: 1, name: 'First' },
        0
      );
      mockHttpGet.mockClear();
      mockHttpGet.mockResolvedValue(singlePageResponse([]));

      await wrapper.vm.saveChanges();

      expect(mockNotify).toHaveBeenCalledWith({
        type: 'positive',
        message: 'translated:saveChangesSuccess',
      });
      expect(wrapper.emitted('deleted')).toEqual([
        [[{ id: 'item-1', order: 1, name: 'First' }]],
      ]);
      expect(wrapper.emitted('updated')).toEqual([[[]]]);
      expect(wrapper.vm.hasUnsavedChanges).toBe(false);
      expect(mockHttpGet).toHaveBeenCalledOnce();
    });

    it('should not emit deleted when the save included no successful deletion', async () => {
      wrapper.vm.items = [
        { id: 'item-1', order: 1, name: 'Renamed' },
        { id: 'item-2', order: 2, name: 'Second' },
      ];

      await wrapper.vm.saveChanges();

      expect(wrapper.emitted('deleted')).toBeUndefined();
      expect(wrapper.emitted('updated')).toHaveLength(1);
    });

    it('should notify error and keep the pending changes when every request fails', async () => {
      // Deleting the last item leaves the remaining ones at their original position, so the
      // DELETE is the only request sent, and the only one that needs to fail here.
      wrapper.vm.deleteItemLocally(
        { id: 'item-2', order: 2, name: 'Second' },
        1
      );
      mockHttpDelete.mockRejectedValueOnce(new Error('delete failed'));
      mockHttpGet.mockClear();

      await wrapper.vm.saveChanges();

      expect(mockNotify).toHaveBeenCalledWith({
        type: 'negative',
        message: 'translated:saveChangesError',
      });
      expect(wrapper.emitted('deleted')).toBeUndefined();
      expect(wrapper.emitted('updated')).toBeUndefined();
      expect(wrapper.vm.pendingDeletions).toEqual([
        { id: 'item-2', order: 2, name: 'Second' },
      ]);
      expect(mockHttpGet).not.toHaveBeenCalled();
    });

    it('should notify partial error and still reload when some requests fail', async () => {
      wrapper.vm.deleteItemLocally(
        { id: 'item-1', order: 1, name: 'First' },
        0
      );
      wrapper.vm.items = [{ id: 'item-2', order: 1, name: 'Renamed' }];
      mockHttpPut.mockRejectedValueOnce(new Error('update failed'));
      mockHttpGet.mockClear();

      await wrapper.vm.saveChanges();

      expect(mockNotify).toHaveBeenCalledWith({
        type: 'negative',
        message: 'translated:saveChangesPartially',
      });
      expect(mockNotify).not.toHaveBeenCalledWith({
        type: 'positive',
        message: 'translated:saveChangesSuccess',
      });
      expect(wrapper.emitted('updated')).toHaveLength(1);
      expect(mockHttpGet).toHaveBeenCalledOnce();
    });

    it('should not emit any event on uiEventSubject when emitOnSave is not configured', async () => {
      uiEventSubject.next.mockClear();
      wrapper.vm.items = [
        { id: 'item-1', order: 1, name: 'Renamed' },
        { id: 'item-2', order: 2, name: 'Second' },
      ];

      await wrapper.vm.saveChanges();

      expect(uiEventSubject.next).not.toHaveBeenCalled();
    });

    it('should emit the configured event on uiEventSubject after a successful save', async () => {
      mockHttpGet.mockResolvedValue(
        singlePageResponse([
          { id: 'item-1', order: 1, name: 'First' },
          { id: 'item-2', order: 2, name: 'Second' },
        ])
      );
      wrapper = mountComponent({ emitOnSave: 'rules:saved' });
      await flushPromises();
      uiEventSubject.next.mockClear();
      wrapper.vm.items = [
        { id: 'item-1', order: 1, name: 'Renamed' },
        { id: 'item-2', order: 2, name: 'Second' },
      ];

      await wrapper.vm.saveChanges();

      expect(uiEventSubject.next).toHaveBeenCalledWith({
        key: 'rules:saved',
        data: wrapper.vm.items,
      });
    });

    it('should not emit the configured event when every request fails', async () => {
      mockHttpGet.mockResolvedValue(
        singlePageResponse([
          { id: 'item-1', order: 1, name: 'First' },
          { id: 'item-2', order: 2, name: 'Second' },
        ])
      );
      wrapper = mountComponent({ emitOnSave: 'rules:saved' });
      await flushPromises();
      uiEventSubject.next.mockClear();
      wrapper.vm.items = [
        { id: 'item-1', order: 1, name: 'Renamed' },
        { id: 'item-2', order: 2, name: 'Second' },
      ];
      mockHttpPut.mockRejectedValueOnce(new Error('update failed'));

      await wrapper.vm.saveChanges();

      expect(uiEventSubject.next).not.toHaveBeenCalled();
    });
  });

  describe('Test computed: hasUnsavedChanges', () => {
    beforeEach(async () => {
      mockHttpGet.mockResolvedValue(
        singlePageResponse([
          { id: 'item-1', order: 1, name: 'First' },
          { id: 'item-2', order: 2, name: 'Second' },
        ])
      );
      wrapper = mountComponent();
      await flushPromises();
    });

    it('should be false when nothing has changed locally', () => {
      expect(wrapper.vm.hasUnsavedChanges).toBe(false);
    });

    it('should be true when an item was reordered', () => {
      wrapper.vm.items = [
        { id: 'item-2', order: 2, name: 'Second' },
        { id: 'item-1', order: 1, name: 'First' },
      ];

      expect(wrapper.vm.hasUnsavedChanges).toBe(true);
    });

    it('should be true when an item was edited', () => {
      wrapper.vm.updateItemLocally({ id: 'item-1', order: 1, name: 'Updated' });

      expect(wrapper.vm.hasUnsavedChanges).toBe(true);
    });

    it('should be true when an item is pending deletion', () => {
      wrapper.vm.deleteItemLocally(
        { id: 'item-1', order: 1, name: 'First' },
        0
      );

      expect(wrapper.vm.hasUnsavedChanges).toBe(true);
    });
  });

  describe('Test: listenToItemUpdate subscription', () => {
    /**
     * Emits an update:entity event on the subject the component subscribed to on mount.
     * @param item - The updated item carried by the event.
     */
    function emitEntityUpdate(item) {
      mockUiEventCallback({ key: 'update:entity', data: item });
    }

    beforeEach(async () => {
      mockHttpGet.mockResolvedValue(
        singlePageResponse([
          { id: 'item-1', order: 1, name: 'First' },
          { id: 'item-2', order: 2, name: 'Second' },
        ])
      );
      wrapper = mountComponent({ listenToItemUpdate: 'update:entity' });
      await flushPromises();
    });

    it('should not subscribe when listenToItemUpdate is not set', async () => {
      mockHttpGet.mockResolvedValue(singlePageResponse([]));
      const localWrapper = mountComponent();
      await flushPromises();

      localWrapper.unmount();

      expect(mockUnsubscribe).not.toHaveBeenCalled();
    });

    it('should call updateItemLocally with the event data when the key matches', () => {
      emitEntityUpdate({ id: 'item-2', order: 2, name: 'Renamed' });

      expect(wrapper.vm.items).toEqual([
        { id: 'item-1', order: 1, name: 'First' },
        { id: 'item-2', order: 2, name: 'Renamed' },
      ]);
      expect(mockHttpPut).not.toHaveBeenCalled();
    });

    it('should ignore events emitted under another key', () => {
      mockUiEventCallback({
        key: 'other:event',
        data: { id: 'item-2', name: 'Renamed' },
      });

      expect(wrapper.vm.items).toEqual([
        { id: 'item-1', order: 1, name: 'First' },
        { id: 'item-2', order: 2, name: 'Second' },
      ]);
      expect(wrapper.vm.hasUnsavedChanges).toBe(false);
    });

    it('should ignore the events when the update ACL is refused', async () => {
      wrapper = mountComponent({
        listenToItemUpdate: 'update:entity',
        acl: ['refused'],
      });
      await flushPromises();

      emitEntityUpdate({ id: 'item-2', order: 2, name: 'Renamed' });

      expect(wrapper.vm.items).toEqual([
        { id: 'item-1', order: 1, name: 'First' },
        { id: 'item-2', order: 2, name: 'Second' },
      ]);
      expect(wrapper.vm.hasUnsavedChanges).toBe(false);
    });

    /**
     * Reads the revision of the zones of each loaded item.
     * @returns The revision of the zones of `item-1` and `item-2`.
     */
    function itemZonesRevisions() {
      return [
        wrapper.vm.itemZonesRevision({ id: 'item-1' }),
        wrapper.vm.itemZonesRevision({ id: 'item-2' }),
      ];
    }

    it('should render the zones of the updated item again at each event refused by the update ACL after a user input', async () => {
      wrapper = mountComponent({
        listenToItemUpdate: 'update:entity',
        acl: ['refused'],
      });
      await flushPromises();

      expect(itemZonesRevisions()).toEqual([0, 0]);
      emitEntityUpdate({ id: 'item-2', order: 2, disabled: true });
      expect(itemZonesRevisions()).toEqual([0, 1]);
      wrapper.vm.onUserInput();
      emitEntityUpdate({ id: 'item-2', order: 2, disabled: true });
      expect(itemZonesRevisions()).toEqual([0, 2]);
    });

    it('should not render the zones of an item again for the events refused before a user input, such as a field writing its default value on mount', async () => {
      wrapper = mountComponent({
        listenToItemUpdate: 'update:entity',
        acl: ['refused'],
      });
      await flushPromises();

      emitEntityUpdate({ id: 'item-2', order: 2, type: 'default' });
      emitEntityUpdate({ id: 'item-2', order: 2, type: 'default' });
      emitEntityUpdate({ id: 'item-2', order: 2, type: 'default' });

      expect(itemZonesRevisions()).toEqual([0, 1]);
    });

    it('should render the zones of another item again before a user input', async () => {
      wrapper = mountComponent({
        listenToItemUpdate: 'update:entity',
        acl: ['refused'],
      });
      await flushPromises();

      emitEntityUpdate({ id: 'item-2', order: 2, disabled: true });
      emitEntityUpdate({ id: 'item-1', order: 1, disabled: true });

      expect(itemZonesRevisions()).toEqual([1, 1]);
    });

    it('should render no zone again for a refused event about an item of another list', async () => {
      wrapper = mountComponent({
        listenToItemUpdate: 'update:entity',
        acl: ['refused'],
      });
      await flushPromises();

      emitEntityUpdate({ id: 'other-item', order: 1, disabled: true });

      expect(itemZonesRevisions()).toEqual([0, 0]);
      expect(wrapper.vm.itemZonesRevision({ id: 'other-item' })).toBe(0);
    });

    it('should not render the item zones again when the update ACL is allowed', () => {
      emitEntityUpdate({ id: 'item-2', order: 2, name: 'Renamed' });

      expect(itemZonesRevisions()).toEqual([0, 0]);
    });

    it('should ignore events with null data', () => {
      mockUiEventCallback({ key: 'update:entity', data: null });

      expect(wrapper.vm.items).toEqual([
        { id: 'item-1', order: 1, name: 'First' },
        { id: 'item-2', order: 2, name: 'Second' },
      ]);
      expect(wrapper.vm.hasUnsavedChanges).toBe(false);
    });

    it('should clear the unsaved item changes once the items are reloaded', async () => {
      emitEntityUpdate({ id: 'item-2', order: 2, name: 'Renamed' });

      await wrapper.vm.saveChanges();

      expect(wrapper.vm.hasUnsavedChanges).toBe(false);
    });

    it('should unsubscribe from the ui events on unmount', () => {
      wrapper.unmount();

      expect(mockUnsubscribe).toHaveBeenCalledOnce();
    });
  });

  describe('Test observer: item actions section width', () => {
    /**
     * Invokes the resize callback registered by the component, as the observer would.
     * @param entries - Resize observer entries reported to the callback.
     */
    function reportResize(entries) {
      mockResizeCallback(entries);
    }

    it('should default the item actions width to 100px', () => {
      expect(wrapper.vm.itemActionsWidth).toBe('100px');
    });

    it('should align the header width on the observed section width', () => {
      reportResize([{ target: { offsetWidth: 240 } }]);

      expect(wrapper.vm.itemActionsWidth).toBe('240px');
    });

    it('should update the width on every reported resize', () => {
      reportResize([{ target: { offsetWidth: 240 } }]);
      expect(wrapper.vm.itemActionsWidth).toBe('240px');

      reportResize([{ target: { offsetWidth: 320 } }]);

      expect(wrapper.vm.itemActionsWidth).toBe('320px');
    });

    it('should fall back to the default width when no entry is reported', () => {
      reportResize([{ target: { offsetWidth: 240 } }]);

      reportResize([]);

      expect(wrapper.vm.itemActionsWidth).toBe('100px');
    });

    it('should fall back to the default width when the entry has no target', () => {
      reportResize([{ target: { offsetWidth: 240 } }]);

      reportResize([{ target: null }]);

      expect(wrapper.vm.itemActionsWidth).toBe('100px');
    });

    it('should fall back to the default width when the target reports no width', () => {
      reportResize([{ target: { offsetWidth: 240 } }]);

      reportResize([{ target: {} }]);

      expect(wrapper.vm.itemActionsWidth).toBe('100px');
    });
  });
  describe('Test ACL', () => {
    /**
     * Reads the actions of the card allowed for the mounted wrapper.
     * @returns The allowed state of each action.
     */
    function allowedActions() {
      return {
        create: wrapper.vm.isCreateAllowed,
        update: wrapper.vm.isUpdateAllowed,
        delete: wrapper.vm.isDeleteAllowed,
        save: wrapper.vm.isSaveAllowed,
      };
    }

    it.each([
      [
        'no ACL',
        undefined,
        { create: true, update: true, delete: true, save: true },
      ],
      [
        'a rule applied to all the actions',
        ['refused'],
        { create: false, update: false, delete: false, save: false },
      ],
      [
        'a default rule with an overridden type',
        { default: ['refused'], delete: ['allowed'] },
        { create: false, update: false, delete: true, save: true },
      ],
      [
        'an empty rule lifting the default for a type',
        { default: ['refused'], update: [] },
        { create: false, update: true, delete: false, save: true },
      ],
      [
        'the creation allowed only',
        { default: ['refused'], create: ['allowed'] },
        { create: true, update: false, delete: false, save: false },
      ],
    ])('should allow the actions with %s', (_, acl, expected) => {
      wrapper = mountComponent({ acl });

      expect(allowedActions()).toEqual(expected);
    });

    it.each([
      ['allowed and the design enables the dragging', undefined, {}, true],
      ['refused', ['refused'], {}, false],
      [
        'allowed but the design disables the dragging',
        undefined,
        { disabled: true },
        false,
      ],
    ])(
      'should allow the reordering when the update ACL is %s',
      (_, acl, draggableUi, expected) => {
        mockDraggableUi = draggableUi;
        wrapper = mountComponent({ acl });

        expect(wrapper.vm.isReorderAllowed).toBe(expected);
      }
    );

    it('should hide the actions while the entity of the card is not loaded, then display them once it is', async () => {
      wrapper = mountComponent({ entity: {} });

      expect(allowedActions()).toEqual({
        create: false,
        update: false,
        delete: false,
        save: false,
      });
      expect(mockIsActionAllowed).not.toHaveBeenCalled();

      await wrapper.setProps({ entity: defaultProps.entity });

      expect(allowedActions()).toEqual({
        create: true,
        update: true,
        delete: true,
        save: true,
      });
    });

    it('should evaluate the ACL with the entity of the card', () => {
      wrapper = mountComponent({ acl: ['allowed'] });

      expect(wrapper.vm.isUpdateAllowed).toBe(true);
      expect(mockIsActionAllowed).toHaveBeenCalledWith(
        ['allowed'],
        'update',
        defaultProps.entity
      );
    });

    describe('with the update ACL refused and the delete ACL allowed', () => {
      beforeEach(async () => {
        mockHttpGet.mockResolvedValue(
          singlePageResponse([
            { id: 'item-1', order: 1, name: 'First' },
            { id: 'item-2', order: 2, name: 'Second' },
            { id: 'item-3', order: 3, name: 'Third' },
          ])
        );
        wrapper = mountComponent({
          acl: { update: ['refused'], delete: [] },
        });
        await flushPromises();
        wrapper.vm.deleteItemLocally(
          { id: 'item-1', order: 1, name: 'First' },
          0
        );
      });

      it('should track no update when a deletion shifts the following items', () => {
        expect(wrapper.vm.pendingUpdates).toEqual([]);
        expect(wrapper.vm.hasUnsavedChanges).toBe(true);
      });

      it('should save the deletion only, without any PUT', async () => {
        await wrapper.vm.saveChanges();

        expect(mockHttpDelete).toHaveBeenCalledExactlyOnceWith(
          '/api/parents/parent-1/items/item-1'
        );
        expect(mockHttpPut).not.toHaveBeenCalled();
        expect(mockNotify).toHaveBeenCalledWith({
          type: 'positive',
          message: 'translated:saveChangesSuccess',
        });
      });

      it('should create the next item after the stored orders kept by the deletion', async () => {
        mockHttpGet.mockResolvedValue(
          singlePageResponse([
            { id: 'item-2', order: 2, name: 'Second' },
            { id: 'item-3', order: 3, name: 'Third' },
          ])
        );
        await wrapper.vm.saveChanges();

        wrapper.vm.openCreateDialog();

        const event = uiEventSubject.next.mock.calls.at(-1)[0];
        expect(event.data.initialFormData).toEqual({ order: 4 });
      });
    });
  });
});
