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
import { nextTick } from 'vue';
import GenericTree from '../../../../src/components/tree/GenericTree.vue';

const uiMock = vi.fn((namespace, component) => ({ namespace, component }));

const mockT = vi.fn(
  (key, params) => `${key} ${Object.values(params ?? {}).join(' ')}`
);

const toQTreeNodesMock = (nodes) =>
  nodes.map((node) => ({
    type: node.type,
    key: node.key,
    value: node.value,
    children: toQTreeNodesMock(node.nodes),
  }));

const mockIsAllowed = vi.fn((acl) => !acl?.includes('refused'));

vi.mock('@linagora/lin-pulsar-core', () => ({
  useLinPulsarAcl: () => ({ isAllowed: mockIsAllowed }),
  useUiDesign: () => ({ ui: uiMock }),
  useScopedI18n: () => ({ t: mockT }),
  useTree: () => ({ toQTreeNodes: toQTreeNodesMock }),
}));

const fileNode = (key = 'file-1', extraActions = []) => ({
  type: 'file',
  key,
  value: `File ${key}`,
  extraActions,
  nodes: [],
});

const folderNode = (key = 'folder-1', children = [], extraActions = []) => ({
  type: 'folder',
  key,
  value: `Folder ${key}`,
  extraActions,
  nodes: children,
});

const defaultProps = {
  uiNamespace: 'Homepage',
  i18nScope: 'myScope',
  nodes: [folderNode('folder-1', [fileNode('file-1')])],
  nodeTypes: [],
  selected: '',
  ticked: [],
  tickeable: false,
  searchEnabled: false,
  filterMethod: vi.fn(() => true),
};

function mountComponent(props = {}) {
  return shallowMount(GenericTree, { props: { ...defaultProps, ...props } });
}

describe('Test component: GenericTree', () => {
  let wrapper;

  beforeEach(() => {
    vi.clearAllMocks();
    wrapper = mountComponent();
  });

  describe('test function: buildIndexes (resolvedActionsByNode)', () => {
    it('should be empty when nodeTypes and extraActions are all empty', () => {
      expect(wrapper.vm.resolvedActionsByNode).toEqual({});
    });

    it('should not include a node that has no actions', async () => {
      await wrapper.setProps({
        nodeTypes: [{ type: 'folder', actions: ['delete'] }],
      });

      expect('file-1' in wrapper.vm.resolvedActionsByNode).toBe(false);
    });

    it('should include a node when it has actions from nodeTypes', async () => {
      await wrapper.setProps({
        nodeTypes: [{ type: 'folder', actions: ['rename', 'delete'] }],
      });

      expect(wrapper.vm.resolvedActionsByNode['folder-1']).toEqual([
        'rename',
        'delete',
      ]);
    });

    it('should include a node when it has extraActions', async () => {
      await wrapper.setProps({
        nodes: [folderNode('folder-1', [], ['share'])],
      });

      expect(wrapper.vm.resolvedActionsByNode['folder-1']).toEqual(['share']);
    });

    it('should merge and deduplicate actions from nodeTypes and extraActions', async () => {
      await wrapper.setProps({
        nodes: [folderNode('folder-1', [], ['rename', 'share'])],
        nodeTypes: [{ type: 'folder', actions: ['rename', 'delete'] }],
      });

      expect(wrapper.vm.resolvedActionsByNode['folder-1']).toEqual([
        'rename',
        'delete',
        'share',
      ]);
    });

    it('should recursively collect actions for nested nodes', async () => {
      await wrapper.setProps({
        nodeTypes: [
          { type: 'folder', actions: ['delete'] },
          { type: 'file', actions: ['download'] },
        ],
      });

      expect(wrapper.vm.resolvedActionsByNode['folder-1']).toEqual(['delete']);
      expect(wrapper.vm.resolvedActionsByNode['file-1']).toEqual(['download']);
    });
  });

  describe('Test function: buildIndexes (resolvedActionsByType)', () => {
    it('should be empty when nodeTypes and extraActions are all empty', () => {
      expect(wrapper.vm.resolvedActionsByType).toEqual({});
    });

    it('should contain an entry for each type that has at least one action', async () => {
      await wrapper.setProps({
        nodeTypes: [
          { type: 'folder', actions: ['delete'] },
          { type: 'file', actions: ['download'] },
        ],
      });

      expect(Object.keys(wrapper.vm.resolvedActionsByType)).toEqual(
        expect.arrayContaining(['folder', 'file'])
      );
    });

    it('should not create a type entry for a type with no actions', async () => {
      await wrapper.setProps({
        nodeTypes: [{ type: 'folder', actions: ['delete'] }],
      });

      expect('file' in wrapper.vm.resolvedActionsByType).toBe(false);
    });

    it('should not duplicate a type when the same type appears in multiple nodes', async () => {
      await wrapper.setProps({
        nodes: [
          folderNode('folder-1', [fileNode('file-1'), fileNode('file-2')]),
        ],
        nodeTypes: [{ type: 'file', actions: ['download'] }],
      });

      const keys = Object.keys(wrapper.vm.resolvedActionsByType).filter(
        (k) => k === 'file'
      );
      expect(keys).toHaveLength(1);
    });

    it('should accumulate all actions seen across nodes of the same type', async () => {
      await wrapper.setProps({
        nodes: [
          folderNode(
            'folder-1',
            [folderNode('folder-2', [], ['archive'])],
            ['share']
          ),
        ],
        nodeTypes: [{ type: 'folder', actions: ['delete'] }],
      });

      expect(wrapper.vm.resolvedActionsByType['folder']).toEqual(
        expect.arrayContaining(['delete', 'share', 'archive'])
      );
    });

    it('should deduplicate actions accumulated across nodes of the same type', async () => {
      await wrapper.setProps({
        nodes: [
          fileNode('file-1', ['download']),
          fileNode('file-2', ['download']),
        ],
        nodeTypes: [{ type: 'file', actions: [] }],
      });

      expect(wrapper.vm.resolvedActionsByType['file']).toEqual(['download']);
    });

    it('should correctly accumulate actions for deeply nested structures', async () => {
      await wrapper.setProps({
        nodes: [
          folderNode(
            'root',
            [
              fileNode('file-1', ['download']),
              folderNode(
                'folder-2',
                [fileNode('file-2', ['download', 'preview'])],
                ['delete']
              ),
            ],
            ['share']
          ),
        ],
        nodeTypes: [
          { type: 'file', actions: ['open'] },
          { type: 'folder', actions: ['rename'] },
        ],
      });

      // Check that all actions are properly indexed
      const fileActions = wrapper.vm.resolvedActionsByType['file'];
      const folderActions = wrapper.vm.resolvedActionsByType['folder'];

      expect(fileActions).toEqual(
        expect.arrayContaining(['open', 'download', 'preview'])
      );
      expect(folderActions).toEqual(
        expect.arrayContaining(['rename', 'delete', 'share'])
      );
    });

    it('should properly index node-specific actions', async () => {
      await wrapper.setProps({
        nodes: [
          folderNode('folder-1', [fileNode('file-1', ['archive', 'export'])]),
        ],
      });

      expect(wrapper.vm.resolvedActionsByNode['file-1']).toEqual(
        expect.arrayContaining(['archive', 'export'])
      );
    });
  });

  describe('Test function: buildIndexes (treeNodeRecord)', () => {
    it('should store the exact node object for each key', () => {
      const record = wrapper.vm.treeNodeRecord;

      expect(record['folder-1'].type).toBe('folder');
      expect(record['folder-1'].value).toBe('Folder folder-1');
      expect(record['file-1'].type).toBe('file');
      expect(record['file-1'].value).toBe('File file-1');
    });

    it('should index all nodes recursively including deeply nested ones', async () => {
      await wrapper.setProps({
        nodes: [
          folderNode('folder-1', [
            folderNode('folder-2', [fileNode('file-deep')]),
          ]),
        ],
      });

      const record = wrapper.vm.treeNodeRecord;

      expect(Object.keys(record)).toEqual(
        expect.arrayContaining(['folder-1', 'folder-2', 'file-deep'])
      );
    });

    it('should be empty when nodes is empty', async () => {
      await wrapper.setProps({ nodes: [] });

      expect(wrapper.vm.treeNodeRecord).toEqual({});
    });
  });

  describe('Test function: toggleNodeSelection', () => {
    let selectableWrapper;

    beforeEach(() => {
      selectableWrapper = mountComponent({ tickeable: true });
    });

    /**
     * Helper function to create a mock event object with spied stopPropagation.
     * @returns Mock event object.
     */
    function createMockEvent() {
      return {
        stopPropagation: vi.fn(),
      };
    }

    it('should call event.stopPropagation() to prevent event bubbling', () => {
      const event = createMockEvent();
      selectableWrapper.vm.toggleNodeSelection('folder-1', event);

      expect(event.stopPropagation).toHaveBeenCalledOnce();
    });

    it('should add a node to tickedNodes when not already selected', () => {
      const event = createMockEvent();
      selectableWrapper.vm.toggleNodeSelection('folder-1', event);

      expect(selectableWrapper.vm.tickedNodes).toContain('folder-1');
      expect(event.stopPropagation).toHaveBeenCalledOnce();
    });

    it('should remove a node from tickedNodes when already selected', () => {
      const event = createMockEvent();
      selectableWrapper.vm.toggleNodeSelection('folder-1', event);
      selectableWrapper.vm.toggleNodeSelection('folder-1', event);

      expect(selectableWrapper.vm.tickedNodes).not.toContain('folder-1');
      expect(event.stopPropagation).toHaveBeenCalledTimes(2);
    });

    it('should handle multiple node selections with different events', () => {
      const event1 = createMockEvent();
      const event2 = createMockEvent();
      selectableWrapper.vm.toggleNodeSelection('folder-1', event1);
      selectableWrapper.vm.toggleNodeSelection('file-1', event2);

      expect(selectableWrapper.vm.tickedNodes).toContain('folder-1');
      expect(selectableWrapper.vm.tickedNodes).toContain('file-1');
      expect(selectableWrapper.vm.tickedNodes).toHaveLength(2);
      expect(event1.stopPropagation).toHaveBeenCalledOnce();
      expect(event2.stopPropagation).toHaveBeenCalledOnce();
    });

    it('should maintain other selections when toggling a new node', () => {
      const event = createMockEvent();
      selectableWrapper.vm.toggleNodeSelection('folder-1', event);
      selectableWrapper.vm.toggleNodeSelection('file-1', event);
      selectableWrapper.vm.toggleNodeSelection('file-1', event);

      expect(selectableWrapper.vm.tickedNodes).toEqual(['folder-1']);
      expect(event.stopPropagation).toHaveBeenCalledTimes(3);
    });

    it('should not toggle and not call stopPropagation when tickeable is false', () => {
      const event = createMockEvent();
      const nonSelectableWrapper = mountComponent({ tickeable: false });
      nonSelectableWrapper.vm.toggleNodeSelection('folder-1', event);

      expect(nonSelectableWrapper.vm.tickedNodes).not.toContain('folder-1');
      expect(event.stopPropagation).not.toHaveBeenCalled();
    });

    it('should emit update:ticked with correct payload after adding a node', () => {
      const event = createMockEvent();
      selectableWrapper.vm.toggleNodeSelection('folder-1', event);

      const emitted = selectableWrapper.emitted('update:ticked');
      expect(emitted).toBeTruthy();
      expect(emitted[0][0]).toEqual(['folder-1']);
    });

    it('should emit update:ticked with empty array when toggling off the last node', () => {
      const event = createMockEvent();
      selectableWrapper.vm.toggleNodeSelection('folder-1', event);
      selectableWrapper.vm.toggleNodeSelection('folder-1', event);

      const emitted = selectableWrapper.emitted('update:ticked');
      expect(emitted[emitted.length - 1][0]).toEqual([]);
    });

    it('should correctly handle sequential toggles with event stopPropagation', () => {
      const event = createMockEvent();

      selectableWrapper.vm.toggleNodeSelection('folder-1', event);
      selectableWrapper.vm.toggleNodeSelection('file-1', event);
      selectableWrapper.vm.toggleNodeSelection('folder-1', event);

      expect(event.stopPropagation).toHaveBeenCalledTimes(3);
      expect(selectableWrapper.vm.tickedNodes).toEqual(['file-1']);
    });

    it('should not tick a node of a non-selectable type, and let its click reach the tree to expand it', () => {
      const event = createMockEvent();
      const tree = mountComponent({
        tickeable: true,
        nodeTypes: [{ type: 'folder', selectable: false }],
      });

      tree.vm.toggleNodeSelection('folder-1', event);
      tree.vm.toggleNodeSelection('file-1', event);

      expect(tree.vm.tickedNodes).toEqual(['file-1']);
      expect(tree.emitted('update:ticked')).toEqual([[['file-1']]]);
      expect(event.stopPropagation).toHaveBeenCalledOnce();
    });
  });

  describe('Test function: onSelectedUpdate', () => {
    it('should select the node reported by q-tree in a tree that is not tickeable', async () => {
      wrapper.vm.onSelectedUpdate('file-1');
      await nextTick();

      expect(wrapper.vm.selectedNode).toEqual('file-1');
      expect(wrapper.emitted('update:selected')).toEqual([['file-1']]);
    });

    it('should tick the node reported by q-tree in a tickeable tree, without selecting it', async () => {
      const tree = mountComponent({ tickeable: true });

      tree.vm.onSelectedUpdate('file-1');
      await nextTick();
      tree.vm.onSelectedUpdate('file-1');
      await nextTick();

      expect(tree.vm.selectedNode).toEqual('');
      expect(tree.emitted('update:selected')).toBeFalsy();
      expect(tree.emitted('update:ticked')).toEqual([[['file-1']], [[]]]);
    });
  });

  describe('Test function: isTickable', () => {
    it('should tick the nodes of a selectable type in a tickeable tree only', () => {
      const tree = mountComponent({
        tickeable: true,
        nodeTypes: [{ type: 'folder', selectable: false }],
      });

      expect(tree.vm.isTickable('file')).toBe(true);
      expect(tree.vm.isTickable('folder')).toBe(false);
      expect(wrapper.vm.isTickable('file')).toBe(false);
    });
  });

  describe('Test computed: treeSelected', () => {
    it('should hand the selected node to q-tree in a tree that is not tickeable', () => {
      const tree = mountComponent({ selected: 'file-1' });

      expect(tree.vm.treeSelected).toEqual('file-1');
    });

    it('should ignore the selected node in a tickeable tree, so q-tree reports it on Enter', () => {
      const tree = mountComponent({ tickeable: true, selected: 'file-1' });

      expect(tree.vm.treeSelected).toEqual('');
    });
  });

  describe('Test watch: props.ticked', () => {
    it('should update tickedNodes when props.ticked is provided', async () => {
      await wrapper.setProps({
        ticked: ['folder-1', 'file-1'],
      });

      expect(wrapper.vm.tickedNodes).toEqual(
        expect.arrayContaining(['folder-1', 'file-1'])
      );
    });

    it('should clear tickedNodes when props.ticked is empty', async () => {
      await wrapper.setProps({
        ticked: ['folder-1'],
      });
      expect(wrapper.vm.tickedNodes).toContain('folder-1');

      await wrapper.setProps({
        ticked: [],
      });
      expect(wrapper.vm.tickedNodes).toEqual([]);
    });

    it('should keep the keys missing from the tree, as the ticked keys belong to the parent', async () => {
      const tree = mountComponent({ tickeable: true });
      await tree.setProps({ ticked: ['folder-1', 'unknown-key'] });

      tree.vm.toggleNodeSelection('file-1');

      expect(tree.emitted('update:ticked')).toEqual([
        [['folder-1', 'unknown-key', 'file-1']],
      ]);
    });

    it('should keep the keys of the nodes not loaded yet in a lazy tree', async () => {
      await wrapper.setProps({
        tickeable: true,
        lazy: true,
        ticked: ['folder-1', 'unloaded-key'],
      });

      expect(wrapper.vm.tickedNodes).toEqual(['folder-1', 'unloaded-key']);

      wrapper.vm.toggleNodeSelection('file-1', { stopPropagation: vi.fn() });

      expect(wrapper.emitted('update:ticked').at(-1)[0]).toEqual([
        'folder-1',
        'unloaded-key',
        'file-1',
      ]);
    });

    it('should handle undefined props.ticked', async () => {
      await wrapper.setProps({
        ticked: undefined,
      });

      expect(wrapper.vm.tickedNodes).toEqual([]);
    });
  });

  describe('Test watch: props.selected', () => {
    it('should update the internal selected state when props.selected changes', async () => {
      await wrapper.setProps({
        selected: 'folder-1',
      });

      // The internal selected should be updated
      expect(wrapper.vm.selected).toBe('folder-1');
    });

    it('should emit update:selected when selected changes internally', async () => {
      const selectableWrapper = mountComponent({
        tickeable: true,
        selected: 'folder-1',
      });

      await selectableWrapper.vm.$nextTick();

      // Change the selected node to trigger the emit
      selectableWrapper.vm.selectedNode = 'file-1';
      await selectableWrapper.vm.$nextTick();

      const emitted = selectableWrapper.emitted('update:selected');
      expect(emitted).toBeTruthy();
      expect(emitted[0][0]).toBe('file-1');
    });

    it('should update to a different node', async () => {
      await wrapper.setProps({
        selected: 'folder-1',
      });
      expect(wrapper.vm.selected).toBe('folder-1');

      await wrapper.setProps({
        selected: 'file-1',
      });
      expect(wrapper.vm.selected).toBe('file-1');
    });
  });

  describe('Test integration: selected and ticked interaction', () => {
    it('should maintain independent state for selected and ticked', async () => {
      const selectableWrapper = mountComponent({
        tickeable: true,
        selected: 'folder-1',
        ticked: ['file-1'],
      });

      await selectableWrapper.vm.$nextTick();

      expect(selectableWrapper.vm.selected).toBe('folder-1');
      expect(selectableWrapper.vm.tickedNodes).toContain('file-1');
    });

    it('should handle changes to both selected and ticked simultaneously', async () => {
      await wrapper.setProps({
        selected: 'folder-1',
        ticked: ['folder-1', 'file-1'],
      });

      expect(wrapper.vm.selected).toBe('folder-1');
      expect(wrapper.vm.tickedNodes).toEqual(
        expect.arrayContaining(['folder-1', 'file-1'])
      );
    });
  });

  describe('Test computed: uiProps.types', () => {
    it('should build the icon lookup of a declared type without any action', () => {
      wrapper = mountComponent({ nodeTypes: [{ type: 'folder' }] });

      expect(wrapper.vm.uiProps.types.folder).toEqual({
        icon: {
          namespace: 'Homepage.GenericTree.types.folder',
          component: 'q-icon',
        },
        actions: {},
      });
    });

    it('should build the action icon lookups of a type with actions', () => {
      wrapper = mountComponent({
        nodeTypes: [{ type: 'folder', actions: ['rename'] }],
      });

      expect(
        wrapper.vm.uiProps.types.folder.actions.rename.icon.namespace
      ).toBe('Homepage.GenericTree.types.folder.actions.rename');
    });

    it('should build the icon lookup of a type only carried by rendered nodes', () => {
      expect(wrapper.vm.uiProps.types.file.icon.namespace).toBe(
        'Homepage.GenericTree.types.file'
      );
      expect(wrapper.vm.uiProps.types.folder.icon.namespace).toBe(
        'Homepage.GenericTree.types.folder'
      );
    });
  });

  describe('Test function: defaultFilterMethod', () => {
    const node = { type: 'folder', key: 'folder-1', value: { name: 'Hello' } };

    it('should match a node whose translated label contains the filter, ignoring case', () => {
      expect(wrapper.vm.defaultFilterMethod(node, 'HELLO')).toBe(true);
    });

    it('should not match a node whose translated label does not contain the filter', () => {
      expect(wrapper.vm.defaultFilterMethod(node, 'nothing')).toBe(false);
    });
  });

  describe('Test prop: expanded', () => {
    it('should initialize the expanded nodes from the prop', () => {
      wrapper = mountComponent({ expanded: ['folder-1'] });

      expect(wrapper.vm.expandedNodes).toEqual(['folder-1']);
    });

    it('should follow the prop when it changes', async () => {
      wrapper = mountComponent({ expanded: ['folder-1'] });

      await wrapper.setProps({ expanded: ['folder-1', 'file-1'] });

      expect(wrapper.vm.expandedNodes).toEqual(['folder-1', 'file-1']);
    });

    it('should keep the user folding and unfolding on top of the controlled expansion', () => {
      wrapper = mountComponent({ expanded: ['folder-1'] });

      wrapper.vm.onExpandedUpdate(['folder-1', 'file-1']);

      expect(wrapper.vm.expandedNodes).toEqual(['folder-1', 'file-1']);
    });

    it('should force defaultExpandAll off when the expansion is controlled', () => {
      wrapper = mountComponent({ expanded: [] });

      expect(wrapper.vm.uiProps.tree.defaultExpandAll).toBe(false);
    });

    it('should leave the design expansion settings untouched when uncontrolled', () => {
      expect(wrapper.vm.uiProps.tree).not.toHaveProperty('defaultExpandAll');
    });

    it('should expand every node while a filter is typed, so the matches are visible', async () => {
      wrapper = mountComponent({ expanded: ['folder-1'] });

      wrapper.vm.filter = 'file';
      await nextTick();

      expect([...wrapper.vm.expandedNodes].sort()).toEqual([
        'file-1',
        'folder-1',
      ]);
    });

    it('should restore the previous expansion when the filter is cleared', async () => {
      wrapper = mountComponent({ expanded: ['folder-1'] });

      wrapper.vm.filter = 'file';
      await nextTick();
      wrapper.vm.filter = '';
      await nextTick();

      expect(wrapper.vm.expandedNodes).toEqual(['folder-1']);
    });

    it('should expand an uncontrolled tree while filtering and restore it on clear', async () => {
      wrapper.vm.filter = 'file';
      await nextTick();

      expect([...wrapper.vm.expandedNodes].sort()).toEqual([
        'file-1',
        'folder-1',
      ]);

      wrapper.vm.filter = '';
      await nextTick();

      expect(wrapper.vm.expandedNodes).toEqual([]);
    });

    it('should hold a prop change arriving during a filter until the filter is cleared', async () => {
      wrapper = mountComponent({ expanded: ['folder-1'] });

      wrapper.vm.filter = 'file';
      await nextTick();
      await wrapper.setProps({ expanded: ['file-1'] });

      expect([...wrapper.vm.expandedNodes].sort()).toEqual([
        'file-1',
        'folder-1',
      ]);

      wrapper.vm.filter = '';
      await nextTick();

      expect(wrapper.vm.expandedNodes).toEqual(['file-1']);
    });
  });

  describe('Test server-side filter', () => {
    it('should emit the typed filter', async () => {
      wrapper.vm.filter = 'file';
      await nextTick();

      expect(wrapper.emitted('filter')).toEqual([['file']]);
    });

    it('should emit an empty filter when the clearable input is cleared', async () => {
      wrapper.vm.filter = 'file';
      await nextTick();
      wrapper.vm.filter = null;
      await nextTick();

      expect(wrapper.emitted('filter')).toEqual([['file'], ['']]);
    });

    it('should use the filter method while no filter keys are given', () => {
      const node = fileNode('file-1');

      wrapper.vm.activeFilterMethod(node, 'file');

      expect(defaultProps.filterMethod).toHaveBeenCalledWith(node, 'file');
    });

    it('should match the nodes by key, whatever their label, once filter keys are given', () => {
      wrapper = mountComponent({ filterKeys: ['file-1'] });

      expect(wrapper.vm.activeFilterMethod(fileNode('file-1'), 'x')).toBe(true);
      expect(
        wrapper.vm.activeFilterMethod(folderNode('folder-1'), 'Folder')
      ).toBe(false);
      expect(defaultProps.filterMethod).not.toHaveBeenCalled();
    });

    it('should expand the nodes added while a filter is active', async () => {
      wrapper.vm.filter = 'file';
      await nextTick();

      await wrapper.setProps({
        nodes: [
          folderNode('folder-1', [
            fileNode('file-1'),
            folderNode('folder-2', [fileNode('file-2')]),
          ]),
        ],
      });

      expect([...wrapper.vm.expandedNodes].sort()).toEqual([
        'file-1',
        'file-2',
        'folder-1',
        'folder-2',
      ]);
    });

    it('should keep the nodes folded during a filter folded when nodes are added', async () => {
      wrapper.vm.filter = 'file';
      await nextTick();
      wrapper.vm.onExpandedUpdate(['file-1']);

      await wrapper.setProps({
        nodes: [
          folderNode('folder-1', [fileNode('file-1'), fileNode('file-2')]),
        ],
      });

      expect([...wrapper.vm.expandedNodes].sort()).toEqual([
        'file-1',
        'file-2',
      ]);
    });

    it('should not expand the nodes added while no filter is active', async () => {
      await wrapper.setProps({
        nodes: [folderNode('folder-1', [folderNode('folder-2')])],
      });

      expect(wrapper.vm.expandedNodes).toEqual([]);
    });
  });

  describe('Test computed: containerClass', () => {
    it('should mark the container as selectable when the icon is enabled', () => {
      wrapper = mountComponent({ selectedIcon: true });

      expect(wrapper.vm.containerClass).toEqual({
        'generic-tree-container--selectable': true,
      });
    });

    it('should leave the container unmarked by default', () => {
      expect(wrapper.vm.containerClass).toEqual({
        'generic-tree-container--selectable': false,
      });
    });
  });

  describe('Test computed: uiProps (selectedIcon)', () => {
    it('should default the selected icon to a positive check', () => {
      expect(wrapper.vm.uiProps.selectedIcon.name).toBe('check');
      expect(wrapper.vm.uiProps.selectedIcon.color).toBe('positive');
    });

    it('should resolve the selected icon from the GenericTree namespace', () => {
      expect(wrapper.vm.uiProps.selectedIcon.namespace).toBe(
        'Homepage.GenericTree.selected-icon'
      );
    });
  });

  describe('Test computed: quasarNodes (selectable node types)', () => {
    it('should leave the nodes untouched when no type is declared non-selectable', () => {
      wrapper = mountComponent({ nodeTypes: [{ type: 'folder' }] });

      expect(wrapper.vm.quasarNodes[0]).not.toHaveProperty('selectable');
      expect(wrapper.vm.quasarNodes[0].children[0]).not.toHaveProperty(
        'selectable'
      );
    });

    it('should mark the nodes of a non-selectable type at every depth', () => {
      wrapper = mountComponent({
        nodes: [
          folderNode('folder-1', [fileNode('file-1'), folderNode('folder-2')]),
        ],
        nodeTypes: [{ type: 'folder', selectable: false }, { type: 'file' }],
      });

      expect(wrapper.vm.quasarNodes[0].selectable).toBe(false);
      expect(wrapper.vm.quasarNodes[0].children[0].selectable).toBe(true);
      expect(wrapper.vm.quasarNodes[0].children[1].selectable).toBe(false);
    });

    it('should treat a type declared with selectable true as selectable', () => {
      wrapper = mountComponent({
        nodeTypes: [
          { type: 'folder', selectable: true },
          { type: 'file', selectable: false },
        ],
      });

      expect(wrapper.vm.quasarNodes[0].selectable).toBe(true);
      expect(wrapper.vm.quasarNodes[0].children[0].selectable).toBe(false);
    });
  });

  describe('Test computed: quasarNodes (lazy)', () => {
    it('should not mark the nodes as lazy when the tree is not lazy', () => {
      expect(wrapper.vm.quasarNodes[0]).not.toHaveProperty('lazy');
      expect(wrapper.vm.quasarNodes[0].children[0]).not.toHaveProperty('lazy');
    });

    it('should mark every node whose children are not loaded as lazy, at every depth', () => {
      wrapper = mountComponent({
        lazy: true,
        loadedKeys: ['folder-1'],
        nodes: [
          folderNode('folder-1', [fileNode('file-1'), folderNode('folder-2')]),
        ],
      });

      expect(wrapper.vm.quasarNodes[0].lazy).toBe(false);
      expect(wrapper.vm.quasarNodes[0].children[0].lazy).toBe(true);
      expect(wrapper.vm.quasarNodes[0].children[1].lazy).toBe(true);
    });

    it('should keep the selectable flag of the lazy nodes', () => {
      wrapper = mountComponent({
        lazy: true,
        nodeTypes: [{ type: 'folder', selectable: false }],
      });

      expect(wrapper.vm.quasarNodes[0]).toMatchObject({
        lazy: true,
        selectable: false,
      });
    });
  });

  describe('Test function: onLazyLoad', () => {
    it('should emit the lazy-load request with the tree node and the callbacks of q-tree', () => {
      const done = vi.fn();
      const fail = vi.fn();

      wrapper.vm.onLazyLoad({ key: 'file-1', done, fail });
      const [[request]] = wrapper.emitted('lazy-load');
      request.done();
      request.fail();

      expect(request.node).toEqual(fileNode('file-1'));
      expect(done).toHaveBeenCalledWith([]);
      expect(fail).toHaveBeenCalled();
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
  });
});
