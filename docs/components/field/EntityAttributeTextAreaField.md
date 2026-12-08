# **EntityAttributeTextAreaField 📝**

The **EntityAttributeTextAreaField** component is a specialized attribute field designed to handle **multi-line text
attributes** within an entity.

It relies on Quasar's `QInput` component (with `type="textarea"`) and integrates with the `lin-pulsar-core` design system and
scoped i18n to provide a fully customizable, localized, and reactive textarea input.

---

## **🎯 Purpose**

- Renders a text attribute using a multi-line textarea input field
- Synchronizes the input value with the entity model
- Emits normalized entity updates on user input
- Supports scoped translations for labels, hints, prefixes, and suffixes
- Enables UI customization via the design system
- Supports disabling the field via `inputSettings.disable`

---

## **⚙️ Props**

The component uses the shared `AttributeFieldProps` interface with `FieldTextAreaSettings`.

| Prop          | Type                                                     | Required | Description                                                                                                                                                             |
| ------------- | -------------------------------------------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `instanceId`  | `string`                                                 | Yes      | Identifier used for contextual data                                                                                                                                     |
| `i18nScope`   | `string`                                                 | Yes      | I18n scope for localizing the component                                                                                                                                 |
| `uiNamespace` | `string`                                                 | Yes      | Base UI design namespace for styling                                                                                                                                    |
| `definition`  | `LinPulsarAttributeConfiguration<FieldTextAreaSettings>` | Yes      | Attribute definition (name, type, input configuration)                                                                                                                  |
| `entity`      | `Record<string, unknown>`                                | Yes      | Entity object containing the textarea attribute value                                                                                                                   |
| `ignoreRules` | `boolean`                                                | No       | Indicates whether to bypass validation rules for this field (default: false)                                                                                            |
| `acl`         | `AclRule`                                                | No       | ACL rule deciding whether the field is displayed, evaluated with `entity`. The field is also hidden when the `acl` of `definition` is refused (see [ACL](../../acl.md)) |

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

### FieldTextAreaSettings

`FieldTextAreaSettings` is an alias for `FieldTextSettings`:

```ts
export type FieldTextAreaSettings = FieldTextSettings;
```

```ts
export interface FieldTextSettings extends FieldSettings {
  /** Minimum length allowed for the input. */
  minLength?: number;

  /** Maximum length allowed for the input. */
  maxLength?: number;

  /** Pattern that the input value must match. */
  pattern?: string;

  /** Indicates whether to bypass validation rules for this field. */
  ignoreRules?: boolean;

  /** When true, the textarea is rendered as non-interactive (disabled state). */
  disable?: boolean;
}
```

---

## **📤 Events**

| Event           | Payload                   | Description                                                    |
| --------------- | ------------------------- | -------------------------------------------------------------- |
| `update:entity` | `Record<string, unknown>` | Emitted when the input value changes and the entity is updated |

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

- Quasar component: `q-input` (with `type="textarea"`)
- Props type: `LinPulsarQInputProps`

Example:

```ts
uiNamespace = 'entity-editor'

// Final UI namespace
entity-editor.description → q-input[type="textarea"]
```

This allows full control over appearance, validation rules, and behavior per attribute.

---

## **✅ Validation**

The component implements automatic validation based on the attribute's `inputSettings`, the `definition.required` property, and the `definition.hasValidations` property.

### Validation Rules

Validation rules are generated automatically using `useQuasarRules`:

```ts
const rules = computed(() => (!props.ignoreRules && !props.definition.inputSettings?.ignoreRules ? useQuasarRules(props.instanceId, props.definition, ['minLength', 'maxLength', 'pattern'], localI18nScope, apiEndpointContext) : []));
```

### Validation Execution Order

The validation rules are executed in a specific order to ensure proper validation flow:

1. **Required validation** (if applicable)
   - Depends on the `definition.required` property
   - If `definition.required` is `true`, this validation is automatically added as the **first rule** in the validation chain
   - Ensures that the field is not empty before proceeding to other validations

2. **Specific validation rules** (in order)
   - The rules specified in the `useQuasarRules` parameters (currently `['minLength', 'maxLength', 'pattern']` for textarea fields)
   - These rules are executed **in the order specified** in the array
   - Execute **after** the required validation (if present)

3. **Backend API validations** (if applicable)
   - Depends on the `definition.hasValidations` property
   - If `definition.hasValidations` is `true`, backend validation rules are added
   - These validations are executed **last**, after all client-side validations pass
   - Used for server-side validation logic (e.g., checking uniqueness, business rules)

### Supported Validation Types

| Setting       | Description                                                                          | Example                  |
| ------------- | ------------------------------------------------------------------------------------ | ------------------------ |
| `required`    | Marks the field as mandatory. Setting comes from the `definition.required` property. | `required: true`         |
| `minLength`   | Minimum number of characters required                                                | `minLength: 10`          |
| `maxLength`   | Maximum number of characters allowed                                                 | `maxLength: 500`         |
| `pattern`     | Regular expression the value must match                                              | `pattern: '^[\\s\\S]+$'` |
| `ignoreRules` | Bypass validation when set to `true`                                                 | `ignoreRules: true`      |

### Validation Behavior

- If `ignoreRules` (prop) and `definition.inputSettings.ignoreRules` are both `false` or undefined, validation rules are applied
- If `ignoreRules` (prop) or `definition.inputSettings.ignoreRules` is `true`, no validation is performed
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
2. User edits the textarea field
3. `localValue` is updated via `v-model`
4. `updateValue()` emits `update:entity` with a new entity object

```text
QInput[textarea] → localValue → updateValue → update:entity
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
import EntityAttributeTextAreaField from '@/components/field/EntityAttributeTextAreaField.vue';

const entity = reactive({
  description: 'A long description...',
});

const definition = {
  name: 'description',
  input: 'TextArea',
  type: 'String',
  required: false,
  hasValidations: false,
  inputSettings: {
    minLength: 10,
    maxLength: 500,
    ignoreRules: false,
  },
};

const onUpdateEntity = (updatedEntity: Record<string, unknown>) => {
  Object.assign(entity, updatedEntity);
};
</script>

<template>
  <EntityAttributeTextAreaField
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

- **Focused responsibility:** Dedicated to multi-line text attributes
- **Immutable updates:** Avoids mutating the parent entity directly
- **Localized UI:** Supports multiple translatable UI elements
- **Highly customizable:** Fully integrated with the UI design system
- **Reusable:** Works across modules with different schemas
- **Framework-native:** Built using Vue 3 Composition API and Quasar standards

---

## **🧪 Testing Considerations**

- Verify initial input value matches the entity state
- Assert `update:entity` emission on input changes
- Mock `useScopedI18n` to control translation output
- Shallow mount the component to isolate logic from UI rendering
- Verify that `localValue` is updated when the entity value at `definition.name` changes
- Verify that `localValue` is **not** overwritten when only other entity attributes change
- Verify the textarea is rendered as disabled when `definition.inputSettings.disable` is `true`

---

## **📌 Notes**

- The component assumes `definition.input === 'TextArea'`
- Uses `FieldTextAreaSettings` type for `inputSettings` (alias of `FieldTextSettings`), which supports `minLength`, `maxLength`, `pattern`, `ignoreRules`, and `disable`
- Validation is handled internally using `useQuasarRules` and can be configured via `inputSettings`
- The field is rendered as non-interactive when `definition.inputSettings.disable` is `true`
- Missing translations safely fall back to default values
- Intended for use via `EntityAttributeField`, not directly in most cases

---

## **🏗️ Architecture Summary**

**EntityAttributeTextAreaField** is a **leaf component** in the attribute rendering hierarchy.

It is responsible only for:

- Rendering the multi-line textarea input
- Managing local UI state
- Emitting normalized entity updates

All higher-level concerns such as validation, schema resolution, and layout orchestration are handled upstream, ensuring a clean and maintainable architecture.
