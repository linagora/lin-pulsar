# **NavigationMenu 🧭**

The **NavigationMenu** component provides a tab-based navigation system for module pages in LinPulsar.
It leverages Quasar's `QTabs` and `QTab`, each tab being wrapped in a Vue Router link, to enable seamless navigation between different views.

---

## **🎯 Purpose**

- Offers a consistent tab navigation interface across modules
- Allows users to switch between different sections or pages
- Integrates with Vue Router for dynamic routing, each tab being a real link
- Provides customizable UI styling through the design system
- Automatically synchronizes with route changes

---

## **⚙️ Props**

| Prop          | Type                   | Required | Default | Description                                                                                                                                                |
| ------------- | ---------------------- | -------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `items`       | `NavigationMenuItem[]` | Yes      | -       | List of navigation items (id, labelKey, path, `activeRegex`, `acl`). An item whose `acl` rule is refused is hidden                                         |
| `uiNamespace` | `string`               | Yes      | -       | UI design namespace for custom styling                                                                                                                     |
| `acl`         | `AclRule`              | No       | -       | ACL rule deciding whether the component is displayed, evaluated with `entity` (see [ACL](../../acl.md)). No rule displays it                               |
| `entity`      | `unknown`              | No       | -       | Entity the `acl` rule is evaluated with, such as the entity of the page given by the hosting zone. Without entity, the rule is evaluated with an empty one |

### NavigationMenuItem Interface

```typescript
export interface NavigationMenuItem {
  /** Unique identifier of the navigation item. */
  id: string;
  /** I18n key used to resolve the label of the navigation item. */
  labelKey: string;
  /** Path/route of the navigation item. */
  path: string;
  /**
   * Optional regular expression, evaluated against the current route path,
   * that defines when the navigation item is active.
   * When omitted, the item is active on its path and its sub-paths.
   */
  activeRegex?: string;
}
```

The component resolves `item.labelKey` through `vue-i18n`'s `t()` to produce the displayed label.

`activeRegex` is tested against the current route path.

---

## **📤 Events**

| Event               | Payload              | Description                                                      |
| ------------------- | -------------------- | ---------------------------------------------------------------- |
| `update:activeItem` | `NavigationMenuItem` | Emitted when the route changes to match a navigation item's path |

**Important:** This event is triggered by route changes, not user clicks. It emits the full item object when the current route matches one of the navigation items.

---

## **🎨 UI Customization**

The component uses the `lin-pulsar-core` design system through `useUiDesign()`. You can customize:

- **Tabs container**: `{uiNamespace}.navigation-menu` → applies to `q-tabs`
- **Individual routes**: `{uiNamespace}.navigation-menu.route-{itemId}` → applies to each tab (`q-tab`, configured under the `q-route-tab` key)

Example:

```typescript
// For uiNamespace = 'header'
// Tabs: ui('header.navigation-menu', 'q-tabs')
// Route 1: ui('header.navigation-menu.route-1', 'q-route-tab')
// Route 2: ui('header.navigation-menu.route-2', 'q-route-tab')
```

---

## **✅ Advantages**

- **Consistency:** Uniform navigation experience across modules
- **Type-safe:** Full TypeScript support with defined interfaces
- **Reactive:** Automatically responds to route changes
- **Route-driven:** Active tab is determined by the current route, following Quasar best practices
- **Browser-friendly:** Each tab is a link handled by the Vue Router, so `Ctrl`, `Cmd` or middle click opens the page in a new tab and the browser context menu actions keep working
- **Framework-friendly:** Built for Vue 3 and Quasar, integrates seamlessly with Vue Router
- **Customizable:** Supports UI design system for consistent styling
- **Test-friendly:** Includes `data-cy` attributes for E2E testing
- **I18n reactivity:** Labels are resolved via `t(item.labelKey)` on every render, so they automatically update when the active locale changes

---

## **💡 Usage Example**

```vue
<script setup lang="ts">
import NavigationMenu from '@/components/menu/NavigationMenu.vue';
import type { NavigationMenuItem } from '@linagora/lin-pulsar-core';

const navigationItems: NavigationMenuItem[] = [
  { id: '1', labelKey: 'nav.home', path: '/home' },
  { id: '2', labelKey: 'nav.users', path: '/users' },
  { id: '3', labelKey: 'nav.settings', path: '/settings' },
  {
    id: '4',
    labelKey: 'nav.accounts',
    path: '/accounts',
    activeRegex: '^/(accounts|account-details)(?:/.*)?$',
  },
];

const handleItemChange = (item: NavigationMenuItem) => {
  console.log('Selected item:', item);
  // item contains: { id, labelKey, path, activeRegex? }
};
</script>

<template>
  <NavigationMenu
    :items="navigationItems"
    ui-namespace="header"
    @update:active-item="handleItemChange"
  />
</template>
```

---

## **📌 Notes**

- **Prefix matching:** By default, the active tab is resolved using path prefix matching via `model-value` on `q-tabs`. This ensures tabs remain active for sub-routes handled by separate modules (e.g. `/users/import` keeps the `/users` tab active)
- **Activation regex:** An item with `activeRegex` is active only on the routes matching this regex, instead of its path and its sub-paths (e.g. `^/users$` keeps `/users/import` from activating the `/users` tab)
- **Invalid regex:** An invalid `activeRegex` is reported with `console.error` and ignored: the item falls back to the prefix matching
- **Access control:** An item whose `acl` rule is refused for the current user is not displayed, and is never the active item. The rule is evaluated without entity; `createModulePageLifecycle` copies the `acl` of the module into its menu item (see [ACL](../../acl.md))
- **Longest path wins:** When multiple items match the current path, the one with the longest path is selected (e.g. `/users/settings/profile` matches `/users/settings` over `/users`)
- **Route synchronization:** The active tab automatically updates when the route changes
- **Link wrapping:** Each `q-tab` is wrapped in a `router-link`, which is the focusable element: a click navigates through the router, while the browser keeps its link controls (open in a new tab, copy the link address). `QRouteTab` is not used because it only matches child routes, and would deselect the tab on sibling routes handled by separate modules
- **Route-only highlight:** The local selection Quasar applies when a tab is clicked is ignored, so the highlight only moves once the route has changed; a tab opened in a new tab through `Ctrl`, `Cmd` or middle click leaves the current one highlighted
- **No emission for unmatched routes:** If the route doesn't match any item in the list, no event is emitted
- **Event timing:** The event is emitted immediately on mount (with `immediate: true`) and on every route change
- **Template coverage:** The template section is ignored from code coverage (`v8 ignore`) as it contains only presentation logic
- **Selection context:** Ideal for module-level navigation; combine with layout components for full page structure

---

## **🧪 Testing**

The component includes `data-cy` attributes for Cypress testing:

- Main container: `data-cy="navigation-menu"`
- Individual tabs: `data-cy="item_{itemId}"`

---

## **🏗️ Architecture**

The component uses Vue Router's `useRoute()` composable and watches `route.path` to:

1. Detect route changes automatically
2. Find the matching navigation item
3. Emit the `update:activeItem` event with the full item object
4. Drive the active styling through the `model-value` of `QTabs`, each tab being wrapped in a Vue Router link

This architecture ensures the navigation menu stays in sync with the application's routing state.
