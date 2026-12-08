# **EntityAttributeTextListField 🏷️**

The **EntityAttributeTextListField** component is a specialized attribute field designed to handle **lists of free
texts** within an entity, such as a list of codes.

It relies on Quasar's `QSelect` component in chips mode (`multiple`, `use-input`, `use-chips`): the user types a value
and presses Enter to add it as a chip, and removes a chip with its cross. It integrates with the `lin-pulsar-core`
design system and scoped i18n.

---

## **🎯 Purpose**

- Renders a list attribute as chips, with an input to add values
- Adds a typed value on Enter, trimmed, ignored when blank, and never added twice
- Adds the text typed but not confirmed with Enter when the focus leaves the field, so that submitting the form does
  not lose it
- Synchronizes the list with the entity model and emits entity updates on each change
- Keeps an emptied list as an empty list, so that a request can clear the attribute
- Never writes the entity on mount: in the forms of LinPulsar, the form itself writes the attribute as the list of
  strings the field shows, an empty list when it is absent or `null`, so that a request always sends that list, even
  when the field is left untouched (see [Initial value](#initial-value))
- Supports scoped translations for labels, hints, prefixes, and suffixes
- Enables UI customization via the design system
- Supports disabling the field via `inputSettings.disable`

---

## **⚙️ Props**

The component uses the shared `AttributeFieldProps` interface with `FieldTextListSettings`.

| Prop          | Type                                                     | Required | Description                                                                                                                                                             |
| ------------- | -------------------------------------------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `instanceId`  | `string`                                                 | Yes      | Identifier used for contextual data                                                                                                                                     |
| `i18nScope`   | `string`                                                 | Yes      | I18n scope for localizing the component                                                                                                                                 |
| `uiNamespace` | `string`                                                 | Yes      | Base UI design namespace for styling                                                                                                                                    |
| `definition`  | `LinPulsarAttributeConfiguration<FieldTextListSettings>` | Yes      | Attribute definition (name, type, input configuration)                                                                                                                  |
| `entity`      | `Record<string, unknown>`                                | Yes      | Entity object containing the list attribute value                                                                                                                       |
| `ignoreRules` | `boolean`                                                | No       | Indicates whether to bypass validation rules for this field (default: false)                                                                                            |
| `acl`         | `AclRule`                                                | No       | ACL rule deciding whether the field is displayed, evaluated with `entity`. The field is also hidden when the `acl` of `definition` is refused (see [ACL](../../acl.md)) |

### FieldTextListSettings

`FieldTextListSettings` is an alias for `FieldSettings`:

```ts
export type FieldTextListSettings = FieldSettings;
```

It supports `ignoreRules` and `disable`.

---

## **📤 Events**

| Event           | Payload                   | Description                                                        |
| --------------- | ------------------------- | ------------------------------------------------------------------ |
| `update:entity` | `Record<string, unknown>` | Emitted when a value is added or removed and the entity is updated |

The attribute of the emitted entity is always a list of strings, empty when every chip is removed. The event is only
emitted when the user changes the list, never on mount.

---

## **🌍 Internationalization (i18n)**

### Translation Scope

```ts
`${i18nScope}.fields.${definition.name}`;
```

### Supported Translation Keys

| Key                   | Usage in UI                                       |
| --------------------- | ------------------------------------------------- |
| `label`               | Input label                                       |
| `hint`                | Helper text, e.g. "Press Enter to add a code"     |
| `prefix`              | Input prefix                                      |
| `suffix`              | Input suffix                                      |
| `validation.required` | Message shown when a required field has no values |

---

## **🎨 UI Customization**

### Namespace Resolution

```ts
`${uiNamespace}.${definition.name}`;
```

### Applied Component

- Quasar component: `q-select`
- Props type: `LinPulsarQSelectProps`

The component sets `multiple`, `use-input`, `use-chips`, `hide-dropdown-icon` and `input-debounce` itself, and has
no options: the design only sets the appearance (`outlined`, `dense`, ...).

---

## **✅ Validation**

The rules are generated by `useQuasarRules`, without any validator of its own:

1. **Required validation**: when `definition.required` is `true`, the list must hold at least one value (the `required`
   rule of `lin-pulsar-core` reads an empty list as missing).
2. **Backend API validations**: when `definition.hasValidations` is `true`, the list is validated by the API, after the
   required validation.

No rule applies when the `ignoreRules` prop or `definition.inputSettings.ignoreRules` is `true`.

---

## **🔁 Data Flow**

1. The initial list is read from the entity at the path `definition.name` (dot notation supported): a list gives its
   items as strings, leaving out its missing items (`null`, `undefined`), a single value gives a list holding it, a
   missing value gives an empty list. The entity is not written then
2. The user types a value and presses Enter: `addValue()` adds it to `localValue`
3. The user types a value and leaves the field without pressing Enter, for example by clicking the submit button:
   `addPendingValue()` adds it to `localValue` on the native `focusout`. This event precedes the click on the button,
   whereas Quasar's `blur` event comes after a timer, too late for the submission, and then clears the typed text. A
   focus moving inside the field, for example to the remove icon of a chip, keeps the text in the input, as Quasar
   does
4. The user removes a chip: `localValue` is updated via `v-model`
5. `updateValue()` emits `update:entity` with a new entity object

```text
QSelect[chips] → localValue → updateValue → update:entity
```

A `watch` on the attribute value keeps `localValue` in sync when the parent updates the entity. It never writes the
entity: an attribute that becomes absent or `null` is shown as an empty list.

### Initial value

A field that wrote its initial value on mount would emit a copy of the entity it received. With two `TextList` fields
in one form, both would emit a copy of the same entity, and the form would keep only the copy of the last one. The
initial value is therefore written by the form that owns the entity, before its fields are mounted. The form holds its
entity through the `useFormEntity` composable (`src/composables/useFormEntity.ts`), whose setter writes the initial
values each time the entity is set, whether by one of its fields through `v-model:entity` or by the form itself:

| Form                  | Entity set by the form                                   |
| --------------------- | -------------------------------------------------------- |
| `FormDialog`          | When the dialog opens, from `initialFormData`            |
| `GenericCreationPage` | When the page is created, and after each merged UI event |
| `GenericEditionPage`  | When the page is created, and when the entity is loaded  |

The attribute is written there as the list of strings the field shows, read as in step 1 of the data flow: an absent
or `null` attribute as an empty list, a single value (`"A"`) as a list holding it (`["A"]`), a list of other values
(`[1, 2]`) as a list of strings (`["1", "2"]`). A list of strings is kept as it is. A creation form left untouched, or
an edition form of an entity without values, therefore sends `[]`, and an untouched field always sends what it shows.
Elsewhere, for example as a filter of `AdvancedSearchCard`, the attribute is left as it is until the user changes the
list, so that an untouched filter is not sent.

A field hidden by the ACL rule of its configuration (`acl`), evaluated with the entity being set, is not initialized:
its attribute is left as it is, so that the form does not send an empty list for a field that the user has not seen.
The rule is evaluated again at each write of the entity: a field displayed after a change of the entity gets its
initial value with that change.

---

## **💡 Usage Example**

In a `FormDialogButton`, a body value made of a single lookup of the attribute sends the list itself (see `render` in
the Nunjucks documentation of `lin-pulsar-core`):

```json
{
  "plugin": "LinPulsar/FormDialogButton",
  "props": {
    "url": "/api/service-types",
    "method": "POST",
    "body": {
      "name": "{{ entity.name }}",
      "codes": "{{ entity.codes }}"
    },
    "formFields": [
      { "name": "name", "type": "String", "required": true, "hasValidations": false, "input": "Text" },
      { "name": "codes", "type": "List", "required": false, "hasValidations": false, "input": "TextList" }
    ]
  }
}
```

In a table, the list is shown as chips by a multi-item column rendering [EntityChip](../chip/EntityChip.md) for each
value.

---

## **📌 Notes**

- The component assumes `definition.input === 'TextList'`
- The values are free texts: the field offers no suggestions
- A value typed but not confirmed with Enter is added to the list when the focus leaves the field. Quasar's `QSelect`
  alone clears that text on blur
- Intended for use via `EntityAttributeField`, not directly in most cases
