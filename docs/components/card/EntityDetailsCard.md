# **EntityDetailsCard 🗂️**

The **EntityDetailsCard** component is a composable, read-only container designed to display
a collection of entity attributes using multiple `InformationCard` components within a
structured card layout.

It handles attribute ordering, optional inclusion of remaining fields, loading states,
and internationalization, making it well suited for entity detail and summary views.

---

## **🎯 Purpose**

- Displays multiple entity attributes in a structured card format
- Delegates attribute rendering to reusable `InformationCard` components
- Supports configurable field ordering and automatic field completion
- Integrates loading states across all displayed attributes
- Provides consistent styling and UI theming via a UI namespace

---

## **⚙️ Props**

| Prop name             | Type                      | Default | Required | Description                                                                                                                  |
| --------------------- | ------------------------- | ------- | -------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `entity`              | `Record<string, unknown>` | —       | Yes      | Entity object containing the attributes to display                                                                           |
| `instanceId`          | `String`                  | —       | No       | Identifier of the instance, given to the components of the [`header-actions` zone](#zones)                                   |
| `fieldOrder`          | `string[]`                | `[]`    | No       | Explicit order of fields to render                                                                                           |
| `showRemainingFields` | `Boolean`                 | `false` | No       | Whether to display entity fields not listed in `fieldOrder`                                                                  |
| `isLoading`           | `Boolean`                 | `false` | No       | Enables loading state for all child `InformationCard` components                                                             |
| `isEntityLoaded`      | `Boolean`                 | `true`  | No       | Whether the entity is loaded: the `header-actions` zone waits for it, and stays rendered while the entity is reloaded        |
| `uiNamespace`         | `String`                  | —       | Yes      | Base UI namespace used for design system customization                                                                       |
| `i18nScope`           | `String`                  | —       | Yes      | Identifier used to scope translations                                                                                        |
| `formatters`          | `FieldFormatter[]`        | —       | No       | Formatters applied to specific entity attributes before display                                                              |
| `acl`                 | `AclRule`                 | —       | No       | ACL rule deciding whether the component is displayed, evaluated with `entity` (see [ACL](../../acl.md)). No rule displays it |

---

## **🧩 Internal Behavior**

### Field resolution logic

The component determines which fields to display as follows:

1. Starts with the fields defined in `fieldOrder`
2. If `showRemainingFields` is `true`, appends all remaining keys from `entity`
   that are not already listed
3. The resulting list is used to render `InformationCard` components in order

---

### Value resolution

- Each field value is resolved from the `entity` object
- Field names support **dot notation** to target values located inside sub-objects of the entity (e.g. `extraParameters.login`, resolved with `getNestedValue` from lin-pulsar-core)
- Missing or `null` values, including unresolvable nested paths, are coerced to an empty string, except with `type: 'list'`
- Values are rendered as strings, except fields whose formatter has `type: 'json'`: their value is kept raw so that the `InformationCard` can pretty-print it
- With `type: 'list'`, a list value is kept as a list: its `null` and `undefined` items are left out, and each other item
  is translated with `EntityDetailsCard.options.{field}.{item}`, falling back to the item itself, so that the
  `InformationCard` renders the items as chips (see [InformationCard lists](./InformationCard.md#lists)); a single
  value is read as a list holding it, as the form reads it, and a missing or `null` one as an empty list, rendered as a
  dash. The card has no field definition: the `optionLabel` of a `CheckboxList` field
  is not read, so a label other than the item needs its `options.{field}.{item}` key
- Each `InformationCard` receives the `entity`, and the `type`, `to`, `routeDependencies` and `linkAcl` of its field
  formatter, so that a field with `type: 'link'` is rendered as a link (see [InformationCard links](./InformationCard.md#links))

> `showRemainingFields` only appends **top-level** keys of the entity; nested attributes must be listed explicitly in `fieldOrder`.

---

## **🧩 Rendered Structure**

- A `q-card` container styled via the design system
- A title section, rendered when the title is translated or when the `header-actions` zone is rendered: the localized
  title on the left, the components of the zone on the right
- A flexible container holding multiple `InformationCard` components
- Each attribute:
  - Uses a localized label
  - Receives its value from the entity
  - Shares a common loading state

---

## **🌍 Internationalization**

- The card title is resolved using:

```ts
t('EntityDetailsCard.title');
```

- Attribute labels are resolved dynamically per field:

```ts
t(`EntityDetailsCard.attributes.${field}`);
```

- The items of a field with `type: 'list'` are resolved per value, falling back to the value itself:

```ts
translateOrDefault(item, `EntityDetailsCard.options.${field}.${item}`);
```

This allows full localization of entity metadata without hardcoding labels.

---

## **🧩 Zones**

The title section renders a `LinPulsarZoneRenderer` on its right, for the zone
`{uiNamespace}.entity-details-card.header-actions`, once the entity is loaded (`isEntityLoaded` is `true`), so that its
actions never act on an empty entity, and when the zone holds a component allowed by its ACL rule for the entity. Its
components receive:

| Prop           | Value                               |
| -------------- | ----------------------------------- |
| `entity`       | The `entity` of the card            |
| `instance-id`  | The `instanceId` of the card        |
| `ui-namespace` | `{uiNamespace}.entity-details-card` |
| `i18n-scope`   | `{i18nScope}.EntityDetailsCard`     |

A typical use is a `FormDialogButton` editing the attributes of the card. In a
[GenericDetailsPage](../../pages/GenericDetailsPage.md), the zone of a section is
`{instanceId}.sections.{sectionKey}.entity-details-card.header-actions`.

---

## **🎨 Value Formatting**

Attribute values can be formatted before display using the optional `formatters` property.
For detailed information about available formatters and configuration options, see the
[**Value Formatting Guide**](../../value-formatting.md).

A formatter can also render the value as a link to another entity, the `to` template being rendered with the entity of
the card:

```json
{
  "formatters": [
    {
      "field": "manager",
      "type": "link",
      "to": "/accounts/{{ entity.managerId | urlencode }}",
      "routeDependencies": ["entity.managerId"]
    }
  ]
}
```

---

## **🧩 Usage Examples**

### Basic usage

Displays selected entity fields in a fixed order.

```vue
<EntityDetailsCard :entity="user" :field-order="['username', 'email']" ui-namespace="users" i18n-scope="users" />
```

---

### Including remaining entity fields

Displays ordered fields first, then automatically appends remaining attributes.

```vue
<EntityDetailsCard :entity="user" :field-order="['username', 'email']" :show-remaining-fields="true" ui-namespace="users" i18n-scope="users" />
```

---

### Loading state

Displays loading placeholders for all attributes.

```vue
<EntityDetailsCard :entity="{}" :field-order="['username', 'email']" :is-loading="true" ui-namespace="users" i18n-scope="users" />
```

---

## **📐 Layout & Styling**

- Uses a responsive flex container for attribute cards
- Each `InformationCard` is spaced using margin utilities
- The card appearance is customizable via the provided `uiNamespace`
- Compatible with grid layouts and detail panels

---

## **🎨 UI Customization**

The component uses the `lin-pulsar-core` design system through `useUiDesign()`. You can customize:

- **Card container**: `{uiNamespace}.entity-details-card` → applies to `q-card`
- **Title section**: `{uiNamespace}.entity-details-card.title-section` → applies to the title `q-card-section`
- **Content section**: `{uiNamespace}.entity-details-card.content-section` → applies to the `q-card-section` holding the attribute cards
- **Attribute cards**: `{uiNamespace}.entity-details-card.{fieldName}` → passed as `uiNamespace` to the `InformationCard` of each attribute, which appends `information-card` (see [InformationCard](./InformationCard.md))

Here is a sample JSON configuration for the design system:

```json
{
  "users": {
    "entity-details-card": {
      "q-card": { "flat": true, "bordered": true },
      "title-section": {
        "q-card-section": {}
      },
      "content-section": {
        "q-card-section": {}
      },
      "email": {
        "information-card": {
          "q-icon": { "name": "email", "color": "primary" }
        }
      }
    }
  }
}
```

---

## **✅ Advantages**

- **Composable:** Built on top of `InformationCard` for consistent attribute rendering
- **Configurable:** Supports explicit ordering and dynamic field inclusion
- **Localized:** Fully integrated with scoped internationalization
- **Scalable:** Works with entities of varying sizes and structures
- **Consistent:** Enforces uniform presentation across entity detail views

---

## **📌 Notes**

- This component is strictly read-only and intended for display purposes
- Attribute values are stringified before rendering, except JSON-typed fields and lists of list-typed fields
- All child cards share the same loading state
- Styling and behavior can be customized via the UI design system namespace
- Ideal for entity detail pages, summary panels, and administrative views
