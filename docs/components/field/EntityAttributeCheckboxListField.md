# **EntityAttributeCheckboxListField ☑️**

The **EntityAttributeCheckboxListField** component renders a **multi-value attribute** as a group of checkboxes, one
per value of a predefined list, such as the scopes of an OpenID Connect client.

It relies on Quasar's `QOptionGroup` (`type="checkbox"`), wrapped in a borderless `QField` that carries the label, the
hint and the validation rules, which a `QOptionGroup` alone cannot run.

It is rendered by [EntityAttributeField](./EntityAttributeField.md) for the `CheckboxList` input.

---

## **⚙️ Props**

The component uses the shared `AttributeFieldProps` interface with `FieldCheckboxListSettings` (see
[EntityAttributeListField](./EntityAttributeListField.md) for the shared props).

### FieldCheckboxListSettings

```ts
export interface FieldCheckboxListSettings extends FieldSettings {
  /** Property of the values used as the default label of their checkbox, when no `options.<value>` translation exists. */
  optionLabel?: string;

  /** Values offered as checkboxes, as strings or as `FieldListValue` objects. Their `filterContext` is not applied. */
  values: string[] | FieldListValue[];

  /** Values written into the entity when the field is displayed and its attribute holds no value. */
  defaultValue?: string[];

  /** Values whose checkbox is shown, checked or not, but cannot be changed. */
  disabledValues?: string[];
}
```

| Setting          | Description                                                                                                                                                                   |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `values`         | Values offered as checkboxes, in their order, with the same format as `List`; `filterContext` is not applied                                                                  |
| `optionLabel`    | Property of the values used as the label when no `options.<value>` translation exists (default `value`)                                                                       |
| `defaultValue`   | Values written by the form when the field is displayed and the attribute is `null` or missing; values missing from `values` are left out, except by `GenericSortableListCard` |
| `disabledValues` | Values whose checkbox cannot be changed, checked or not, such as `openid` always on                                                                                           |
| `disable`        | Disables every checkbox                                                                                                                                                       |
| `ignoreRules`    | Bypasses the validation rules                                                                                                                                                 |

---

## **📤 Events**

| Event           | Payload                   | Description                                            |
| --------------- | ------------------------- | ------------------------------------------------------ |
| `update:entity` | `Record<string, unknown>` | Emitted with the complete entity when a box is toggled |

---

## **🔁 Data Flow**

- The value is an **array of strings**, read and written at `definition.name` with `getNestedValue` / `setNestedValue`
  (dot notation supported). A `null` or missing value is shown as `[]`, a single value as a list holding it.
- Checking or unchecking a box emits `update:entity` with the complete entity holding the new array; unchecking the
  last box writes `[]`. The boxes always show what the entity holds: an update that the parent does not apply leaves
  them as they were.
- The field only writes the attribute when the user toggles a box. Its initial value is written by the form
  (`useFormEntity`, used by `FormDialog`, `GenericCreationPage` and `GenericEditionPage`), as for `TextList`: an
  absent or `null` attribute of a displayed field becomes the values of `defaultValue` that are part of `values` (a
  single value, as a `List` field takes it, is read as a list holding it), or `[]`; an attribute holding a value, `[]` included, keeps it as a list of strings. A field hidden by its ACL rules is
  left as it is, so that the form never sends a value that the user has not seen. `GenericSortableListCard` pre-fills
  its creation form with `defaultValue` itself, as it is: values missing from `values` are kept there.
  `AdvancedSearchCard` writes no default value.
- In `GenericCreationPage` and `GenericEditionPage`, the field takes the full width of its form section.
- A value of the entity that is not part of `values` is kept: it is shown by no checkbox and sent back with the
  selection. A required field holding only such values passes the `required` rule while no checkbox is checked.
- A checkbox of `disabledValues` cannot be changed, so its value stays as the entity holds it.

---

## **🌍 Internationalization (i18n)**

Scope: `${i18nScope}.fields.${definition.name}`

| Key               | Usage                                                                        |
| ----------------- | ---------------------------------------------------------------------------- |
| `label`           | Field label                                                                  |
| `hint`            | Helper text                                                                  |
| `options.[VALUE]` | Label of the checkbox of a value, falling back to its `optionLabel` property |

```json
{
  "fields": {
    "scopes": {
      "label": "Scopes",
      "options": { "email": "Email address" }
    }
  }
}
```

---

## **🎨 UI Customization**

Namespace: `${uiNamespace}.${definition.name}`

| Component        | Usage                                                                          |
| ---------------- | ------------------------------------------------------------------------------ |
| `q-field`        | Field holding the label, the hint and the validation (`borderless` by default) |
| `q-option-group` | Group of checkboxes, e.g. `inline`, `color`                                    |

```json
{
  "entity-editor": {
    "scopes": {
      "q-option-group": { "inline": true, "color": "primary" }
    }
  }
}
```

---

## **✅ Validation**

Rules come from `useQuasarRules`, as for the other fields: with `definition.required`, an empty selection shows
`validation.required`; with `definition.hasValidations`, the backend validation runs last. `ignoreRules`, on the prop or
in `inputSettings`, removes them.

---

## **🧪 Test ids**

- `field_[NAME]` on the field
- `field_[NAME]_[VALUE]` on the label of each checkbox; clicking it toggles the checkbox

---

## **💡 Usage Example**

```json
{
  "name": "scopes",
  "input": "CheckboxList",
  "required": true,
  "inputSettings": {
    "values": ["openid", "email", "profile"],
    "defaultValue": ["openid"],
    "disabledValues": ["openid"]
  }
}
```

To display the attribute on a details page, declare its formatter with `"type": "list"` (see
[EntityDetailsCard](../card/EntityDetailsCard.md)).
