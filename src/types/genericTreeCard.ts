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

import type { AclConfig, TreeNodeType } from '@linagora/lin-pulsar-core';
import type { CommonComponentProps } from './common';

/**
 * Props definition for the GenericTreeCard component.
 *
 * This interface describes the configuration used to display a tree inside a card: the paginated
 * endpoint returning the flat nodes, the mapping of the node properties, the node types, and the
 * optional navigation routes resolved when a node is selected. Per-node buttons, such as an
 * edition dialog, are hosted by the `node-actions` zones of the card.
 */
export interface GenericTreeCardProps extends CommonComponentProps {
  /**
   * Identifier of the instance used for contextual data (e.g. API validation rules)
   * by the edition form dialog fields.
   */
  instanceId?: string;

  /**
   * Entity owning the tree, provided to the Nunjucks context when rendering the endpoints.
   * Typically injected by the zone hosting the component.
   */
  entity?: Record<string, unknown>;

  /**
   * Endpoint used to fetch the flat tree nodes (GET), defined as a Nunjucks template rendered with
   * a context containing `entity`. The endpoint must return a paginated response: every page is
   * fetched until the last one, and the complete tree is built from the accumulated nodes. In lazy
   * mode, it returns the roots instead: every node it returns is rendered as a root, whatever its
   * parent.
   */
  url: string;

  /**
   * Loads the tree lazily: `url` returns the roots, and the children of a node are fetched
   * through `childrenUrl` when it is first expanded.
   * @default false
   */
  lazy?: boolean;

  /**
   * Endpoint used in lazy mode to fetch the children of an expanded node (GET), defined as a
   * Nunjucks template rendered with a context containing `entity` and `parentIds` (the identifiers
   * of the parents whose children are requested), for example
   * `/units?parentId={{ parentIds | join('|') | urlencode }}`. The endpoint must return a paginated
   * response: every page is fetched until the last one. Required when `lazy` is true.
   */
  childrenUrl?: string;

  /**
   * Endpoint used in lazy mode to search the nodes on the server (GET), defined as a Nunjucks
   * template rendered with a context containing `entity` and `search` (the typed text), for example
   * `/units?name=lk_*{{ search | urlencode }}*`. The endpoint must return a paginated response:
   * every page is fetched until the last one. The children of the missing ancestors of the results
   * are then loaded in a single `childrenUrl` request, and the tree displays only the results and
   * their ancestors. Without it, or outside lazy mode, the search filters the loaded nodes.
   */
  searchUrl?: string;

  /**
   * Name of the node property holding its hierarchy paths, used by the server search: a list of
   * paths, one per route to the top of the hierarchy, each listing the ancestor identifiers from
   * the top down to the parent, without the node itself.
   * @default 'hierarchyPaths'
   */
  hierarchyPathsKey?: string;

  /**
   * Number of characters from which the typed text is searched on the server.
   * @default 2
   */
  searchMinLength?: number;

  /**
   * Name of the node property holding its unique identifier.
   * @default 'id'
   */
  idKey?: string;

  /**
   * Name of the node property holding the identifier of its parent node. Nodes without a parent,
   * or whose parent is not part of the fetched nodes, are rendered as roots. In lazy mode, the
   * children are added under their parent, and a child whose parent is not in the tree is ignored.
   * @default 'parentId'
   */
  parentIdKey?: string;

  /**
   * Name of the node property holding its type, matched against the declared node types.
   * @default 'type'
   */
  typeKey?: string;

  /**
   * Number of nodes fetched per page when loading the tree, or in lazy mode its roots or the
   * children of a node.
   * @default 50
   */
  nodesQuerySize?: number;

  /**
   * The types of nodes, forwarded to the GenericTree component. The card handles no node action
   * itself: per-node buttons are configured through the `node-actions.[TYPE]` zones instead.
   */
  nodeTypes: TreeNodeType[];

  /**
   * Whether the tree search input is enabled, forwarded to the GenericTree component.
   * @default false
   */
  searchEnabled?: boolean;

  /**
   * Routes resolved when a node is selected, indexed by node type. Each route is a Nunjucks
   * template rendered with a context containing `entity` and `item` (the selected node), for
   * example `/organizations/{{ entity.id }}/units/{{ item.id }}`. Selecting a node whose type is
   * not declared here does not navigate.
   */
  navigationRoutes?: Record<string, string>;

  /**
   * Event keys reloading the tree when they are emitted through the UI event subject, typically
   * by components updating the displayed nodes from outside the card. In lazy mode, a reload
   * resets the tree to its roots.
   */
  reloadOn?: string[];

  /**
   * When false, hides the entire header actions section (slots and zone renderer).
   * @default true
   */
  enableActions?: boolean;

  /**
   * Optional ACL of the actions of the card, evaluated with `entity`: either a rule applied to all its actions, or a
   * rule per ACL type. ACL types: `actions` (header actions, displayed only when `enableActions` is enabled too). It
   * does not apply to the display of the card. No ACL allows every action.
   */
  acl?: AclConfig;
}
