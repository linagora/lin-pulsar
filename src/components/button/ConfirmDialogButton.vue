<!--
  Copyright (C) 2026 Linagora

  This program is free software: you can redistribute it and/or modify it under the terms of the GNU Affero General
  Public License as published by the Free Software Foundation, either version 3 of the License, or (at your option)
  any later version, provided you comply with the Additional Terms applicable for LinOpenFactory software by
  LINAGORA pursuant to Section 7 of the GNU Affero General Public License, subsections (b), (c), and (e), pursuant to
  which these Appropriate Legal Notices must notably (i) retain the display of the "LinOpenFactory™" trademark/logo at the top
  of the interface window, the display of the “You are using the Open Source and free version of LinOpenFactory™, powered by
  Linagora © 2009–2026. Contribute to LinOpenFactory R&D by subscribing to an Enterprise offer!” infobox and in the e-mails
  sent with the Program, notice appended to any type of outbound messages (e.g. e-mail and meeting requests) as well
  as in the LinOpenFactory user interface, (ii) retain all hypertext links between LinOpenFactory
  and https://linid.org/, as well as between LINAGORA and LINAGORA.com, and (iii) refrain from infringing LINAGORA
  intellectual property rights over its trademarks and commercial brands. Other Additional Terms apply, see
  <http://www.linagora.com/licenses/> for more details.

  This program is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY; without even the implied
  warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the GNU Affero General Public License for more
  details.

  You should have received a copy of the GNU Affero General Public License and its applicable Additional Terms for
  LinOpenFactory along with this program. If not, see <http://www.gnu.org/licenses/> for the GNU Affero
  General Public License version 3 and <http://www.linagora.com/licenses/> for the Additional Terms applicable to the
  LinOpenFactory software.
-->

<template>
  <!-- v8 ignore start -->
  <q-btn
    v-if="isAllowedByAcl"
    v-bind="uiProps.button"
    :label="t('title')"
    :disable="isDisabled"
    class="confirm-dialog-button"
    data-cy="confirm-dialog-button"
    @click="openDialog"
  />
  <!-- v8 ignore stop -->
</template>

<script setup lang="ts">
import type { LinPulsarQBtnProps } from '@linagora/lin-pulsar-core';
import {
  getHttpClient,
  uiEventSubject,
  useNotify,
  useNunjucks,
  useScopedI18n,
  useUiDesign,
} from '@linagora/lin-pulsar-core';
import { computed, onBeforeUnmount, ref } from 'vue';
import type {
  ConfirmDialogButtonOutputs,
  ConfirmDialogButtonProps,
} from '../../types/confirmDialogButton';
import { DialogKey } from '../../types/dialog';
import { useDisplayAcl } from '../../composables/useDisplayAcl';

const props = withDefaults(defineProps<ConfirmDialogButtonProps>(), {
  body: () => ({}),
  disable: false,
});

/** Whether the component is displayed, according to its ACL rule evaluated with its entity. */
const isAllowedByAcl = useDisplayAcl(
  () => props.acl,
  () => props.entity
);

const emit = defineEmits<ConfirmDialogButtonOutputs>();

/** Default delay between two status requests of `waitForCompletion`, in milliseconds. */
const DEFAULT_COMPLETION_INTERVAL = 2000;

/** Default time after which `waitForCompletion` stops waiting, in milliseconds. */
const DEFAULT_COMPLETION_TIMEOUT = 300000;

/** Number of consecutive failed status requests after which `waitForCompletion` stops waiting. */
const MAX_COMPLETION_FAILURES = 3;

/** Whether the component is unmounted: a job still waited for is no longer polled. */
let isUnmounted = false;

/** Whether the button waits for the end of the job started by its request: it stays disabled meanwhile. */
const isWaiting = ref(false);

onBeforeUnmount(() => {
  isUnmounted = true;
});

const localI18nScope = computed(() => {
  const prefix = props.i18nScope || props.instanceId;
  return prefix ? `${prefix}.ConfirmDialogButton` : 'ConfirmDialogButton';
});
const localUiNamespace = computed(
  () => `${props.uiNamespace}.confirm-dialog-button`
);

const { t, translateOrDefault } = useScopedI18n(localI18nScope.value);
const { Notify } = useNotify();
const { render, renderString } = useNunjucks();
const { ui } = useUiDesign();

const uiProps = computed(() => ({
  button: ui<LinPulsarQBtnProps>(localUiNamespace.value, 'q-btn'),
}));

/** Nunjucks context shared by the `url`, `body` and `disable` templates. */
const templateContext = computed(() => ({
  entity: props.entity ?? {},
  parent: props.parent ?? {},
}));

/**
 * Whether the button is disabled: directly when `disable` is a boolean, or when it is a Nunjucks
 * template rendering to `true` with the template context.
 */
const isDisabled = computed(
  () =>
    isWaiting.value ||
    (typeof props.disable === 'string'
      ? renderString(props.disable, templateContext.value).trim() === 'true'
      : props.disable)
);

/**
 * Opens the shared confirmation dialog. The entity properties are available as named parameters in
 * the dialog title and content translations.
 */
function openDialog(): void {
  uiEventSubject.next({
    key: DialogKey.Confirmation,
    data: {
      type: 'open',
      title: t('ConfirmationDialog.title', props.entity ?? {}),
      content: translateOrDefault(
        '',
        'ConfirmationDialog.content',
        props.entity ?? {}
      ),
      uiNamespace: localUiNamespace.value,
      i18nScope: `${localI18nScope.value}.ConfirmationDialog`,
      onConfirm: submit,
    },
  });
}

/**
 * Sends the configured request once the user has confirmed, with the URL and body rendered as
 * Nunjucks templates, the body values being converted to their `bodyTypes`, then notifies the user,
 * emits the `submitted` event with the response body
 * returned by the API, publishes `emitOnSubmit` if configured, and starts waiting for the end of the job when
 * `waitForCompletion` is configured, without waiting for it. On failure, notifies the user and emits nothing. The
 * dialog closes either way.
 * @returns A promise that resolves when the submission handling is complete.
 */
async function submit(): Promise<void> {
  const requestBody = render(
    props.body,
    templateContext.value,
    props.bodyTypes
  );
  let data: unknown;

  try {
    const response = await getHttpClient().request({
      method: props.method,
      url: renderString(props.url, templateContext.value),
      data: Object.keys(requestBody).length > 0 ? requestBody : undefined,
    });
    data = response.data;

    Notify({ type: 'positive', message: t('submitSuccess') });
    emit('submitted', data);

    if (props.emitOnSubmit) {
      uiEventSubject.next({ key: props.emitOnSubmit, data });
    }
  } catch {
    Notify({ type: 'negative', message: t('submitError') });
    return;
  }

  // Not awaited: the dialog closes without waiting for the end of the job
  void awaitCompletion(data);
}

/**
 * Gives a delay of `waitForCompletion` read from the configuration, or its default when it is not a positive number.
 * @param value - The configured delay, in milliseconds.
 * @param defaultValue - The default delay, in milliseconds.
 * @returns The delay to use, in milliseconds.
 */
function positiveDelay(value: unknown, defaultValue: number): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
    ? value
    : defaultValue;
}

/**
 * Waits for the end of the job started by the request when `waitForCompletion` is configured: requests the rendered
 * status URL at once, then every `interval`, until the `until` template renders to `true`, then publishes
 * `emitOnCompletion` if configured. The button stays disabled meanwhile. Notifies the user and stops when a template
 * cannot be rendered, after three consecutive failed status requests, or when `timeout` expires, and stops silently
 * once the component is unmounted.
 * @param response - The body of the response to the request, given to the templates as `response`.
 * @returns A promise that resolves when the waiting ends.
 */
async function awaitCompletion(response: unknown): Promise<void> {
  const completion = props.waitForCompletion;
  if (!completion) {
    return;
  }

  isWaiting.value = true;

  try {
    const context = { ...templateContext.value, response };
    const url = renderString(completion.url, context);
    const interval = positiveDelay(
      completion.interval,
      DEFAULT_COMPLETION_INTERVAL
    );
    const deadline =
      Date.now() +
      positiveDelay(completion.timeout, DEFAULT_COMPLETION_TIMEOUT);
    let failures = 0;

    while (!isUnmounted) {
      let status: unknown;
      try {
        ({ data: status } = await getHttpClient().request({
          method: 'GET',
          url,
        }));
        failures = 0;
      } catch (error) {
        // A transient error, such as a 502 during a deployment, does not end a long wait
        failures += 1;
        if (failures >= MAX_COMPLETION_FAILURES) {
          throw error;
        }
      }

      // A component unmounted during the request stops silently, as before it
      if (isUnmounted) {
        return;
      }

      if (
        failures === 0 &&
        renderString(completion.until, { ...context, status }).trim() === 'true'
      ) {
        if (props.emitOnCompletion) {
          uiEventSubject.next({ key: props.emitOnCompletion, data: status });
        }
        return;
      }

      if (Date.now() >= deadline) {
        Notify({ type: 'warning', message: t('completionTimeout') });
        return;
      }

      await new Promise((resolve) => setTimeout(resolve, interval));
    }
  } catch {
    if (!isUnmounted) {
      Notify({ type: 'negative', message: t('completionError') });
    }
  } finally {
    isWaiting.value = false;
  }
}
</script>

<style scoped></style>
