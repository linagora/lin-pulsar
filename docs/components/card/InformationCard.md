# **InformationCard 🧾**

The **InformationCard** component is a lightweight, reusable UI element designed
to display a labeled piece of information in a structured card layout.
It supports optional icons, loading states, and custom content through slots.

---

## **🎯 Purpose**

- Displays a labeled value in a clear and consistent card format
- Supports loading states with a skeleton placeholder
- Allows visual context via optional icons
- Designed for entity details, metadata, and read-only information views

---

## **⚙️ Props**

| Prop name           | Type                                                      | Default     | Description                                                                                                                                                                      |
| ------------------- | --------------------------------------------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `label`             | `String`                                                  | `''`        | Text label describing the displayed value                                                                                                                                        |
| `value`             | `unknown`                                                 | `undefined` | Value to display when not in a loading state; a dash is displayed when empty                                                                                                     |
| `type`              | `'text'` \| `'json'` \| `'jinja'` \| `'link'` \| `'list'` | `'text'`    | Rendering type of the value (see [JSON values](#json-values), [Jinja templates](#jinja-templates), [Links](#links) and [Lists](#lists))                                          |
| `entity`            | `Record<string, unknown> \| null`                         | `undefined` | With `type="link"`, entity used as the `to` template context (`{ entity }`)                                                                                                      |
| `to`                | `String`                                                  | `undefined` | With `type="link"`, Nunjucks template of the link destination, rendered with `entity`                                                                                            |
| `routeDependencies` | `string[]`                                                | `undefined` | With `type="link"`, paths the `to` template needs (e.g. `["entity.managerId"]`); while any is empty the value is displayed as text                                               |
| `isLoading`         | `Boolean`                                                 | `false`     | Enables the loading state and displays a skeleton placeholder                                                                                                                    |
| `acl`               | `AclRule`                                                 | `undefined` | ACL rule deciding whether the component is displayed, evaluated with `entity` (see [ACL](../../acl.md)). No rule displays it                                                     |
| `linkAcl`           | `AclRule`                                                 | `undefined` | With `type: 'link'`, ACL rule of the link, evaluated with `entity` and forwarded to the EntityLink: when it is refused, the value is displayed as text (see [ACL](../../acl.md)) |

---

## **🧾 JSON values**

With `type="json"`, the value is rendered with [vue-json-pretty](https://github.com/leezng/vue-json-pretty):
syntax highlighting, collapsible nodes and item count of collapsed nodes.

- the value can be an object, an array or a JSON string (parsed before display);
- a string that is not valid JSON, or a value that cannot be serialized (circular reference, BigInt,
  function), is displayed as plain text;
- the viewer scrolls past `400px` of height.

```vue
<InformationCard label="Metadata" type="json" :value="{ version: 2, enabled: true }" />
```

---

## **🧾 Jinja templates**

With `type="jinja"`, the value is rendered as a Jinja template in a monospace block:

- a JSON-shaped template is indented, its `{{ ... }}` expressions being kept as is;
- a template that is not JSON-shaped (e.g. with `{% ... %}` blocks breaking the JSON structure) is displayed raw;
- the block scrolls past `400px` of height.

```vue
<InformationCard label="Claims" type="jinja" value='{ "email": {{ payload.email | tojson }} }' />
```

---

## **🔗 Links**

With `type="link"`, the value is rendered as the label of an [EntityLink](../link/EntityLink.md), which receives
`entity`, `to`, `routeDependencies` and `linkAcl` (as its `acl`): a click navigates in the single-page application, while `Ctrl`/`Cmd`/middle
click opens the route in a new tab.

- `to` is a Nunjucks template rendered with `{ entity }`, then trimmed;
- while a path of `routeDependencies` is empty (`null`, `undefined`, a blank string or an empty array), the value is
  displayed as plain text, preventing a navigation to a wrongly rendered destination;
- when the `linkAcl` rule is refused for `entity`, the value is displayed as plain text;
- an empty or blank value (`undefined`, `null`, `''` or only spaces) is displayed as a dash, without link;
- without `to`, or when `to` does not render a destination starting with a single slash (an empty, relative or other
  site destination, e.g. `accounts/42`, `\example.com` or `//example.com`), the value is displayed as plain text;
- rendered values are not URL-encoded: apply the `urlencode` filter to interpolated values, for example
  `/accounts/{{ entity.managerId | urlencode }}`.

```vue
<InformationCard label="Manager" type="link" :value="account.manager" :entity="account" to="/accounts/{{ entity.managerId | urlencode }}" :route-dependencies="['entity.managerId']" />
```

---

## **🏷️ Lists**

With `type="list"`, the items of a list value are rendered as chips (`q-chip`), in their order:

- items that are `null`, `undefined` or `''` are left out, the others are displayed as strings;
- a list without any item left is displayed as a dash;
- a value that is not a list is displayed as text.

The card displays the items as given: [EntityDetailsCard](./EntityDetailsCard.md) translates them before.

```vue
<InformationCard label="Scopes" type="list" :value="['openid', 'email']" />
```

---

## **🧩 Slots**

### Default slot

Replaces the displayed value when `isLoading` is `false`.

```vue
<InformationCard label="Email">
  <span>john.doe@example.com</span>
</InformationCard>
```

---

### `loading` slot

Overrides the default loading placeholder when `isLoading` is `true`.

```vue
<InformationCard label="Status" is-loading>
  <template #loading>
    <q-spinner size="sm" />
  </template>
</InformationCard>
```

If not provided, a `BlurLoader` is rendered by default.

---

## **🧩 Usage Examples**

### Basic usage

Displays a simple labeled value.

```vue
<InformationCard label="Username" value="johndoe" />
```

---

### Loading state

Displays a skeleton loader while data is being fetched.

```vue
<InformationCard label="Email" :is-loading="true" />
```

---

### Custom loading content

Replaces the default loader with a custom placeholder.

```vue
<InformationCard label="Last Login" :is-loading="true">
  <template #loading>
    <q-spinner color="primary" size="sm" />
  </template>
</InformationCard>
```

---

### Fully custom value content

Uses the default slot to render complex or formatted content.

```vue
<InformationCard label="Roles">
  <q-chip
    v-for="role in roles"
    :key="role"
    dense
  >
    {{ role }}
  </q-chip>
</InformationCard>
```

---

## **📐 Layout & Styling**

- Minimum width: **350px**
- Label section supports icons and text alignment
- Value section is emphasized using bold typography
- Compatible with responsive layouts and grid systems

---

## **🎨 UI Customization**

The component uses the `lin-pulsar-core` design system through `useUiDesign()`, under the `uiNamespace` inherited from
`CommonComponentProps`. You can customize:

- **Card container**: `{uiNamespace}.information-card` → applies to `q-card`
- **Icon**: `{uiNamespace}.information-card` → applies to `q-icon`, rendered only when its `name` is set
- **List chips**: `{uiNamespace}.information-card` → applies to each `q-chip` of a value with `type="list"`
- **Title section**: `{uiNamespace}.information-card.title-section` → applies to the `q-card-section` holding the icon and the label
- **Content section**: `{uiNamespace}.information-card.content-section` → applies to the `q-card-section` holding the value

Here is a sample JSON configuration for the design system:

```json
{
  "users": {
    "information-card": {
      "q-card": { "flat": true, "bordered": true },
      "q-icon": { "name": "info", "color": "primary" },
      "q-chip": { "dense": true, "color": "primary", "text-color": "white" },
      "title-section": {
        "q-card-section": {}
      },
      "content-section": {
        "q-card-section": {}
      }
    }
  }
}
```

---

## **✅ Advantages**

- **Reusable:** Suitable for any read-only information display
- **Flexible:** Supports icons, loading states, and custom slots
- **Consistent:** Enforces uniform layout across entity detail views
- **Composable:** Works well inside lists, grids, or cards

---

## **📌 Notes**

- The default loading indicator uses the `BlurLoader` component.
- When both `value` prop and default slot are provided, the slot content takes precedence.
- The component is intended for display purposes only (no editing capabilities).
- Ideal for use in detail views, summary panels, and metadata sections.
