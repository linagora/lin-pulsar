# **EntityAttributeTreeField 🌳**

The **EntityAttributeTreeField** component renders an entity attribute as a **tree node picker**: the user selects a
node in a tree fetched from a backend endpoint, and the key of the selected node is stored as the attribute value.
With the `multiple` setting, the user ticks several nodes and their keys are stored as an array.

It is rendered by `EntityAttributeField` for attribute definitions declaring `input: 'Tree'`, and therefore works in
every generic form page (`GenericCreationPage`, `GenericEditionPage`, `FormDialog`, ...). On an edition form, the node
matching the current attribute value is pre-selected.

---

## **🎯 Purpose**

- Select a tree node as the value of an entity attribute (e.g. a geographical scope), or several nodes with `multiple`
- Display the selected nodes as removable chips, visible even when their node is folded or filtered out
- Fetch the complete flat node list from a backend route and build the tree client-side
- Pre-select the node matching the entity value, so edition forms open on the current value
- Participate in form validation through a `q-field` wrapper carrying the attribute rules

---

## **⚙️ Props**

The component accepts all props defined by `AttributeFieldProps<FieldTreeSettings>` — see
[EntityAttributeField](EntityAttributeField.md) for the common props (`instanceId`, `i18nScope`, `uiNamespace`,
`definition`, `entity`, `ignoreRules`, `acl`). A field hidden by its `acl` or by the `acl` of `definition` loads no
node until it is allowed, but still drops its selection when its route changes.

### FieldTreeSettings

The `definition.inputSettings` object supports:

| Setting             | Type             | Required | Default    | Description                                                                                                                        |
| ------------------- | ---------------- | -------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `route`             | `string`         | Yes      | -          | Backend route returning the flat tree nodes, rendered as a Nunjucks template with the edited entity as `entity`                    |
| `routeDependencies` | `string[]`       | No       | `[]`       | Paths of the values the `route` needs (e.g. `["entity.orgId"]`): while any is empty the field is disabled and nothing is requested |
| `nodeTypes`         | `TreeNodeType[]` | No       | `[]`       | The node types rendered in the tree; a type declared with `selectable: false` renders expandable, not selectable                   |
| `idKey`             | `string`         | No       | `id`       | The flat node property holding the node identifier, stored as the field value                                                      |
| `parentIdKey`       | `string`         | No       | `parentId` | The flat node property holding the parent node identifier                                                                          |
| `typeKey`           | `string`         | No       | `type`     | The flat node property holding the node type                                                                                       |
| `searchEnabled`     | `boolean`        | No       | `false`    | Displays the tree's built-in text filter above the nodes                                                                           |
| `nodesQuerySize`    | `number`         | No       | `50`       | Number of nodes fetched per page while loading the complete tree                                                                   |
| `ignoreRules`       | `boolean`        | No       | `false`    | Bypasses the validation rules for this field                                                                                       |
| `disable`           | `boolean`        | No       | `false`    | Renders the field in a disabled state                                                                                              |
| `multiple`          | `boolean`        | No       | `false`    | Selects several nodes: the value is an array of node identifiers, `[]` when nothing is selected                                    |

### Node loading

The complete node list is fetched from `route` (every page, like `GenericTreeCard`), then built into a tree from the
`idKey` / `parentIdKey` / `typeKey` properties: nodes without a parent, or whose parent is not part of the fetched
nodes, become roots, and the nodes keep the order returned by the API. The route is re-fetched when its rendered
value changes; entity edits that leave the rendered route unchanged do not trigger a reload. When the route changes,
the current selection is cleared (`null`, or `[]` with `multiple`), since it belongs to a tree that no longer
applies; a value selecting no node, such as `''`, is left as it is. A templated route must declare its
`routeDependencies`: the field stays disabled and requests nothing while any of them is empty.

Declaring them is the integrator's responsibility, as for
[EntityAttributeDynamicListField](EntityAttributeDynamicListField.md): a field rendered before its entity is loaded
renders a route reading an undeclared value without it (`/api/organizations//tree`), and that route changes once the
entity is loaded. That change clears the stored value, whether the field is displayed or hidden by its `acl`.

---

## **📤 Events**

| Event           | Payload                   | Description                                       |
| --------------- | ------------------------- | ------------------------------------------------- |
| `update:entity` | `Record<string, unknown>` | Emitted when the user selects a node in the tree. |

The payload is the complete entity object with the selected node key written at the attribute path. Selecting the
already selected node, and the tree reporting an empty key, emit nothing.

With `multiple`, the payload holds the array of the selected node keys, and is emitted each time a node is ticked or
unticked. Removing a chip, clearing the field and changing the route emit it too.

---

## **🌍 Internationalization (i18n)**

### Translation Scope

All translations are resolved under the field scope:

```text
{i18nScope}.fields.{definition.name}
```

### Supported Translation Keys

| Key                            | Usage                                                   |
| ------------------------------ | ------------------------------------------------------- |
| `label`                        | The field label                                         |
| `hint`                         | The field hint                                          |
| `validation.required`          | Shown when a required field is submitted without a node |
| `validation.tree.missingRoute` | Shown when the configuration declares no `route`        |
| `validation.tree.fetchError`   | Shown when loading the nodes fails                      |
| `validation.tree.retry`        | Label of the retry button after a failed load           |

### Tree Translation Keys

The embedded tree resolves its own keys under the same field scope, as documented by
[GenericTree](../tree/GenericTree.md):

| Key                              | Usage                                                                             |
| -------------------------------- | --------------------------------------------------------------------------------- |
| `GenericTree.types.{TYPE}.label` | The node label template, interpolated with the node value, also used by the chips |
| `GenericTree.filterLabel`        | The label of the built-in filter input                                            |
| `GenericTree.filterHint`         | The hint of the built-in filter input                                             |
| `GenericTree.noNodesLabel`       | Shown when the tree holds no node                                                 |
| `GenericTree.noResultsLabel`     | Shown when the filter matches no node                                             |

---

## **🎨 UI Customization**

### Namespace Resolution

```text
{uiNamespace}.{definition.name}
```

### Applied Components

- The wrapping field reads `q-field` properties from the namespace above.
- The embedded tree reads its properties under `{uiNamespace}.{definition.name}.GenericTree` (`q-tree`, `q-input`
  for the filter, and `types.{TYPE}.q-icon` for the node icons).
- In single mode, the selected node is highlighted and carries a check icon next to its label (a positive `check` by
  default, customizable under `{uiNamespace}.{definition.name}.GenericTree.selected-icon.q-icon`). With `multiple`,
  each selectable node carries a checkbox instead (`{uiNamespace}.{definition.name}.GenericTree.q-checkbox`).
- The chips of the selected nodes read their `q-chip` properties under
  `{uiNamespace}.{definition.name}.selected-chip`; the field sets their `label` and `removable` itself.

### Selected Nodes Chips

Every selected node is displayed as a `q-chip` between the search input and the tree, in both modes, so the
selection stays visible when its node is folded or filtered out. The chip label is the node label, resolved as in the
tree (`GenericTree.types.{TYPE}.label` with the node value). An identifier that is not part of the loaded tree is
displayed as is, so it can still be removed. No chip is rendered when nothing is selected (an empty string value
included), nor while the nodes load or after a failed load, as the chips are rendered by the tree.

The remove button of a chip removes its node from the selection and emits `update:entity`; in single mode, it clears
the value. A disabled field renders its chips without remove button.

### Multiple Selection

With `multiple: true`, clicking a node, or its checkbox, ticks or unticks it, and the value is the array of the
selected node identifiers; Enter on a node, or Space on its checkbox, also toggles it. The value keeps its order: a
newly ticked node is appended. The nodes of a type declared with `selectable: false` have no checkbox and cannot be
ticked: clicking them expands or collapses them. A selected identifier the tree does not render (missing from the
loaded nodes, or under a cycle of parents) is kept when other nodes are ticked: only its chip removes it. A single
value stored before `multiple` was set is read as a one-item array, and a definition switching `multiple` on a
mounted field reads the entity value again in the new form. A value holding the same identifier several times (`1`
and `'1'` included) or empty items (`null`, `''`) is read with each identifier once, the first one kept, and without
the empty items: `[null]` and `['']` are empty, so `required` fails on them. The cleaned value is written on the next
change of the field, never on load. Ticking a node stores its key, a string, as in single mode. The reverse is not
handled: without `multiple`, an array value is read as a single identifier, and displayed as one chip of its items
joined by commas (`a,b`). An attribute holding an array requires `multiple: true`.

### Initial Expansion

The field controls the initial expansion of the tree:

- When it holds no value, as on a creation form, only the root nodes are expanded: the first level is visible.
- When it holds a value, as on an edition form, the path to every selected node is expanded and the rest stays
  collapsed.

The user can then fold and unfold nodes freely on top of this initial state. While a filter is typed in the search
input, the whole tree expands so every match is visible, and the previous expansion comes back once the filter is
cleared.

### Layout

The generic form pages render a `Tree` field on a full row (`col-12`), like a `TextArea`. To present the tree as a
card of its own — a title and the tree below the other inputs, as `GenericTreeCard` does — declare the field in a
dedicated form section: the section provides the card and its translated title, and `q-field.borderless` removes
the field frame around the tree.

---

## **✅ Validation**

The tree itself is not a Quasar form component, so the field wraps it in a **`q-field`** holding the attribute value
and the validation rules built by `useQuasarRules`. The surrounding `q-form` of the generic pages therefore validates
the field on submit like any other input: submitting a required field without a selected node, `[]` included with
`multiple`, blocks the submission and displays the `validation.required` message under the tree, before any request
is sent.

Validation is bypassed when `ignoreRules` is set on the component or in `inputSettings`.

The error message is displayed below the tree, without the q-field error icon. The embedded filter input is kept out
of the error state styling: it only filters the loaded tree and is never what the validation is about.

A failed load displays a retry button in place of the tree (`retry-button` design namespace, `validation.tree.retry`
label), since a static route has no other way to be requested again.

For an optional attribute, enabling `q-field.clearable` through the design gives the field a clear button: clearing
empties the value on the entity (`null`, or `[]` with `multiple`). In single mode, selecting a node never unselects it
from the tree itself: its chip or the clear button do.

A broken configuration (missing `route`) and a failed load are displayed as the field error, in place of the tree.

---

## **🧭 Nested Attributes**

Like every attribute field, the attribute `name` supports dot notation to read and write the value nested inside
sub-objects of the entity (e.g. `extraParameters.scopeId`).

---

## **🔁 Data Flow**

1. The route is rendered against the entity and the complete flat node list is fetched.
2. The tree is built from the flat nodes and rendered inside the `q-field`.
3. The node matching the entity value, when any, is pre-selected.
4. When the user selects a node, or ticks or unticks one with `multiple`, the node key, or the array of the selected
   keys, is written at the attribute path and `update:entity` is emitted. Removing a chip does the same.
5. When the entity value changes from the outside (e.g. the edition page finishes loading its entity), the
   selection follows it.

---

## **Example Configuration**

```json
{
  "name": "scopeId",
  "input": "Tree",
  "required": true,
  "inputSettings": {
    "route": "/api/geographies",
    "searchEnabled": true,
    "nodeTypes": [{ "type": "PAYS", "selectable": false }, { "type": "REGION" }, { "type": "EPCI" }, { "type": "DEPARTEMENT" }, { "type": "COMMUNE" }]
  }
}
```

With the matching translations:

```json
{
  "fields": {
    "scopeId": {
      "label": "Geographical scope *",
      "validation": {
        "required": "This field is required.",
        "tree": {
          "missingRoute": "The tree field is missing its route.",
          "fetchError": "Unable to load the tree. Please try again later.",
          "retry": "Retry"
        }
      },
      "GenericTree": {
        "filterLabel": "Search",
        "filterHint": "Type a node name",
        "noNodesLabel": "No node available",
        "noResultsLabel": "No node matches the filter",
        "types": {
          "PAYS": { "label": "{label}" },
          "REGION": { "label": "{label}" },
          "EPCI": { "label": "{label}" },
          "DEPARTEMENT": { "label": "{label}" },
          "COMMUNE": { "label": "{label}" }
        }
      }
    }
  }
}
```

A multiple selection of organizational units:

```json
{
  "name": "organizationalUnitIds",
  "input": "Tree",
  "inputSettings": {
    "route": "/organizational-units",
    "multiple": true,
    "searchEnabled": true,
    "nodeTypes": [{ "type": "UNIT" }]
  }
}
```
