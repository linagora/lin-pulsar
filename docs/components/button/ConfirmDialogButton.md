# **ConfirmDialogButton 🗑️**

The **ConfirmDialogButton** component provides a reusable action button opening the shared
`ConfirmationDialog`, then sending a configurable `DELETE`, `POST` or `PUT` HTTP request once the
user has confirmed.

The request URL and body are resolved from Nunjucks templates, so the whole action is driven by
configuration: no dedicated component is needed to expose a custom entity action guarded by a
confirmation, such as deleting the entity of a table row.

---

## **🎯 Purpose**

- Displays an action button opening the shared `ConfirmationDialog`
- Sends a configurable `DELETE`, `POST` or `PUT` request once the action is confirmed
- Resolves the request URL and body from Nunjucks templates rendered with the entity and its parent
- Can be disabled from an entity flag by passing a Nunjucks template as `disable`
- Emits an event with the API response after a successful request
- Can notify a hosting page after a request through `emitOnSubmit`, so it can react (e.g. reload
  its table)
- Can wait for the end of the job started by the request, through `waitForCompletion`, and notify the
  hosting page once it is complete through `emitOnCompletion`

---

## **⚙️ Props**

| Prop name           | Type                              | Default | Description                                                                                                                                                                      |
| ------------------- | --------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `url`               | `String`                          | —       | Request URL, defined as a Nunjucks template                                                                                                                                      |
| `method`            | `'DELETE' \| 'POST' \| 'PUT'`     | —       | HTTP method used to send the request                                                                                                                                             |
| `body`              | `Record<string, unknown>`         | `{}`    | JSON payload sent as the request body. Every nested string property is a Nunjucks template. Omitted when empty                                                                   |
| `bodyTypes`         | `LinPulsarValueTypes`             | —       | Types of the body values, by the path the template reads (e.g. `{ "entity.parentId": "Long" }`). See [Typed values](#typed-values)                                               |
| `entity`            | `Record<string, unknown> \| null` | —       | Entity associated with the current context, provided to the Nunjucks context. Injected by the hosting zone                                                                       |
| `parent`            | `Record<string, unknown> \| null` | —       | Parent of the entity (e.g. the application owning a role), provided to the Nunjucks context                                                                                      |
| `disable`           | `String \| Boolean`               | `false` | Disables the button, preventing the dialog from opening. A string is a Nunjucks template rendered with the entity and its parent, disabling the button when it renders to `true` |
| `instanceId`        | `String`                          | —       | Instance identifier, used as i18n scope fallback                                                                                                                                 |
| `emitOnSubmit`      | `String`                          | —       | When set, emits an event with this key on `uiEventSubject` after a successful request, with the response body as data                                                            |
| `waitForCompletion` | `ConfirmDialogButtonCompletion`   | —       | When set, waits after a successful request for the end of the job it started, by requesting a status URL (see [Waiting for the end of a job](#waiting-for-the-end-of-a-job))     |
| `emitOnCompletion`  | `String`                          | —       | With `waitForCompletion`, emits an event with this key on `uiEventSubject` once the job is complete, with the body of the last status response as data                           |
| `uiNamespace`       | `String`                          | —       | Base UI namespace used for design system customization                                                                                                                           |
| `i18nScope`         | `String`                          | —       | Identifier used to scope translations                                                                                                                                            |
| `acl`               | `AclRule`                         | —       | ACL rule deciding whether the component is displayed, evaluated with `entity` (see [ACL](../../acl.md)). No rule displays it                                                     |

### Templating

The `url`, every nested string property of `body` and a string `disable` are Nunjucks templates, rendered
with a context containing `entity` and `parent`:

```typescript
{
  url: '/roles/{{ entity.id }}',
  method: 'DELETE',
  disable: '{{ not entity.deletable }}',
}
```

When the button targets an entity owned by another one (e.g. a role of an application), the owner is
provided through the `parent` prop:

```typescript
{
  url: '/applications/{{ parent.id }}/roles/{{ entity.id }}/archive',
  method: 'PUT',
  body: {
    name: '{{ entity.name }}',
  },
}
```

The component works when `entity` is `null`: templates are then rendered with an empty entity.

#### Typed values

A body value is sent as the string its template renders to: `'{{ entity.parentId }}'` sends `"12"`. A value made of a
single lookup of a path typed in `bodyTypes` is converted to that type, following the rules of
[FormDialogButton](./FormDialogButton.md#typed-values):

```json
{
  "body": { "parentId": "{{ entity.parentId }}" },
  "bodyTypes": { "entity.parentId": "Long" }
}
```

sends `{ "parentId": 12 }`.

### Waiting for the end of a job

An action answered by `202 Accepted` only starts a job, such as a recomputation: `emitOnSubmit` fires
at once, before the job is done. `waitForCompletion` lets the button wait for its end before notifying
the hosting page through `emitOnCompletion`:

| Property   | Type     | Default  | Description                                                                                                                                                      |
| ---------- | -------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `url`      | `String` | —        | Status URL, requested with `GET`. Nunjucks template rendered with `entity`, `parent` and `response`, the body of the response to the request                     |
| `until`    | `String` | —        | Nunjucks template rendered with `entity`, `parent`, `response` and `status`, the body of the last status response: the job is complete when it renders to `true` |
| `interval` | `Number` | `2000`   | Delay between two status requests, in milliseconds                                                                                                               |
| `timeout`  | `Number` | `300000` | Time after which the button stops waiting, in milliseconds                                                                                                       |

```json
{
  "url": "/accounts/{{ entity.id }}/recompute-rights",
  "method": "POST",
  "waitForCompletion": {
    "url": "/accounts/{{ entity.id }}/recompute-rights",
    "until": "{{ not status.running }}"
  },
  "emitOnCompletion": "account-rights-recomputed"
}
```

- The status URL is requested at once after the request, then every `interval`, until `until` renders
  to `true`: `emitOnCompletion` (if any) is then published with the status body
- The dialog closes after the request, without waiting for the job
- The button stays disabled while it waits, so that a second confirmation cannot start a second wait
- A failed status request, such as a `502` during a deployment, is retried at the next `interval`: after three
  consecutive failed status requests, or when the `url` or `until` template cannot be rendered, the button stops
  waiting and shows a negative notification. When `timeout` expires, it stops waiting and shows a warning notification.
  `emitOnCompletion` is not published in these cases
- When the button is unmounted, for example when the user leaves the page, it stops waiting silently, even during a
  status request
- An `interval` or a `timeout` that is not a positive number, such as `0` or a string, falls back to its default. The
  status URL is requested once more after `timeout` has expired only if the previous request was sent before it; a
  status request that never answers is only stopped by the timeout of the HTTP client of the host
- Nothing is waited for when the request fails

---

## **📤 Events**

| Event       | Payload   | Description                                                                   |
| ----------- | --------- | ----------------------------------------------------------------------------- |
| `submitted` | `unknown` | Emitted with the response body returned by the API after a successful request |

---

## **🧩 Internal Behavior**

- The button opens the shared `ConfirmationDialog`; the entity properties are available as named
  parameters in the dialog title and content translations
- The button is disabled when `disable` is `true`, or when it is a Nunjucks template rendering to `true`
- On confirm, the `url` and `body` templates are rendered with a context containing `entity` and
  `parent`, and the request is sent with the configured method; an empty body is not sent
- On success: positive notification, `submitted` event with the API response, the `emitOnSubmit` key
  (if any) published on `uiEventSubject` with the response body
- With `waitForCompletion`, the status URL is then requested until the job is complete, and the
  `emitOnCompletion` key (if any) is published on `uiEventSubject` with the last status body (see
  [Waiting for the end of a job](#waiting-for-the-end-of-a-job))
- On failure: negative notification, nothing is emitted
- The dialog closes in both cases, without waiting for the job

---

## **🌍 Internationalization**

All keys are resolved under `${i18nScope}.ConfirmDialogButton`, the `i18nScope` prop falling back to
the `instanceId` prop. When neither is provided, the scope is `ConfirmDialogButton` alone:

| Key                                | Description                                                                  |
| ---------------------------------- | ---------------------------------------------------------------------------- |
| `title`                            | Label of the button                                                          |
| `ConfirmationDialog.title`         | Title of the confirmation dialog (entity properties interpolable)            |
| `ConfirmationDialog.content`       | Optional content of the confirmation dialog (entity properties interpolable) |
| `ConfirmationDialog.ButtonsCard.*` | Labels of the dialog buttons (`cancel`, `confirm`, `confirmLoading`)         |
| `submitSuccess`                    | Notification shown after a successful request                                |
| `submitError`                      | Notification shown when the request fails                                    |
| `completionError`                  | Notification shown when `waitForCompletion` stops on errors                  |
| `completionTimeout`                | Notification shown when the job is not complete before the `timeout`         |

---

## **🎨 UI Design**

Design keys are resolved under `${uiNamespace}.confirm-dialog-button`:

| Namespace                                                  | Type       | Description                                                         |
| ---------------------------------------------------------- | ---------- | ------------------------------------------------------------------- |
| `${uiNamespace}.confirm-dialog-button`                     | `q-btn`    | Action button (e.g. custom `icon`, `color`)                         |
| `${uiNamespace}.confirm-dialog-button.confirmation-dialog` | `q-dialog` | Confirmation dialog opened by the button (see `ConfirmationDialog`) |

---

## **🧩 Usage Examples**

### Through a zone configuration

The button is declared in the `zones` property of the module host configuration (see
[Generic Pages](../../generic-pages.md)). The hosting zone injects the row `entity`, along with
`instanceId`, `uiNamespace` and `i18nScope`:

```json
{
  "zone": "moduleRolesPage.row-actions",
  "plugin": "LinPulsar/ConfirmDialogButton",
  "props": {
    "url": "/roles/{{ entity.id }}",
    "method": "DELETE",
    "disable": "{{ not entity.deletable }}",
    "emitOnSubmit": "role-deleted"
  }
}
```

### Direct usage

```vue
<ConfirmDialogButton :entity="role" url="/roles/{{ entity.id }}" method="DELETE" disable="{{ not entity.deletable }}" ui-namespace="roles.list" i18n-scope="roles.list" @submitted="onRoleDeleted" />
```

---

## **✅ Advantages**

- **Standardized:** One consistent flow for confirmed entity actions
- **Composable:** Built on top of the shared `ConfirmationDialog`
- **Configurable:** URL, method, body and disabling rule are driven by configuration
- **Zone-ready:** Designed to be rendered through a zone with the row entity injected
