# **EntityChip 🔖**

The **EntityChip** component renders an item as a Quasar `QChip`. It is designed for the multi-item columns of
[GenericEntityTable](../table/GenericEntityTable.md), to show each value of a list as a chip.

Like [EntityLink](../link/EntityLink.md), its label is resolved through i18n with the item as interpolation context.
Its design and its label depend on its type, rendered from a Nunjucks template: each type is styled once, under a
global design namespace shared by the whole application, on top of a design shared by all the types, and a module or a
column can override that style locally, for all its chips or for a type.

---

## **🎯 Purpose**

- Displays an item as a chip, its label resolved through i18n and interpolated with the item
- Accepts primitive items, such as a list of codes, shown as is when no label is translated, as well as object items
- Styles the chip by type, each type being configured once for the whole application on top of a shared design
- Lets a module or a column give all its chips one style, and override the style of a type, prop by prop
- Lets a type have its own label, falling back to the label shared by all the types

---

## **⚙️ Props**

| Prop name     | Type      | Default | Description                                                                                                                  |
| ------------- | --------- | ------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `entity`      | `unknown` | —       | Item displayed and interpolated in the label. Injected by the hosting zone; in a multi-item column, the item                 |
| `type`        | `String`  | —       | Type of the chip, defined as a Nunjucks template rendered with `entity`; selects its design and its label                    |
| `instanceId`  | `String`  | —       | Instance identifier, used as UI namespace and i18n scope fallback                                                            |
| `uiNamespace` | `String`  | —       | Base UI namespace of the local design                                                                                        |
| `i18nScope`   | `String`  | —       | Identifier used to scope translations                                                                                        |
| `acl`         | `AclRule` | —       | ACL rule deciding whether the component is displayed, evaluated with `entity` (see [ACL](../../acl.md)). No rule displays it |

### Type

The `type` prop is a Nunjucks template rendered with a context containing `entity`, and trimmed. It is either fixed, for
example `"structure"`, or read from the item, for example `"{{ entity.type }}"`. The rendered type is used as a design
key and as an i18n key, so it must not contain dots, which would split both keys into two levels, nor be `q-chip`, the
key of the design shared by all the types. The chip does not check it: such a type is a configuration error. To use a
value holding dots, map it in the template, for example `"{{ entity.type | replace('.', '-') }}"`, so that `org.unit` is
styled and translated as `org-unit`.

---

## **🧩 Internal Behavior**

- The label is the `[TYPE].label` message of the i18n scope when the type has one, otherwise its `label` message. An
  object item gives its attributes as interpolation parameters, referenced without a prefix as in EntityLink
  (`{name}`). A primitive item has no attributes, so it is given as the `value` parameter (`{value}`)
- Without any message, a primitive item is shown as is, so that a list of values needs no translation, whereas an
  object item shows the missing key, as EntityLink does
- The label and the type are rendered again whenever the item changes
- The attributes the hosting zone injects without being props of the chip, such as `isLoading`, are not put on the
  chip element

---

## **🌍 Internationalization**

All keys are resolved under `${i18nScope}.EntityChip`, the `i18nScope` prop falling back to the `instanceId` prop.
When neither is provided, the scope is `EntityChip` alone:

| Key            | Description                                             | Parameters                                                                |
| -------------- | ------------------------------------------------------- | ------------------------------------------------------------------------- |
| `[TYPE].label` | Label of the chips of a type, when it differs           | Attributes of an object item (`{name}`), or a primitive item as `{value}` |
| `label`        | Label of the chips whose type has no message of its own | Attributes of an object item (`{name}`), or a primitive item as `{value}` |

```json
{
  "[SCOPE]": {
    "EntityChip": {
      "label": "{name}",
      "hierarchy": {
        "label": "{name} (hierarchy)"
      }
    }
  }
}
```

When neither key exists, a primitive item is shown as is, and an object item shows the missing key, as for EntityLink.

---

## **🎨 UI Design**

The design of a chip type is defined globally, on top of a design shared by all the types, and can be overridden
locally. The global and local designs have the same shape, an `entity-chip` key holding one entry per type, where
`[TYPE]` is the rendered type. Without a type, the keys are resolved under `entity-chip` alone.

### Global design

The global design is not scoped to a module: it is resolved under `entity-chip.[TYPE]`, so each type is styled once,
and the style applies to every chip of that type in the whole application. The `entity-chip.q-chip` entry holds the
design shared by all the types, which is also the design of the chips without type:

```json
{
  "entity-chip": {
    "q-chip": { "textColor": "white", "dense": true, "square": true },
    "structure": {
      "q-chip": { "color": "primary" }
    },
    "hierarchy": {
      "q-chip": { "color": "secondary" }
    }
  }
}
```

The global `entity-chip` key is a top-level key of the design. When several design files define it, a host merging its
files key by key (`Object.assign`) keeps only the last definition, and the types of the other files are lost: define it
in a single file there. A host merging its files deeply, for example with `merge` from `lin-pulsar-core`, combines the
types of all the files (see [Several design files](../../design.md#several-design-files)).

### Local design

The local design is resolved under `[NAMESPACE].entity-chip`, where `[NAMESPACE]` is the `uiNamespace` prop, falling
back to the `instanceId` prop. In a table column, the hosting zone injects the `uiNamespace` of the table, and a zone
entry can give its own `uiNamespace` prop to style its column apart. Its `q-chip` entry holds the design shared by all
the chips of the namespace, whatever their type, and each `[TYPE]` entry the design of a type:

```json
{
  "[NAMESPACE]": {
    "entity-chip": {
      "q-chip": { "square": false },
      "structure": {
        "q-chip": { "color": "accent" }
      }
    }
  }
}
```

### Resolution

Each `q-chip` prop is taken from the first of these designs that defines it:

1. the local design of the type, `[NAMESPACE].entity-chip.[TYPE].q-chip`;
2. the local design shared by all the types, `[NAMESPACE].entity-chip.q-chip`;
3. the global design of the type, `entity-chip.[TYPE].q-chip`;
4. the global design shared by all the types, `entity-chip.q-chip`;
5. the `default.q-chip` design.

The local designs come before the global ones, so that a module or a column can give all its chips one style, even for
a prop that the global design of their types sets, and still style one of its types apart.

A design therefore only lists the props it changes: above, the structure chips of the namespace take the `accent`
color, keep the other props of the global design of `structure`, take the rounded shape of the local shared design,
and take the white text and the density of the global shared design. The hierarchy chips of the namespace also take the
rounded shape, with their global `secondary` color. A prop set to `null` is ignored, so it cannot remove the value of a
less specific design. Without a type, only the local and global shared designs apply.

---

## **🧩 Usage Examples**

### A list of values in a GenericEntityTable column

Given rows such as `{ "id": 1, "codes": ["INSTRUCTEUR", "VALIDEUR"] }`, the column renders its zone once per item of
the list (see `multiItem` and `itemPath` in [GenericEntityTable](../table/GenericEntityTable.md)):

```json
{
  "columns": [
    {
      "name": "codes",
      "label": "columns.codes",
      "field": "codes",
      "multiItem": true,
      "itemPath": "entity.codes",
      "align": "left"
    }
  ],
  "zones": [
    {
      "zone": "moduleServiceTypesPage.columns.codes",
      "plugin": "LinPulsar/EntityChip",
      "props": {
        "type": "opal-code"
      }
    }
  ]
}
```

Without any message, each chip shows its code as is. The zone injects the i18n scope of the table, so a label is
resolved under `moduleServiceTypesPage.EntityChip`, for example to prefix the codes:

```json
{
  "moduleServiceTypesPage": {
    "EntityChip": {
      "label": "OPAL {value}"
    }
  }
}
```

### A list of objects with a type read from each item

With items such as `{ "name": "Anah", "type": "structure" }` and `{ "name": "DDT 31", "type": "hierarchy" }`, each chip
takes the design and, when there is one, the label of its own type. The `i18nScope` prop gives this column its own
messages:

```json
{
  "zone": "modulePersonsPage.columns.attachments",
  "plugin": "LinPulsar/EntityChip",
  "props": {
    "type": "{{ entity.type }}",
    "i18nScope": "modulePersonsPage.AttachmentChip"
  }
}
```

```json
{
  "modulePersonsPage": {
    "AttachmentChip": {
      "EntityChip": {
        "label": "{name}",
        "hierarchy": {
          "label": "{name} (hierarchy)"
        }
      }
    }
  }
}
```

### Direct usage

```vue
<EntityChip v-for="code in codes" :key="code" :entity="code" type="opal-code" i18n-scope="serviceTypes.list" />
```

---

## **✅ Advantages**

- **Consistent with EntityLink:** The label is a translated message interpolated with the item
- **No translation needed for values:** A list of primitive values is shown as is until a label is translated
- **Styled once:** One design entry per type, shared by the whole application, on top of a design shared by all the
  types, and overridable locally prop by prop
- **Zone-ready:** Designed to be rendered through a multi-item column zone, with primitive or object items
