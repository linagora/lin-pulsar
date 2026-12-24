# **EntityAttributePhoneField 📞**

The **EntityAttributePhoneField** component is a specialized attribute field designed to handle **phone number attributes**
within an entity. It formats the number when the user leaves the field, with the masks of the translations.

It relies on Quasar’s `QInput` component (with `type="tel"`) and on `formatPhone` of `lin-pulsar-core`, and integrates with
the design system and scoped i18n like the other fields.

---

## **🎯 Purpose**

- Renders a phone number attribute using a `tel` input field
- Formats the number when the user leaves the field or presses Enter, and never while it is typed
- Synchronizes the input value with the entity model
- Emits normalized entity updates on user input
- Supports scoped translations for labels, hints, prefixes, and suffixes
- Enables UI customization via the design system
- Supports disabling the field via `inputSettings.disable`

---

## **⚙️ Props**

The component uses the shared `AttributeFieldProps` interface with `FieldPhoneSettings`.

| Prop          | Type                                                  | Required | Description                                                                                                                                                             |
| ------------- | ----------------------------------------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `instanceId`  | `string`                                              | Yes      | Identifier used for contextual data                                                                                                                                     |
| `i18nScope`   | `string`                                              | Yes      | I18n scope for localizing the component                                                                                                                                 |
| `uiNamespace` | `string`                                              | Yes      | Base UI design namespace for styling                                                                                                                                    |
| `definition`  | `LinPulsarAttributeConfiguration<FieldPhoneSettings>` | Yes      | Attribute definition (name, type, input configuration)                                                                                                                  |
| `entity`      | `Record<string, unknown>`                             | Yes      | Entity object containing the phone number                                                                                                                               |
| `ignoreRules` | `boolean`                                             | No       | Indicates whether to bypass validation rules for this field (default: false)                                                                                            |
| `acl`         | `AclRule`                                             | No       | ACL rule deciding whether the field is displayed, evaluated with `entity`. The field is also hidden when the `acl` of `definition` is refused (see [ACL](../../acl.md)) |

### AttributeFieldProps Interface

```ts
export interface AttributeFieldProps<T = Record<string, unknown>> extends CommonComponentProps {
  /** Identifier of the instance used for contextual data. */
  instanceId: string;

  /** Attribute configuration describing how the field should be rendered. */
  definition: LinPulsarAttributeConfiguration<T>;

  /** Entity object holding the attribute value. */
  entity: Record<string, unknown>;

  /**
   * Indicates whether to bypass validation rules for this field.
   * When set to true, validation rules will not be applied.
   * @default false
   */
  ignoreRules?: boolean;
}
```

### FieldPhoneSettings

`FieldPhoneSettings` extends `FieldTextSettings` (`minLength`, `maxLength`, `pattern`, `ignoreRules`, `disable`):

```ts
export interface FieldPhoneSettings extends FieldTextSettings {
  /** Absolute i18n key of the masks, looked up against the global i18n instance: one mask or a list of masks. */
  maskI18NKey?: string;

  /** Masks used when `maskI18NKey` is absent or gives no mask. */
  masks?: string[];
}
```

---

## **📞 Masks**

```json
{
  "name": "phone",
  "input": "Phone",
  "inputSettings": { "maskI18NKey": "application.phoneMasks", "maxLength": 30 }
}
```

```json
{
  "application": {
    "phoneMasks": ["0# ## ## ## ##", "+33 # ## ## ## ##", "+## ## ## ## ## ##"]
  }
}
```

In a mask, `#` takes a digit, a digit or a `+` must match the number, and any other character is a separator. The number is
formatted with the first mask that fits it whole: put the precise masks (`+33 # ...`) before the general ones
(`+## ...`).

| Typed or pasted                       | Stored once the field is left |
| ------------------------------------- | ----------------------------- |
| `0612345678`                          | `06 12 34 56 78`              |
| `0033612345678`                       | `+33 6 12 34 56 78`           |
| `3949` or `06123`, which no mask fits | `3949` or `06123`             |
| `N/C`, which holds no digit           | `N/C`                         |
| any value, when there is no mask      | the value as typed            |

- The **formatted** number is stored in the entity: it is the value sent to the API. While the number is typed, the entity
  holds it as typed.
- The rules, API validation included, always check the **formatted** number, even while it is typed or when the number of
  the entity is not formatted yet. Write `minLength`, `maxLength` and `pattern` for the formatted number, separators
  included. A value that no mask fits is checked as typed.
- Opening a form, or leaving the field without modifying it, neither reformats nor emits the number of the entity.

### Limits

- The characters that are neither a digit nor a leading `+` are dropped when a mask fits the number: `0612345678 (office)`
  is stored `06 12 34 56 78`.
- A mask should not hold `(#)`: `(0)` is dropped from the numbers, so a `0` written there is lost if the number is
  modified later.

---

## **📤 Events**

| Event           | Payload                   | Description                                                    |
| --------------- | ------------------------- | -------------------------------------------------------------- |
| `update:entity` | `Record<string, unknown>` | Emitted when the input value changes, and when it is formatted |

### Event Semantics

- Emits the **entire updated entity object**
- Preserves immutability by creating a new entity reference
- Ensures the parent component remains the single source of truth

---

## **🌍 Internationalization (i18n)**

The component uses `useScopedI18n` to resolve translations for multiple UI text elements.

### Translation Scope

```ts
`${i18nScope}.fields.${definition.name}`;
```

### Supported Translation Keys

| Key      | Usage in UI  |
| -------- | ------------ |
| `label`  | Input label  |
| `hint`   | Helper text  |
| `prefix` | Input prefix |
| `suffix` | Input suffix |

### Fallback Behavior

```ts
translateOrDefault('', 'label');
```

- Returns the translated value if the key exists
- Falls back to the provided default value if missing
- Prevents displaying raw translation keys

---

## **🎨 UI Customization**

UI customization is handled via the `lin-pulsar-core` design system using `useUiDesign()`.

### Namespace Resolution

```ts
`${uiNamespace}.${definition.name}`;
```

### Applied Component

- Quasar component: `q-input`
- Input type: `tel`
- Props type: `LinPulsarQInputProps`

Example:

```ts
uiNamespace = 'entity-editor'

// Final UI namespace
entity-editor.phone → q-input (type="tel")
```

This allows full control over appearance, validation rules, and behavior per attribute.

---

## **✅ Validation**

The component implements automatic validation based on the attribute's `inputSettings`, the `definition.required` property, and the `definition.hasValidations` property.

### Validation Rules

Validation rules are generated automatically using `useQuasarRules`:

```ts
const rules = computed(() => (!props.ignoreRules && !props.definition.inputSettings?.ignoreRules ? useQuasarRules(props.instanceId, props.definition, ['minLength', 'maxLength', 'pattern'], localI18nScope, apiEndpointContext).map(toFormattedRule) : []));
```

`toFormattedRule` makes each rule check the formatted number instead of the typed text (see [Masks](#-masks)).

### Validation Execution Order

The validation rules are executed in a specific order to ensure proper validation flow:

1. **Required validation** (if applicable)
   - Depends on the `definition.required` property
   - If `definition.required` is `true`, this validation is automatically added as the **first rule** in the validation chain
   - Ensures that the field is not empty before proceeding to other validations

2. **Specific validation rules** (in order)
   - The rules specified in the `useQuasarRules` parameters (currently `['minLength', 'maxLength', 'pattern']` for text fields)
   - These rules are executed **in the order specified** in the array
   - Execute **after** the required validation (if present)

3. **Backend API validations** (if applicable)
   - Depends on the `definition.hasValidations` property
   - If `definition.hasValidations` is `true`, backend validation rules are added
   - These validations are executed **last**, after all client-side validations pass
   - Used for server-side validation logic (e.g., checking uniqueness, business rules)

### Supported Validation Types

| Setting       | Description                                                                          | Example                      |
| ------------- | ------------------------------------------------------------------------------------ | ---------------------------- |
| `required`    | Marks the field as mandatory. Setting comes from the `definition.required` property. | `required: true`             |
| `minLength`   | Minimum number of characters required                                                | `minLength: 3`               |
| `maxLength`   | Maximum number of characters allowed                                                 | `maxLength: 50`              |
| `pattern`     | Regular expression the value must match                                              | `pattern: '^[a-zA-Z0-9_]+$'` |
| `ignoreRules` | Bypass validation when set to `true`                                                 | `ignoreRules: true`          |

### Validation Behavior

- If `ignoreRules` (prop) and `definition.inputSettings.ignoreRules` are both `false` or undefined, validation rules are applied
- If `ignoreRules` (prop) or `definition.inputSettings.ignoreRules` est `true`, no validation is performed
- Validation messages are automatically translated using the instance's i18n scope

---

## **🧭 Nested Attributes**

The attribute `name` supports **dot notation** to target values located inside sub-objects of the entity (e.g. `extraParameters.login`):

- The initial value is read from the nested path (`getNestedValue` from lin-pulsar-core)
- Updates rewrite only the targeted nested property, preserving the rest of the entity structure (`setNestedValue` from lin-pulsar-core)
- Missing intermediate objects are created when updating; intermediate values that are not objects are replaced by objects
- The `update:entity` event still emits the **complete** updated entity object

---

## **🔁 Data Flow**

1. Initial value is read from the entity at the path `definition.name` (dot notation supported)
2. User edits the input field
3. `localValue` is updated, and `updateValue()` emits `update:entity` with a new entity object
4. When the user leaves the field or presses Enter, `formatValue()` formats `localValue`, then emits `update:entity` again

```text
typing:  QInput (tel) → localValue → updateValue → update:entity
leaving: QInput (tel) → formatValue → localValue → updateValue → update:entity
```

---

## **🧠 Internal State Management**

```ts
const localValue = ref(getNestedValue(props.entity, props.definition.name) ?? null);
```

- Uses a local reactive reference to isolate UI interaction
- Supports `null` as an initial value when the attribute is undefined
- A `watch` on `() => getNestedValue(props.entity, props.definition.name)` keeps `localValue` in sync when the parent updates the entity — it only triggers when the **specific attribute value** changes, not when other fields of the entity change

---

## **💡 Usage Example**

```vue
<script setup lang="ts">
import EntityAttributePhoneField from '@/components/field/EntityAttributePhoneField.vue';

const entity = reactive({
  phone: '06 12 34 56 78',
});

const definition = {
  name: 'phone',
  input: 'Phone',
  type: 'String',
  required: true,
  hasValidations: true,
  inputSettings: {
    maskI18NKey: 'application.phoneMasks',
    maxLength: 30,
  },
};

const onUpdateEntity = (updatedEntity: Record<string, unknown>) => {
  Object.assign(entity, updatedEntity);
};
</script>

<template>
  <EntityAttributePhoneField
    ui-namespace="entity-editor"
    instance-id="user-1"
    :definition="definition"
    :entity="entity"
    @update:entity="onUpdateEntity"
  />
</template>
```

---

## **✅ Advantages**

- **Focused responsibility:** Dedicated to phone number attributes
- **Immutable updates:** Avoids mutating the parent entity directly
- **Localized UI:** Supports multiple translatable UI elements
- **Highly customizable:** Fully integrated with the UI design system
- **Reusable:** Works across modules with different schemas
- **Framework-native:** Built using Vue 3 Composition API and Quasar standards

---

## **🧪 Testing Considerations**

- Verify initial input value matches the entity state
- Assert `update:entity` emission of the typed number on input changes, then of the formatted one on the `change` event
- Mock `useScopedI18n` to control translation output
- Shallow mount the component to isolate logic from UI rendering
- Verify that `localValue` is updated when the entity value at `definition.name` changes
- Verify that `localValue` is **not** overwritten when only other entity attributes change
- Verify the input is rendered as disabled when `definition.inputSettings.disable` is `true`

---

## **📌 Notes**

- The component assumes `definition.input === 'Phone'`
- Uses `FieldPhoneSettings` type for `inputSettings`, which extends `FieldTextSettings` with `maskI18NKey` and `masks`
- Validation is handled internally using `useQuasarRules` and can be configured via `inputSettings`
- The field is rendered as non-interactive when `definition.inputSettings.disable` is `true`
- Missing translations safely fall back to default values
- Intended for use via `EntityAttributeField`, not directly in most cases

---

## **🏗️ Architecture Summary**

**EntityAttributePhoneField** is a **leaf component** in the attribute rendering hierarchy.

It is responsible only for:

- Rendering the phone input and formatting the number
- Managing local UI state
- Emitting normalized entity updates

All higher-level concerns such as validation, schema resolution, and layout orchestration are handled upstream, ensuring a clean and maintainable architecture.
