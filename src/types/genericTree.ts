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

import type {
  LinPulsarQIconProps,
  TreeNode,
  TreeNodeType,
} from '@linagora/lin-pulsar-core';
import type { CommonComponentProps, DisplayAclProps } from './common';

/**
 * Props for the Tree component.
 */
export interface TreeProps<T> extends CommonComponentProps, DisplayAclProps {
  /**
   * Hierarchical node data to render in the tree.
   */
  nodes: TreeNode<T>[];
  /**
   * The types of nodes with their associated actions.
   */
  nodeTypes: TreeNodeType[];
  /**
   * The key of the selected node (v-model). Ignored in tickeable mode, where selecting a node ticks
   * or unticks it instead: the selection does not change.
   */
  selected?: string;
  /**
   * Whether the selected node displays a trailing check icon.
   */
  selectedIcon?: boolean;
  /**
   * The keys of the expanded nodes. When absent, the tree manages its expansion on its own and
   * design settings such as `defaultExpandAll` apply; when given, it controls the initial
   * expansion and the user folding and unfolding still applies on top of it.
   */
  expanded?: string[];
  /**
   * Indicates whether the search functionality is enabled.
   */
  searchEnabled?: boolean;
  /**
   * Defines how to filter tree nodes based on the provided filter string.
   */
  filterMethod?: (node: TreeNode<T>, filter: string) => boolean;
  /**
   * The keys of the nodes matching the filter, found by a server search. When given, the filter
   * shows these nodes and their ancestors instead of applying `filterMethod`.
   */
  filterKeys?: string[];
  /**
   * Enables checkbox selection mode for the tree.
   * When true, each node of a selectable type displays a checkbox, and clicking the node, or
   * pressing Enter on it, ticks or unticks it.
   */
  tickeable?: boolean;
  /**
   * Array of ticked node keys (v-model:ticked).
   * Only used when tickeable is true.
   * Controlled via v-model:ticked pattern: the keys missing from the tree are kept.
   */
  ticked?: string[];
  /**
   * Enables the lazy loading of the children: every node whose key is not in `loadedKeys` is
   * rendered expandable, and expanding it emits `lazy-load` instead of unfolding it.
   */
  lazy?: boolean;
  /**
   * The keys of the nodes whose children are loaded (only used when `lazy` is true). A loaded
   * node without children is rendered as a leaf.
   */
  loadedKeys?: string[];
}

/**
 * The children request emitted by a lazy tree when a node whose children are not loaded is
 * expanded.
 */
export interface TreeLazyLoadRequest<T> {
  /** The expanded node. */
  node: TreeNode<T>;
  /** Marks the node as loaded, once its children are added to the `nodes` prop, and unfolds it. */
  done: () => void;
  /** Marks the node as not loaded, so that its next expansion requests its children again. */
  fail: () => void;
}

/**
 * Defines the UI properties for different node types in the tree.
 */
export type UiPropsTypes = Record<
  string,
  {
    /**
     * The UI properties for the displayed icon.
     */
    icon: LinPulsarQIconProps;
    /**
     * The UI properties for the action icon.
     */
    actions: UiPropsAction;
  }
>;

/**
 * Defines the UI properties for different actions in node types.
 */
export type UiPropsAction = Record<
  string,
  {
    /**
     * The UI properties for the displayed icon.
     */
    icon: LinPulsarQIconProps;
  }
>;

/**
 * Defines the events emitted by the GenericTree component.
 */
export type TreeOutputs<T> = {
  (e: 'update:selected', key: string): void;
  (e: `click:${string}`, node: TreeNode<T>): void;
  (e: 'update:ticked', keys: string[]): void;
  (e: 'filter', filter: string): void;
  (e: 'lazy-load', request: TreeLazyLoadRequest<T>): void;
};
