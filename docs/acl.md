# 🔐 Access Control Lists (ACL)

This document lists how the LinPulsar components and pages apply ACL rules, to show only the pages, zones and actions
the current user is allowed to use.

The rule format, the registration of the ACL functions, the ACL of the module root and of the zone entries, and the
redirection are provided by lin-pulsar-core: see the
[lin-pulsar-core ACL documentation](https://github.com/linagora/lin-pulsar-core/blob/main/docs/acl.md).

ACLs are evaluated by the front-end only: they hide what the user cannot use, while the backend still enforces the
rights.

---

## 1. Where a rule applies

| Level                     | Field                                                  | Decides                                         |
| ------------------------- | ------------------------------------------------------ | ----------------------------------------------- |
| Root of a module          | `acl` next to `instanceId`                             | Access to the pages and to the menu item        |
| Zone entry                | `acl` next to `zone` and `plugin`                      | Display of the entry, evaluated with the entity |
| Component without actions | `props.acl` (rule)                                     | Display of the component                        |
| Component with actions    | `props.acl` (rule, or rule per ACL type)               | Its actions, never its display                  |
| Generic page              | `options.acl` (rule, or rule per ACL type)             | Its actions, and the `view` of a details page   |
| Edition page              | `options.acl` (rule)                                   | Edition of the loaded entity                    |
| Form field                | `acl` of the attribute configuration (`formFields`...) | Display of the field                            |
| Link of a details card    | `linkAcl` of the field formatter                       | Link of the value                               |

The levels taking a rule only (component without actions, edition page, form field, link of a details card, `view` of
a details page, menu item) expect an array of strings. The configurations are not typed: any other value, such as the
object form of the ACL of the actions (`{ "default": [...] }`) or an array holding a number, refuses the element and
logs `[LinPulsar] Invalid ACL rule, an array of strings is expected`, like an unknown ACL function, instead of being
read as no rule or throwing while the element is rendered.

The ACL of the actions expects a rule, or an object whose values are rules. Any other value, such as a string
(`"acl": "canManageGroup"`) or an object holding a string, refuses every action of the component and logs
`[LinPulsar] Invalid ACL of the actions, a rule or an object of rules is expected`.

Each zone entry carries its own `acl`. The `actions` type of a component also hides the zones dedicated to its actions:
`header.actions` of `GenericDetailsPage`, `header-actions` of `GenericTreeCard` and the zones of the dropdowns of
`LifecyclePanel`. Otherwise, the rule of a component does not apply to the components rendered in its zones: the
`create`, `update` and `delete` types control the buttons of the component only, never its zones, such as its row
actions. A component of an item zone of `GenericSortableListCard` that edits its item through `listenToItemUpdate` is
therefore not hidden by `update`: the card refuses its change and renders it again with the value of the item, and its
zone entry needs the rule, written for the item, to hide it (see
[GenericSortableListCard](./components/card/GenericSortableListCard.md#local-item-updates)).

Some containers are not rendered when nothing is displayed in them: `LifecycleButtonsCard`, `LifecyclePanel`, a form
section of `GenericCreationPage`, the title section of `EntityDetailsCard` without title, the actions column of
`GenericEditableTableCard`, and the actions column of `GenericTablePage`, which also counts the see button of each row.
They only read the `acl` of the entries of their zones: a component that hides itself through its own `props.acl` still
counts, and leaves an empty container. To hide such a component, put its rule on its zone entry, next to `zone` and
`plugin`.

---

## 2. Components without actions

Every exposed component without actions accepts an `acl` rule, evaluated with its `entity` prop: the entity given by
the hosting zone, such as the entity of a details page, or an empty entity. When it is refused, the component renders
nothing.

- buttons: `ConfirmDialogButton`, `FormDialogButton`, `RedirectButton`, `MenuButton`, `DropdownButton`;
- cards: `InformationCard`, `EntityDetailsCard`, `ButtonsCard`, `LifecycleButtonsCard`, `LifecycleBannersCard`,
  `SupersetWidgetCard`, `AdvancedSearchCard`;
- `StatusBadge`, `EntityAvatar`, `EntityChip`, `ColorLegend`, `LinPulsarSmartFilter`;
- `EntityAttributeField` and the `EntityAttribute*Field` components;
- `GenericEntityTable`, `GenericTree`, `NavigationMenu`, `HeaderProfile`, `BlurLoader`.

The existing options are kept: the `disable` option of a button still disables it when it is displayed.

A details or edition page renders its zones before it loads its entity, and gives them an empty entity until then.
Neither the `acl` of a zone entry nor the `acl` of a component without actions waits for the load: a rule reading the
attributes of the entity is evaluated with the empty entity in the meantime. It can therefore display, for the time of
the load, a component that the loaded entity refuses, such as a `ConfirmDialogButton` whose `url` is then rendered
without the identifier of the entity. On a details page, put the buttons acting on the entity in the `header.actions`
zone, or in the `header-actions` zone of a section, both rendered once the entity is loaded. Elsewhere, write their rule
so that it refuses an entity without identifier.

Particular cases:

- **`EntityLink`:** a refused rule removes the link only: the label is rendered as plain text, like an unresolved link.
- **Fields:** a field is also hidden when the `acl` of its attribute configuration (`definition.acl`) is refused, so
  that a form configuration can restrict a field. A hidden field renders nothing and loads nothing, but its value
  stays in the entity of the form, and it keeps it consistent: a hidden `EntityAttributeDynamicListField` or
  `EntityAttributeTreeField` still drops its selection when its route changes, and loads its options once displayed.
  A hidden `EntityAttributeGroupedDynamicListField` keeps the lists of its items, hidden too, so that each one does
  the same, and has no validation rule. With `itemsRoute`, it empties its value when that route changes, and loads its
  items once displayed.
  A hidden field only drops a value made invalid, it never introduces one: a hidden `EntityAttributeListField` writes
  its `defaultValue` once displayed, the creation form of `GenericSortableListCard` is not pre-filled with the
  `defaultValue` of a hidden field, and the attribute of a hidden `EntityAttributeTextListField` or
  `EntityAttributeCheckboxListField` is not initialized, neither to an empty list nor to its `defaultValue`.
  `FormDialog` hides the container of a hidden field, and `GenericCreationPage` and `GenericEditionPage` hide a form
  section whose fields are all hidden, unless a zone of the section of `GenericCreationPage` has an entry allowed for
  the entity: the field components stay instantiated. In `AdvancedSearchCard`, a filter is a field of the filters: a
  hidden filter is not rendered, and its value is left out of the emitted filters, so that it does not filter the
  results without being displayed. A card refused by its own `acl` leaves out the filters of all its fields.
- **`NavigationMenu`:** each item is hidden when its own `acl` is refused, evaluated without entity.
  `createModulePageLifecycle` copies the `acl` of the module into its menu item.
- **`SupersetWidgetCard`:** a hidden card does not mount its dashboard, nor request a guest token.
- `ConfirmationDialog` and `FormDialog` take no rule: they are opened by the buttons, which carry the rule.
- `BaseLayout` takes no rule: it is the shell of the application, always displayed, and its `NavigationMenu` hides
  each item refused by its own `acl`.

```json
{
  "plugin": "LinPulsar/EntityLink",
  "props": {
    "to": "/applications/{{ entity.applicationId }}",
    "acl": ["canSeeApplication", "{{ entity.applicationId }}"]
  }
}
```

---

## 3. Components and pages with actions

Their `acl` is either a rule applied to all their actions, or an object whose keys are their ACL types, with an
optional `default` rule for the types without key (see the lin-pulsar-core documentation). An action is displayed only
when its existing option allows it **and** its ACL is allowed.

A details page renders the components of its zones before it loads its entity, and gives them an empty entity in the
meantime. `GenericDetailsPage`, `GenericEditableTableCard`, `GenericSortableListCard`, `GenericTreeCard` and
`EntityProfilePanel` refuse their actions until their entity is loaded: evaluated with an empty entity, a rule reading
its attributes could display an action that the loaded entity refuses. The three cards configured without `entity` do
not wait.

| Component                            | ACL types                            | Controlled elements                                                                                                                                                                                                              |
| ------------------------------------ | ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GenericTablePage` (`options.acl`)   | `create`, `see`                      | Create button (`enableActions` and `creationPagePath`), see button of each row (`enableSeeButton`), evaluated with the row; the actions column is left out when no loaded row has an action, unless every row has its see button |
| `GenericDetailsPage` (`options.acl`) | `view` (explicit), `edit`, `actions` | Display of the loaded entity, edit button (`editPath`), components of the `header.actions` zone; the actions wait for the entity to be loaded                                                                                    |
| `GenericEditableTableCard`           | `create`, `update`, `delete`         | Add button, edit and delete buttons of the rows (`readOnly`, `endpoints`); the actions column is not appended when no row action is left                                                                                         |
| `GenericSortableListCard`            | `create`, `update`, `delete`         | Add button, edit buttons and reordering, delete buttons; the save button needs `update` or `delete`                                                                                                                              |
| `GenericTreeCard`                    | `actions`                            | Header actions (`enableActions`), including the `header-actions` zone                                                                                                                                                            |
| `EntityProfilePanel`                 | `update`, `avatar`                   | Edit button (`updateEndpoint`), avatar menu (`importOptions.enabled`)                                                                                                                                                            |
| `LifecyclePanel`                     | `actions`                            | Lifecycle actions of the dropdowns, of the banners and of the zones of the dropdowns; the banners, info texts and status stay displayed                                                                                          |

```json
{
  "zone": "moduleGroupDetailsPage.content.after",
  "plugin": "LinPulsar/GenericEditableTableCard",
  "acl": ["canSeeGroup", "{{ entity.id }}"],
  "props": {
    "acl": {
      "default": ["canManageGroup", "{{ entity.id }}"],
      "delete": ["hasGlobalRole", "GROUPS_ADMIN"]
    }
  }
}
```

The ACL of a component never hides the component itself, and the back button of `GenericDetailsPage` stays displayed.

---

## 4. Details and edition pages redirection

`GenericDetailsPage` reads its `view` rule from an explicit `view` key only: the array form and `default` never apply
to it. When the API answers `404` or `403` while loading the entity, or when the `view` rule is refused for the loaded
entity, the page displays and notifies `[INSTANCE_ID].notFoundOrAccessDenied` and replaces itself with the landing route
of the user (`resolveRedirect()` of lin-pulsar-core). When the landing route is the page itself, the page stays and keeps
displaying the message.
See [GenericDetailsPage](./pages/GenericDetailsPage.md#access-control).

`GenericEditionPage` takes a rule in `options.acl`, deciding whether the loaded entity can be edited. When it is
refused, the page displays and notifies `[INSTANCE_ID].editionDenied` (default label in the `LinPulsar/EditionPageI18n`
remote) instead of its form, and replaces itself with its `parentPath`, rendered with the loaded entity: a user who cannot edit an entity can usually
see it, and the parent page applies its own ACL.
When the API answers `404` or `403`, the page denies the access as `GenericDetailsPage` does: it displays and notifies
`[INSTANCE_ID].notFoundOrAccessDenied` and replaces itself with the landing route of the user, its `parentPath` being
possibly rendered from the entity it could not load.
See [GenericEditionPage](./pages/GenericEditionPage.md#entity-loading).

`GenericCreationPage` and `GenericImportPage` load no entity: the `acl` of the root of their module, evaluated by the
route guard, decides their access, and they take no `options.acl`.
