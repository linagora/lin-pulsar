# **GenericTreeCard 🌳**

The **GenericTreeCard** component displays a tree inside a card layout. It fetches a paginated
endpoint returning flat nodes, builds the tree from their parent identifiers and delegates the
rendering to the `GenericTree` component. In lazy mode, it loads the roots first, and the children
of a node when it is first expanded, and can search the nodes on the server. Node selection can
navigate to configured routes, and per-node buttons, such as an edition dialog, are hosted by the
typed `node-actions` zones.

It standardizes endpoint-driven trees so features can display hierarchical collections purely
through configuration, without implementing their own fetching, tree building and action flows.

---

## **🎯 Purpose**

- Fetches every page of a paginated endpoint returning flat nodes
- Builds the tree from the node identifier, parent identifier and type properties
- Optionally loads the tree lazily: the roots first, then the children of every expanded node
- Delegates the rendering to `GenericTree` (search, per-node action menus, icons)
- Navigates to a route resolved from the selected node type
- Renders a `node-actions` zone on every node, scoped by node type
- Reloads the tree when configured UI events are emitted

---

## **⚙️ Props**

| Prop name           | Type                      | Default            | Description                                                                                                                                                                                                                                                                                  |
| ------------------- | ------------------------- | ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `url`               | `String`                  | —                  | Nunjucks template of the endpoint returning the flat nodes, rendered with `entity`. Every page is fetched until the last one. In lazy mode, it returns the roots: every node it returns is a root, whatever its parent                                                                       |
| `lazy`              | `Boolean`                 | `false`            | Loads the tree lazily: `url` returns the roots, and the children of a node are fetched through `childrenUrl` when it is first expanded (see [Lazy loading](#lazy-loading))                                                                                                                   |
| `childrenUrl`       | `String`                  | —                  | Lazy mode only, and required there: Nunjucks template of the endpoint returning the children of an expanded node, rendered with `entity` and `parentIds` (the identifiers of the parents whose children are requested). Every page is fetched until the last one                             |
| `searchUrl`         | `String`                  | —                  | Lazy mode only: Nunjucks template of the endpoint searching the nodes on the server, rendered with `entity` and `search` (the typed text). Every page is fetched until the last one. Without it, the search filters the loaded nodes (see [Server-side search](#server-side-search))         |
| `hierarchyPathsKey` | `String`                  | `'hierarchyPaths'` | Name of the node property holding its hierarchy paths, used by the server search: one path per route to the top of the hierarchy, each listing the ancestor identifiers from the top down to the parent                                                                                      |
| `searchMinLength`   | `Number`                  | `2`                | Number of characters from which the typed text is searched on the server                                                                                                                                                                                                                     |
| `idKey`             | `String`                  | `'id'`             | Name of the node property holding its unique identifier                                                                                                                                                                                                                                      |
| `parentIdKey`       | `String`                  | `'parentId'`       | Name of the node property holding the identifier of its parent. Nodes without a parent, or whose parent is not part of the fetched nodes, become roots. In lazy mode, a child whose parent is not in the tree is ignored                                                                     |
| `typeKey`           | `String`                  | `'type'`           | Name of the node property holding its type                                                                                                                                                                                                                                                   |
| `nodesQuerySize`    | `Number`                  | `50`               | Number of nodes fetched per page, by `url`, `childrenUrl` and `searchUrl`                                                                                                                                                                                                                    |
| `nodeTypes`         | `TreeNodeType[]`          | —                  | Node types forwarded to `GenericTree`. The card handles no node action itself: per-node buttons go through the `node-actions.[TYPE]` zones                                                                                                                                                   |
| `searchEnabled`     | `Boolean`                 | `false`            | Whether the tree search input is enabled, forwarded to `GenericTree`, which filters the nodes on their translated labels; in lazy mode with `searchUrl`, the text is searched on the server                                                                                                  |
| `navigationRoutes`  | `Record<string, string>`  | —                  | Routes resolved when a node is selected, indexed by node type. Each route is a Nunjucks template rendered with `entity` and `item` (the selected node)                                                                                                                                       |
| `reloadOn`          | `String[]`                | —                  | Event keys reloading the tree when they are emitted through the UI event subject. In lazy mode, a reload resets the tree to its roots                                                                                                                                                        |
| `entity`            | `Record<string, unknown>` | `undefined`        | Entity owning the tree, provided to the Nunjucks context. Injected by the hosting zone                                                                                                                                                                                                       |
| `enableActions`     | `Boolean`                 | `true`             | When `false`, hides the header actions section (slots and zone renderer)                                                                                                                                                                                                                     |
| `instanceId`        | `String`                  | —                  | Instance identifier passed to the form dialog fields (e.g. API validation rules)                                                                                                                                                                                                             |
| `uiNamespace`       | `String`                  | —                  | Base UI namespace used for design system customization                                                                                                                                                                                                                                       |
| `i18nScope`         | `String`                  | —                  | Identifier used to scope translations                                                                                                                                                                                                                                                        |
| `acl`               | `AclConfig`               | `undefined`        | ACL of the actions, evaluated with `entity`: a rule applied to all the actions, or a rule per ACL type: `actions` (header actions). The actions also need `enableActions`, and wait for a provided `entity` to be loaded (not empty). It never hides the component (see [ACL](../../acl.md)) |

### Endpoint response

The `url` endpoint must return a Spring `Page<T>` of flat nodes. Pages are requested with a plain
zero-based pagination (`page`, `size`) until the last one, and the complete tree is built from the
accumulated nodes:

```json
{
  "content": [
    { "id": "s1", "parentId": null, "type": "STRUCTURE", "label": "DDT44" },
    { "id": "h1", "parentId": "s1", "type": "HIERARCHY", "label": "Accounting" }
  ],
  "last": true
}
```

### Lazy loading

With `lazy: true`, only the nodes returned by `url` are fetched on first render, and every one of
them is rendered as a root, whatever its `parentIdKey` value: the tree can start anywhere in the
hierarchy, for instance at the unit displayed by the page. Every node has a load state: not loaded,
loading or loaded.

- A node that is not loaded is always rendered as expandable. Expanding it fetches its children
  once, through `childrenUrl` rendered with `entity` and `parentIds` (the identifier of the expanded
  node, as a one-item list), and unfolds it. Once loaded, a node without children is rendered as a
  leaf.
- The children are added under the node whose identifier matches their `parentIdKey` value. A
  returned node already in the tree is never added twice, and a node whose parent is not in the
  tree is ignored.
- When the children load fails, the node goes back to not loaded, the `loadError` notification
  is displayed and the cause is logged to the console: the next expansion requests its children
  again. A missing `childrenUrl` ends the same way.
- A change of the rendered `url` and the `reloadOn` events reset the tree to its roots: every load
  state is cleared, and the loading skeleton replaces the tree until the roots are loaded, which
  also clears the search input. A children load still in flight is aborted. A change of `childrenUrl` alone does not reset the
  tree: the children already loaded are kept.
- Without `searchUrl`, the search input only filters the loaded nodes: while a filter is typed, a
  node that is not loaded stays collapsed, and clicking its arrow loads its children.

```json
{
  "url": "/organizations/{{ entity.id }}/units?parentId=null",
  "lazy": true,
  "childrenUrl": "/organizations/{{ entity.id }}/units?parentId={{ parentIds | join('|') | urlencode }}"
}
```

A tree starting at the unit displayed by the page, through a list endpoint filtered on its
identifier (an endpoint returning a single entity instead of a page gives an empty tree):

```json
{
  "url": "/units?id={{ entity.id | urlencode }}",
  "lazy": true,
  "childrenUrl": "/units?parentId={{ parentIds | join('|') | urlencode }}"
}
```

### Server-side search

In lazy mode with a `searchUrl`, the typed text is searched on the server, without its surrounding
spaces, after a 300 ms debounce, from `searchMinLength` characters and once the roots are loaded.
Each node returned must carry its hierarchy paths in its `hierarchyPathsKey` property: one path per
route to the top of the hierarchy, each listing the ancestor identifiers from the top down to the
parent, without the node itself.

```json
{
  "id": "m",
  "parentId": "b",
  "hierarchyPaths": [
    ["top", "r1", "a", "b"],
    ["r2", "c"]
  ]
}
```

1. Every path of every result is cut at the first root it contains: the ancestors above the roots
   are never fetched, and a result with no path reaching a root, that is not a root itself, is not
   displayed.
2. The children of the remaining ancestors that are not loaded yet are fetched in a single
   `childrenUrl` request (`parentIds` holds all of them), then added to the tree in any order and
   marked as loaded.
3. The tree displays only the results and their ancestors, expanded.

A node is still displayed once, under its `parentIdKey` parent, whichever path leads to it: a result
whose `parentIdKey` parent is only on paths that reach no root is not displayed, even when another
path reaches one. While the search applies, the tree shows nothing but the results and their
ancestors: the children of a result are loaded when it is expanded, but only displayed once the
search is cleared. While the text changes, the current results stay displayed until the new ones
arrive; below `searchMinLength` characters, they are removed and the tree filters the loaded nodes
on their labels. A search still in flight is aborted by a new one, a reload and the unmount.
Clearing the search restores the previous expansion and keeps the loaded nodes. When the search
fails, the tree is left unchanged, the `searchError` notification is displayed and the cause is
logged to the console.

```json
{
  "url": "/organizational-units?parentId=null",
  "lazy": true,
  "childrenUrl": "/organizational-units?parentId={{ parentIds | join('|') | urlencode }}",
  "searchEnabled": true,
  "searchUrl": "/organizational-units?name=lk_*{{ search | urlencode }}*"
}
```

### Node labels

Node labels are translated by `GenericTree` through the `types.[TYPE].label` key, rendered with the
flat node properties as named parameters, for example `"label": "{label}"`.

---

## **🧩 Slots**

| Slot                     | Description                                      |
| ------------------------ | ------------------------------------------------ |
| `prepend-header-actions` | Rendered before the header actions zone renderer |
| `append-header-actions`  | Rendered after the header actions zone renderer  |

---

## **🧩 Zones**

| Zone                                                   | Entity            | Description                                              |
| ------------------------------------------------------ | ----------------- | -------------------------------------------------------- |
| `[UI_NAMESPACE].generic-tree-card.header-actions`      | The owning entity | Buttons rendered in the card header actions area         |
| `[UI_NAMESPACE].generic-tree-card.node-actions.[TYPE]` | The flat node     | Buttons rendered on every node of the `[TYPE]` node type |

---

## **🧩 Internal Behavior**

- The tree is loaded as soon as the rendered `url` is available, and reloaded whenever it changes.
  A load still in flight is aborted when a new one starts, and the loading skeleton only replaces
  the tree on the first load: on reloads the tree stays mounted, keeping its expanded nodes. In
  lazy mode, a reload resets the tree to its roots instead (see [Lazy loading](#lazy-loading)).
- A card hosted by a details page receives an empty entity until the page has loaded it: the
  endpoint is not fetched until the entity is resolved.
- Selecting a node resolves the route configured for its type in `navigationRoutes` and navigates
  to it. Types without a configured route do not navigate.
- The card handles no node action itself: per-node buttons are configured through the
  `node-actions.[TYPE]` zones, which receive the flat node as `entity`, the instance identifier,
  the `[UI_NAMESPACE].generic-tree-card.node-actions` UI namespace and the
  `[I18N_SCOPE].GenericTreeCard.NodeActions` i18n scope.
- Events listed in `reloadOn` reload the tree when they are emitted through the UI event subject,
  typically by a `FormDialogButton` hosted in a `node-actions` zone (through its `emitOnSubmit`
  prop) or in another zone of the page.

---

## **🌍 Internationalization**

All keys live under `[I18N_SCOPE].GenericTreeCard`:

| Key           | Description                                        |
| ------------- | -------------------------------------------------- |
| `title`       | Card title (hidden when the key does not exist)    |
| `loadError`   | Tree or children loading error notification        |
| `searchError` | Server search error notification                   |
| `NodeActions` | Scope passed to the `node-actions` zone components |
| `GenericTree` | Dedicated scope of the embedded tree               |

See [`GenericTree.md`](../tree/GenericTree.md) for the keys of the embedded tree (node type labels
and action labels) and [`FormDialog.md`](../dialog/FormDialog.md) for the dialog keys.

---

## **🎨 UI Design**

The namespace is `[UI_NAMESPACE].generic-tree-card`. See the [design documentation](../../design.md#generictreecard).

---

## **🧩 Usage Examples**

### Zone configuration

```json
{
  "zone": "moduleStructuresPage.content.after",
  "plugin": "LinPulsar/GenericTreeCard",
  "props": {
    "url": "/api/structure-tree",
    "nodeTypes": [{ "type": "STRUCTURE" }, { "type": "HIERARCHY" }],
    "navigationRoutes": {
      "STRUCTURE": "/structures/{{ item.id }}",
      "HIERARCHY": "/hierarchies/{{ item.id }}"
    },
    "reloadOn": ["structure-updated", "hierarchy-updated"]
  }
}
```

### Node actions zone

Per-node buttons are configured through the typed `node-actions` zones, which receive the flat node
as `entity`. For example, an edition dialog on the hierarchy nodes, with `emitOnSubmit` matching the
`reloadOn` of the card so the tree reloads after the update:

```json
{
  "zone": "moduleStructuresPage.generic-tree-card.node-actions.HIERARCHY",
  "plugin": "LinPulsar/FormDialogButton",
  "props": {
    "url": "/api/hierarchies/{{ entity.id }}",
    "method": "PUT",
    "fillFormWithEntity": true,
    "body": { "label": "{{ entity.label }}" },
    "formFields": [{ "name": "label", "type": "String", "input": "Text", "required": true }],
    "emitOnSubmit": "hierarchy-updated"
  }
}
```

### Header actions zone

Buttons are added to the card header through the `header-actions` zone. The zone passes the owning
entity, the instance identifier, the `[UI_NAMESPACE].generic-tree-card.buttons-card` UI namespace
and the `[I18N_SCOPE].GenericTreeCard.ButtonsCard` i18n scope to the hosted components:

```json
{
  "zone": "moduleStructuresPage.generic-tree-card.header-actions",
  "plugin": "LinPulsar/RedirectButton",
  "props": { "to": "/structures/hierarchies/new" }
}
```

### Direct usage

```vue
<GenericTreeCard url="/api/structure-tree" :node-types="[{ type: 'STRUCTURE' }, { type: 'HIERARCHY' }]" :navigation-routes="{ STRUCTURE: '/structures/{{ item.id }}' }" ui-namespace="myModule" i18n-scope="myModule" />
```

---

## **✅ Advantages**

- Endpoint-driven trees without feature-specific code
- Configuration-driven navigation and edition flows
- Consistent card layout, dialogs and notifications with the other generic cards
- Reuses the `GenericTree` rendering (search, action menus, icons, design namespaces)
