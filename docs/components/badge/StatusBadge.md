# StatusBadge

## Overview

The `StatusBadge` component is a reusable badge component that standardizes the display of entity statuses across applications.

## Features

- **Automatic Value Resolution**: Extracts status values from entity objects using a configurable key
- **Global i18n Support**: Translates status values using a centralized `StatusBadge` i18n section, per value or per
  value key and value
- **Design Configuration**: Applies global badge styling based on status values, per value or per value key and value
- **Type-Safe**: Full TypeScript support with proper type definitions
- **Reusable**: Designed to work across multiple applications without modification

## Component API

### Props

The component accepts the following props:

| Prop           | Type      | Description                                                                                                                                                      |
| -------------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `entity`       | `Object`  | The source entity containing the status value                                                                                                                    |
| `valueKey`     | `String`  | The key used to retrieve the badge value from the entity (e.g., `status`, `state`). Supports dot notation for nested attributes (e.g., `extraParameters.status`) |
| `defaultValue` | `String`  | The fallback value to display when the entity or the property at `valueKey` is `null`, `undefined` or empty                                                      |
| `acl`          | `AclRule` | ACL rule deciding whether the component is displayed, evaluated with `entity` (see [ACL](../../acl.md)). No rule displays it                                     |

### Example Usage

```vue
<template>
  <component
    :is="StatusBadge"
    v-if="StatusBadge"
    :entity="user"
    value-key="status"
    default-value="UNKNOWN"
  />
</template>

<script setup lang="ts">
import { loadAsyncComponent } from '@linagora/lin-pulsar-core';

const StatusBadge = loadAsyncComponent('LinPulsar/StatusBadge');
const user = {
  id: '123',
  name: 'John Doe',
  status: 'ACTIVE', // This value will be used for the badge
};
</script>
```

## Configuration

### 1. Internationalization (i18n)

Define translations in your host application's i18n configuration under the global `StatusBadge` section:

```json
{
  "StatusBadge": {
    "ACTIVE": "Active",
    "INACTIVE": "Inactive",
    "PENDING": "Pending",
    "SUSPENDED": "Suspended",
    "ARCHIVED": "Archived"
  }
}
```

When several badges show values that have different meanings, such as two boolean columns of a table, nest the
translations under the `valueKey` of each badge: they take precedence over the translations of the value alone.

```json
{
  "StatusBadge": {
    "allow": {
      "true": "Allowed",
      "false": "Denied"
    },
    "outdated": {
      "true": "Outdated",
      "false": "Up to date"
    }
  }
}
```

### 2. UI Design Configuration

Configure the badge appearance per status in your UI design system:

```json
{
  "status-badge": {
    "ACTIVE": {
      "q-badge": {
        "color": "positive",
        "textColor": "white"
      }
    },
    "INACTIVE": {
      "q-badge": {
        "color": "negative",
        "textColor": "white"
      }
    }
  }
}
```

As for the translations, a design nested under the `valueKey` of the badge takes precedence over the design of the
value alone:

```json
{
  "status-badge": {
    "outdated": {
      "true": {
        "q-badge": {
          "color": "warning"
        }
      }
    }
  }
}
```

## Behavior

### Value Resolution

The component reads the value at `valueKey` of the entity. `valueKey` supports **dot notation** to target values
located inside sub-objects of the entity (e.g. `extraParameters.status`, resolved with `getNestedValue` from
lin-pulsar-core).

When the value is `undefined`, `null` or an empty string — including an unresolvable nested path — the component uses
the `defaultValue` prop instead, so that the badge always has a value to display. `false` and `0` are values: a
boolean property shows `true` or `false`.

### Label Translation

The badge displays the translation of `StatusBadge.<valueKey>.<value>` when it exists, and of `StatusBadge.<value>`
otherwise:

```typescript
const label = te(`StatusBadge.${valueKey}.${statusValue}`) ? t(`StatusBadge.${valueKey}.${statusValue}`) : t(`StatusBadge.${statusValue}`);
```

If the translation key doesn't exist, it will display the key itself (Vue i18n default behavior).

### Design

The badge reads its `q-badge` design under `status-badge.<valueKey>.<value>` when a design exists there, and under
`status-badge.<value>` otherwise, completed by the `default` design.
