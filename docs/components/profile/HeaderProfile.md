# **HeaderProfile**

The **HeaderProfile** component displays the authenticated user's profile information in the application header.
It renders a button showing the user's name and, on click, opens a dropdown menu with the full name and email address retrieved from the `lin-pulsar-core` user store, a language switcher that lets the user change the application language, and a logout entry that asks for a confirmation before sending the user to the host logout route.

---

## **Purpose**

- Displays the authenticated user's identity in the header
- Provides quick access to profile information (name and email) via a dropdown menu
- Allows the user to switch the application language via a dropdown selector
- Lets the user log out, after a confirmation, through the host logout route (see [LogoutMenuItem](./LogoutMenuItem.md))
- Integrates with the `lin-pulsar-core` user store to reactively reflect the current user state
- Integrates with the UI store and the lin-pulsar-core i18n helpers to read and update the active locale
- Integrates with the `lin-pulsar-core` design system for consistent styling
- Extensible via `LinPulsarZoneRenderer`: plugins can inject additional menu items into the profile dropdown

---

## **Props**

| Prop          | Type      | Required | Default     | Description                                                                                                                                                |
| ------------- | --------- | -------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `uiNamespace` | `string`  | Yes      | -           | UI design namespace for custom styling                                                                                                                     |
| `i18nScope`   | `string`  | No       | -           | Not used by this component, which reads the `application` scope; kept for the common props contract                                                        |
| `logoutPath`  | `string`  | No       | `'/logout'` | Route the user is sent to once the logout is confirmed                                                                                                     |
| `hideLogout`  | `boolean` | No       | `false`     | Hides the logout entry of the profile menu                                                                                                                 |
| `acl`         | `AclRule` | No       | -           | ACL rule deciding whether the component is displayed, evaluated with `entity` (see [ACL](../../acl.md)). No rule displays it                               |
| `entity`      | `unknown` | No       | -           | Entity the `acl` rule is evaluated with, such as the entity of the page given by the hosting zone. Without entity, the rule is evaluated with an empty one |

### HeaderProfileProps Interface

```typescript
export interface HeaderProfileProps extends CommonComponentProps {
  logoutPath?: string;
  hideLogout?: boolean;
}
```

---

## **Events**

This component emits no events. Language selection updates the shared i18n instance directly rather than emitting an event to the parent.

---

## **Language Switcher**

The profile menu includes a language selector. Its data comes from several distinct sources, all provided by the **host** application; the component itself contains no hard-coded language list, name or flag.

### How it works

1. **Available languages** — read from the UI store (`useLinPulsarUiStore().i18n.languages`), which reflects the locales declared in the host configuration (`config.json` → `i18n.languages`). The dropdown list is built by iterating over this array, so adding a language to the host configuration automatically adds it to the switcher.
2. **Active language** — read from the UI store (`useLinPulsarUiStore().i18n.locale`) and kept in sync with it: if the locale changes outside the component (e.g. the user preference is resolved after mount), the selector updates automatically. On selection, the component calls the lin-pulsar-core `changeLocale` helper, which updates the whole UI reactively.
3. **Language display names (endonyms)** — resolved through the `application` i18n scope: `t('languages.' + locale)`. Values are each language written in its own language (e.g. "Français", "English (US)"), so they must be **identical across all locale files** (see the i18n documentation).
4. **Flags** — served by the host as static SVG files at `/icons/{locale}.svg` (e.g. `/icons/fr-FR.svg`). The component references them by an absolute URL built from the locale code; it does **not** import or bundle them. This keeps the flags out of the Module Federation bundle but couples the component to a host that serves these files.

### Host requirements

To use the language switcher, the host **must** provide, for every supported locale:

- locale messages loaded for each language listed in `config.json` → `i18n.languages`
- the translation key `application.language.title`
- the translation key `application.languages.{locale}`
- a flag SVG served at `/icons/{locale}.svg`

If any of these is missing for a given locale, that language will render with a broken flag image or an untranslated key, and no error will be raised.

### Behaviour notes

- The currently active language stays visible in the list but is **disabled** (not selectable), per specification.
- Selecting a language closes the entire profile menu. This is both the expected behaviour for a selector and a deliberate fix: the select re-measures its width on the next open, which avoids a layout overlap that occurred when the label changed while the menu stayed open.
- Selecting a language calls the lin-pulsar-core `changeLocale` helper, which applies the locale to vue-i18n, reflects it in the UI store, and persists the choice (localStorage and, when it differs, the server-side user preference).
- If `changeLocale` fails, the error is logged and the selection reverts to the locale from the UI store.

---

## **Logout**

The last entry of the profile menu is the [LogoutMenuItem](./LogoutMenuItem.md) component. It closes the menu, opens the shared confirmation dialog and, once confirmed, navigates to `logoutPath` (default `/logout`). The logout itself is performed by the host route, which keeps the component agnostic of the authentication mechanism (OIDC, SAML, …).

### Host requirements

- A route matching `logoutPath` that performs the logout.
- A `ConfirmationDialog` mounted in the layout (`BaseLayout` renders the `base-layout.dialogComponent` zone for this purpose).
- The translation keys under `application.logout` (see [LogoutMenuItem](./LogoutMenuItem.md) and the i18n documentation).

### Disabling or relocating the entry

`BaseLayout` reads both values from the `meta` of the current route (Vue Router merges the `meta` of the layout route into its children) and forwards them as props, so a host declares them on the route mounting the layout, whether through Vue Router directly or through a `LinPulsarRoute` exposed by a module:

```typescript
{
  path: '/',
  component: 'LinPulsar/BaseLayout',
  meta: { hideLogout: true }, // or { logoutPath: '/auth/logout' }
  children: [...]
}
```

---

## **UI Customization**

The component uses the `lin-pulsar-core` design system through `useUiDesign()`. The local namespace is built as `{uiNamespace}.header-profile`. You can customize:

- **Button**: `{uiNamespace}.header-profile` → applies to `q-btn`
- **Avatar section**: `{uiNamespace}.header-profile` → applies to `q-item-section` (icon side)
- **Email label**: `{uiNamespace}.header-profile` → applies to `q-item-label` (caption)
- **Language selector**: `{uiNamespace}.header-profile` → applies to `q-select`
- **Language option items**: `{uiNamespace}.header-profile` → applies to `q-item` (merged with Quasar's own option props)
- **Flag images**: `{uiNamespace}.header-profile` → applies to `q-img`
- **Logout entry**: `{uiNamespace}.header-profile.logout-menu-item` → see [LogoutMenuItem](./LogoutMenuItem.md) (item, icon, label and confirmation dialog)

> **Note:** The flags are static SVGs served by the host at `/icons/{locale}.svg`; only their `q-img` props (size, ratio, …) are configurable through the design system.

Here is a sample JSON configuration for the design system:

```json
{
  "myModule": {
    "header-profile": {
      "q-btn": {
        "flat": true,
        "round": false,
        "color": "white"
      },
      "q-item-section": {
        "avatar": true
      },
      "q-item-label": {
        "caption": true
      },
      "q-select": {
        "dense": true,
        "borderless": true
      },
      "q-item": {
        "dense": true
      },
      "q-img": {
        "width": "24px"
      },
      "logout-menu-item": {
        "q-item": { "dense": true },
        "confirmation-dialog": {
          "buttons-card": {
            "confirm-button": {
              "q-btn": { "color": "primary", "unelevated": true, "outline": false }
            }
          }
        }
      }
    }
  }
}
```

---

## **Advantages**

- **Reactive:** Automatically reflects user state changes via Pinia store and the shared i18n instance
- **Consistent:** Integrates with the `lin-pulsar-core` design system for uniform header styling
- **Configuration-driven:** The language list is derived from the host i18n configuration, not hard-coded
- **Type-safe:** Full TypeScript support via `CommonComponentProps`
- **Test-friendly:** Includes `data-cy` attributes for E2E testing
- **Federation-ready:** Exposed as a Module Federation remote for consumption by host applications

---

## **Usage Example**

### Direct Import

```vue
<script setup lang="ts">
import HeaderProfile from '@/components/profile/HeaderProfile.vue';
</script>

<template>
  <HeaderProfile ui-namespace="base-layout.header" />
</template>
```

### Via Module Federation

```vue
<script setup lang="ts">
import { loadAsyncComponent } from '@linagora/lin-pulsar-core';

const HeaderProfile = loadAsyncComponent('LinPulsar/HeaderProfile');
</script>

<template>
  <HeaderProfile ui-namespace="base-layout.header" />
</template>
```

---

## **Module Federation**

This component is exposed as a Module Federation remote entry:

| Key          | Value                                      |
| ------------ | ------------------------------------------ |
| Remote name  | `LinPulsar`                                |
| Exposed path | `./HeaderProfile`                          |
| Source file  | `src/components/profile/HeaderProfile.vue` |

The host application must declare `LinPulsar` as a remote in its Module Federation configuration and share the following singletons: `vue`, `quasar`, `pinia`, `@linagora/lin-pulsar-core`.

---

## **Testing**

The component includes `data-cy` attributes for Cypress testing:

- Profile button: `data-cy="header_profile_button"`
- Dropdown menu: `data-cy="header_profile_menu"`
- Profile info item: `data-cy="header_profile_info"`
- User full name: `data-cy="header_profile_name"`
- User email: `data-cy="header_profile_email"`
- Language selector row: `data-cy="header_profile_language"`
- Language selector: `data-cy="header_profile_language_select"`
- Language option (per locale): `data-cy="header_profile_language_option_[LOCALE]"`
- Logout entry: `data-cy="header_profile_logout"` (see [LogoutMenuItem](./LogoutMenuItem.md) for the dialog attributes)

Example test:

```typescript
cy.get('[data-cy="header_profile_button"]').click();
cy.get('[data-cy="header_profile_menu"]').should('be.visible');
cy.get('[data-cy="header_profile_name"]').should('contain.text', 'John Doe');
cy.get('[data-cy="header_profile_email"]').should('contain.text', 'john.doe@example.com');
cy.get('[data-cy="header_profile_language_select"]').click();
cy.get('[data-cy="header_profile_language_option_en-US"]').click();
```

---

## **Notes**

- The component reads `fullName` and `email` from the `useLinPulsarUserStore()` Pinia store — these values must be populated before the component is rendered (typically after OIDC authentication)
- The component has no fallback display when the user is not authenticated; the parent layout is responsible for rendering it only when a user session exists
- The template is excluded from v8 coverage (`<!-- v8 ignore start/stop -->`) as it contains only presentation logic
- **UI namespacing:** The local namespace `{uiNamespace}.header-profile` is derived from the prop, allowing each host application to style the component independently
- **Host coupling:** The language switcher expects the host to serve flag assets at `/icons/{locale}.svg` and to provide the `application.language.title` and `application.languages.{locale}` translation keys; the logout entry expects a `logoutPath` route and the `application.logout` translation keys. Reusing this component in another host requires these to be present.

---

## **Architecture**

The component follows a simple reactive read pattern:

1. **Props in:** Receives `uiNamespace` to build its design system namespace
2. **Store read:** Reads `fullName` and `email` from `useLinPulsarUserStore()` as computed properties
3. **UI props:** Resolves Quasar component props via `useUiDesign()` for `q-btn`, `q-item-section`, and `q-item-label`
4. **i18n read:** Reads the active locale and the list of available locales from the UI store (`useLinPulsarUiStore().i18n`); resolves the switcher title and the language names via the `application` scope
5. **Render:** Displays a `q-btn` with the user's name; on click, a `q-menu` shows the full profile info
6. **Language switch:** On selecting a language, calls the lin-pulsar-core `changeLocale` helper — which applies the locale to vue-i18n (updating the whole UI reactively), reflects it in the store, and persists it — then closes the profile menu. The currently active language is shown but disabled in the list.
7. **Extension point:** A `LinPulsarZoneRenderer` with zone `{uiNamespace}.header-profile.menu-items` allows plugins to inject additional menu items (e.g. settings)
8. **Logout:** The [LogoutMenuItem](./LogoutMenuItem.md) component closes the menu, asks for a confirmation and navigates to `logoutPath`, unless `hideLogout` is set

This architecture ensures:

- **Separation of concerns:** User data is handled by the user store, locale state by the UI store and the lin-pulsar-core i18n helpers, not the component
- **Reusability:** The component can be dropped into any layout that provides the correct `uiNamespace` and the required host resources
- **Reactivity:** Any update to the user store is automatically reflected without additional wiring
