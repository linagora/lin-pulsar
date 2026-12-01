/*
 * Copyright (C) 2026 Linagora
 *
 * This program is free software: you can redistribute it and/or modify it under the terms of the GNU Affero General
 * Public License as published by the Free Software Foundation, either version 3 of the License, or (at your option)
 * any later version, provided you comply with the Additional Terms applicable for LinOpenFactory software by
 * LINAGORA pursuant to Section 7 of the GNU Affero General Public License, subsections (b), (c), and (e), pursuant to
 * which these Appropriate Legal Notices must notably (i) retain the display of the "LinOpenFactory™" trademark/logo at the top
 * of the interface window, the display of the “You are using the Open Source and free version of LinOpenFactory™, powered by
 * Linagora © 2009–2026. Contribute to LinOpenFactory R&D by subscribing to an Enterprise offer!” infobox and in the e-mails
 * sent with the Program, notice appended to any type of outbound messages (e.g. e-mail and meeting requests) as well
 * as in the LinOpenFactory user interface, (ii) retain all hypertext links between LinOpenFactory
 * and https://linid.org/, as well as between LINAGORA and LINAGORA.com, and (iii) refrain from infringing LINAGORA
 * intellectual property rights over its trademarks and commercial brands. Other Additional Terms apply, see
 * <http://www.linagora.com/licenses/> for more details.
 *
 * This program is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY; without even the implied
 * warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the GNU Affero General Public License for more
 * details.
 *
 * You should have received a copy of the GNU Affero General Public License and its applicable Additional Terms for
 * LinOpenFactory along with this program. If not, see <http://www.gnu.org/licenses/> for the GNU Affero
 * General Public License version 3 and <http://www.linagora.com/licenses/> for the Additional Terms applicable to the
 * LinOpenFactory software.
 */

import { uiEventSubject } from '@linagora/lin-pulsar-core';
import { shallowMount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ConfirmDialogButton from '../../../../src/components/button/ConfirmDialogButton.vue';

const mockNotify = vi.fn();
const mockRequest = vi.fn(() => Promise.resolve({ data: {} }));
const mockT = vi.fn((key) => key);
const mockTranslateOrDefault = vi.fn((defaultValue) => defaultValue);

const mockIsAllowed = vi.fn((acl) => !acl?.includes('refused'));

const mockRenderTypes = vi.fn();

vi.mock('@linagora/lin-pulsar-core', () => ({
  useLinPulsarAcl: () => ({ isAllowed: mockIsAllowed }),
  getHttpClient: () => ({
    request: mockRequest,
  }),
  useScopedI18n: () => ({
    t: mockT,
    translateOrDefault: mockTranslateOrDefault,
  }),
  useNotify: () => ({
    Notify: mockNotify,
  }),
  useUiDesign: () => ({ ui: () => ({}) }),
  useNunjucks: () => {
    function renderString(value, context) {
      if (value.includes('{{ broken')) {
        throw new Error('Template render error');
      }
      return value
        .replace(/\{\{ not (\w+)\.(\w+) \}\}/g, (_, root, key) =>
          String(!context[root]?.[key])
        )
        .replace(
          /\{\{ (\w+)\.(\w+) \}\}/g,
          (_, root, key) => context[root]?.[key] ?? ''
        );
    }
    function render(value, context) {
      if (typeof value === 'string') {
        return renderString(value, context);
      }
      if (value !== null && typeof value === 'object') {
        return Object.fromEntries(
          Object.entries(value).map(([k, v]) => [k, render(v, context)])
        );
      }
      return value;
    }
    return {
      renderString,
      render: (value, context, types) => {
        mockRenderTypes(types);
        return render(value, context);
      },
    };
  },
  uiEventSubject: {
    next: vi.fn(),
  },
}));

describe('Test component: ConfirmDialogButton', () => {
  let wrapper;

  const defaultProps = {
    uiNamespace: 'test-namespace',
    i18nScope: 'test-scope',
    instanceId: 'test-instance',
    entity: { id: '123', name: 'entity name', deletable: true },
    url: '/roles/{{ entity.id }}',
    method: 'DELETE',
  };

  /**
   * Mounts the component with the default props merged with the given overrides.
   * @param props - Props overriding the default ones.
   * @returns The mounted wrapper.
   */
  function mountComponent(props = {}) {
    return shallowMount(ConfirmDialogButton, {
      props: { ...defaultProps, ...props },
    });
  }

  beforeEach(() => {
    vi.clearAllMocks();
    wrapper = mountComponent();
  });

  describe('Test computed: localI18nScope', () => {
    it('should append .ConfirmDialogButton to the provided i18nScope', () => {
      expect(wrapper.vm.localI18nScope).toBe('test-scope.ConfirmDialogButton');
    });

    it('should fall back to the instanceId when no i18nScope is provided', () => {
      wrapper = mountComponent({ i18nScope: undefined });

      expect(wrapper.vm.localI18nScope).toBe(
        'test-instance.ConfirmDialogButton'
      );
    });

    it('should use the component name alone when neither i18nScope nor instanceId is provided', () => {
      wrapper = mountComponent({ i18nScope: undefined, instanceId: undefined });

      expect(wrapper.vm.localI18nScope).toBe('ConfirmDialogButton');
    });
  });

  describe('Test computed: localUiNamespace', () => {
    it('should append .confirm-dialog-button to the provided uiNamespace', () => {
      expect(wrapper.vm.localUiNamespace).toBe(
        'test-namespace.confirm-dialog-button'
      );
    });
  });

  describe('Test computed: isDisabled', () => {
    it('should be enabled by default', () => {
      expect(wrapper.vm.isDisabled).toBe(false);
    });

    it('should be disabled when disable is true', () => {
      wrapper = mountComponent({ disable: true });

      expect(wrapper.vm.isDisabled).toBe(true);
    });

    it('should be disabled when the disable template renders to true', () => {
      wrapper = mountComponent({
        entity: { id: '123', deletable: false },
        disable: '{{ not entity.deletable }}',
      });

      expect(wrapper.vm.isDisabled).toBe(true);
    });

    it('should be enabled when the disable template renders to false', () => {
      wrapper = mountComponent({ disable: '{{ not entity.deletable }}' });

      expect(wrapper.vm.isDisabled).toBe(false);
    });
  });

  describe('Test function: openDialog', () => {
    it('should open the confirmation dialog with the entity interpolated in the texts', () => {
      wrapper.vm.openDialog();

      expect(uiEventSubject.next).toHaveBeenCalledWith({
        key: 'confirmation',
        data: {
          type: 'open',
          title: 'ConfirmationDialog.title',
          content: '',
          uiNamespace: 'test-namespace.confirm-dialog-button',
          i18nScope: 'test-scope.ConfirmDialogButton.ConfirmationDialog',
          onConfirm: wrapper.vm.submit,
        },
      });
      expect(mockT).toHaveBeenCalledWith(
        'ConfirmationDialog.title',
        defaultProps.entity
      );
      expect(mockTranslateOrDefault).toHaveBeenCalledWith(
        '',
        'ConfirmationDialog.content',
        defaultProps.entity
      );
    });

    it('should interpolate the dialog texts with an empty object when the entity is null', () => {
      wrapper = mountComponent({ entity: null });

      wrapper.vm.openDialog();

      expect(mockT).toHaveBeenCalledWith('ConfirmationDialog.title', {});
      expect(mockTranslateOrDefault).toHaveBeenCalledWith(
        '',
        'ConfirmationDialog.content',
        {}
      );
    });
  });

  describe('Test function: submit', () => {
    it('should send a DELETE request without body to the rendered url, notify and emit submitted', async () => {
      const response = { id: '123' };
      mockRequest.mockImplementationOnce(() =>
        Promise.resolve({ data: response })
      );

      await wrapper.vm.submit();

      expect(mockRequest).toHaveBeenCalledWith({
        method: 'DELETE',
        url: '/roles/123',
        data: undefined,
      });
      expect(mockNotify).toHaveBeenCalledWith({
        type: 'positive',
        message: 'submitSuccess',
      });
      expect(wrapper.emitted('submitted')).toEqual([[response]]);
    });

    it('should render the body with the body types', async () => {
      const bodyTypes = { 'entity.parentId': 'Long' };
      wrapper = mountComponent({
        method: 'PUT',
        body: { parentId: '{{ entity.parentId }}' },
        bodyTypes,
      });

      await wrapper.vm.submit();

      expect(mockRenderTypes).toHaveBeenCalledWith(bodyTypes);
    });

    it('should send the rendered body with the configured method', async () => {
      wrapper = mountComponent({
        parent: { id: 'app-1' },
        url: '/applications/{{ parent.id }}/roles/{{ entity.id }}/archive',
        method: 'PUT',
        body: {
          name: '{{ entity.name }}',
          nested: { applicationId: '{{ parent.id }}' },
        },
      });

      await wrapper.vm.submit();

      expect(mockRequest).toHaveBeenCalledWith({
        method: 'PUT',
        url: '/applications/app-1/roles/123/archive',
        data: {
          name: 'entity name',
          nested: { applicationId: 'app-1' },
        },
      });
    });

    it('should render the templates with empty objects when the entity is null', async () => {
      wrapper = mountComponent({
        entity: null,
        method: 'POST',
        body: { name: '{{ entity.name }}' },
      });

      await wrapper.vm.submit();

      expect(mockRequest).toHaveBeenCalledWith({
        method: 'POST',
        url: '/roles/',
        data: { name: '' },
      });
    });

    it('should notify without emitting nor throwing on request error', async () => {
      mockRequest.mockImplementationOnce(() =>
        Promise.reject(new Error('submit failed'))
      );

      await expect(wrapper.vm.submit()).resolves.toBeUndefined();

      expect(mockNotify).toHaveBeenCalledWith({
        type: 'negative',
        message: 'submitError',
      });
      expect(wrapper.emitted('submitted')).toBeUndefined();
    });

    it('should not emit any event on uiEventSubject when emitOnSubmit is not configured', async () => {
      await wrapper.vm.submit();

      expect(uiEventSubject.next).not.toHaveBeenCalled();
    });

    it('should emit the configured event on uiEventSubject after a successful request', async () => {
      const response = { id: '123' };
      mockRequest.mockImplementationOnce(() =>
        Promise.resolve({ data: response })
      );
      wrapper = mountComponent({ emitOnSubmit: 'role-deleted' });

      await wrapper.vm.submit();

      expect(uiEventSubject.next).toHaveBeenCalledWith({
        key: 'role-deleted',
        data: response,
      });
    });

    it('should not emit any event on uiEventSubject when the request fails', async () => {
      wrapper = mountComponent({ emitOnSubmit: 'role-deleted' });
      mockRequest.mockImplementationOnce(() =>
        Promise.reject(new Error('submit failed'))
      );

      await wrapper.vm.submit();

      expect(uiEventSubject.next).not.toHaveBeenCalled();
    });
  });

  describe('Test function: awaitCompletion', () => {
    const waitForCompletion = {
      url: '/jobs/{{ entity.id }}/{{ response.jobId }}',
      until: '{{ not status.running }}',
      interval: 1000,
      timeout: 5000,
    };

    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
      // Restores the default answer, replaced by the persistent answers of these tests
      mockRequest.mockReset();
      mockRequest.mockImplementation(() => Promise.resolve({ data: {} }));
    });

    it('should poll the rendered status url until the job is complete, then emit emitOnCompletion', async () => {
      mockRequest
        .mockResolvedValueOnce({ data: { jobId: 'job-1' } })
        .mockResolvedValueOnce({ data: { running: true } })
        .mockResolvedValueOnce({ data: { running: false } });
      wrapper = mountComponent({
        waitForCompletion,
        emitOnCompletion: 'job-completed',
      });

      await wrapper.vm.submit();
      await vi.advanceTimersByTimeAsync(0);

      expect(mockRequest).toHaveBeenNthCalledWith(2, {
        method: 'GET',
        url: '/jobs/123/job-1',
      });
      expect(uiEventSubject.next).not.toHaveBeenCalledWith(
        expect.objectContaining({ key: 'job-completed' })
      );

      await vi.advanceTimersByTimeAsync(1000);

      expect(mockRequest).toHaveBeenCalledTimes(3);
      expect(uiEventSubject.next).toHaveBeenCalledWith({
        key: 'job-completed',
        data: { running: false },
      });
    });

    it('should resolve submit before the job is complete, so that the dialog closes', async () => {
      mockRequest
        .mockResolvedValueOnce({ data: {} })
        .mockResolvedValue({ data: { running: true } });
      wrapper = mountComponent({ waitForCompletion });

      await expect(wrapper.vm.submit()).resolves.toBeUndefined();
    });

    it('should emit emitOnSubmit at once and emitOnCompletion once the job is complete', async () => {
      mockRequest
        .mockResolvedValueOnce({ data: {} })
        .mockResolvedValueOnce({ data: { running: false } });
      wrapper = mountComponent({
        waitForCompletion,
        emitOnSubmit: 'job-started',
        emitOnCompletion: 'job-completed',
      });

      await wrapper.vm.submit();
      await vi.advanceTimersByTimeAsync(0);

      expect(uiEventSubject.next).toHaveBeenNthCalledWith(1, {
        key: 'job-started',
        data: {},
      });
      expect(uiEventSubject.next).toHaveBeenNthCalledWith(2, {
        key: 'job-completed',
        data: { running: false },
      });
    });

    it('should stop polling and notify when the job is not complete before the timeout', async () => {
      mockRequest
        .mockResolvedValueOnce({ data: {} })
        .mockResolvedValue({ data: { running: true } });
      wrapper = mountComponent({
        waitForCompletion,
        emitOnCompletion: 'job-completed',
      });

      await wrapper.vm.submit();
      await vi.advanceTimersByTimeAsync(10000);

      // One status request at once, then one per second until the 5 s timeout
      expect(mockRequest).toHaveBeenCalledTimes(7);
      expect(mockNotify).toHaveBeenLastCalledWith({
        type: 'warning',
        message: 'completionTimeout',
      });
      expect(uiEventSubject.next).not.toHaveBeenCalled();
    });

    it('should keep polling after up to two consecutive failed status requests', async () => {
      mockRequest
        .mockResolvedValueOnce({ data: {} })
        .mockRejectedValueOnce(new Error('status error'))
        .mockRejectedValueOnce(new Error('status error'))
        .mockResolvedValueOnce({ data: { running: true } })
        .mockRejectedValueOnce(new Error('status error'))
        .mockResolvedValueOnce({ data: { running: false } });
      wrapper = mountComponent({
        waitForCompletion,
        emitOnCompletion: 'job-completed',
      });

      await wrapper.vm.submit();
      await vi.advanceTimersByTimeAsync(4000);

      expect(mockRequest).toHaveBeenCalledTimes(6);
      expect(mockNotify).not.toHaveBeenCalledWith(
        expect.objectContaining({ message: 'completionError' })
      );
      expect(uiEventSubject.next).toHaveBeenCalledWith({
        key: 'job-completed',
        data: { running: false },
      });
    });

    it('should stop polling and notify after three consecutive failed status requests', async () => {
      mockRequest
        .mockResolvedValueOnce({ data: {} })
        .mockRejectedValue(new Error('status error'));
      wrapper = mountComponent({
        waitForCompletion,
        emitOnCompletion: 'job-completed',
      });

      await wrapper.vm.submit();
      await vi.advanceTimersByTimeAsync(5000);

      expect(mockRequest).toHaveBeenCalledTimes(4);
      expect(mockNotify).toHaveBeenLastCalledWith({
        type: 'negative',
        message: 'completionError',
      });
      expect(uiEventSubject.next).not.toHaveBeenCalled();
      expect(wrapper.vm.isDisabled).toBe(false);
    });

    it('should notify without polling when the status url cannot be rendered', async () => {
      mockRequest.mockResolvedValueOnce({ data: {} });
      wrapper = mountComponent({
        waitForCompletion: { ...waitForCompletion, url: '{{ broken' },
        emitOnCompletion: 'job-completed',
      });

      await wrapper.vm.submit();
      await vi.advanceTimersByTimeAsync(5000);

      expect(mockRequest).toHaveBeenCalledTimes(1);
      expect(mockNotify).toHaveBeenLastCalledWith({
        type: 'negative',
        message: 'completionError',
      });
      expect(wrapper.vm.isDisabled).toBe(false);
    });

    it('should disable the button while waiting, and enable it again once the job is complete', async () => {
      mockRequest
        .mockResolvedValueOnce({ data: {} })
        .mockResolvedValueOnce({ data: { running: true } })
        .mockResolvedValueOnce({ data: { running: false } });
      wrapper = mountComponent({ waitForCompletion });

      await wrapper.vm.submit();
      await vi.advanceTimersByTimeAsync(0);

      expect(wrapper.vm.isDisabled).toBe(true);

      await vi.advanceTimersByTimeAsync(1000);

      expect(wrapper.vm.isDisabled).toBe(false);
    });

    it.each([
      ['zero', 0],
      ['negative', -1000],
      ['a string', '1000'],
    ])(
      'should poll every 2 s by default when interval is %s',
      async (_, interval) => {
        mockRequest
          .mockResolvedValueOnce({ data: {} })
          .mockResolvedValue({ data: { running: true } });
        wrapper = mountComponent({
          waitForCompletion: { ...waitForCompletion, interval },
        });

        await wrapper.vm.submit();
        await vi.advanceTimersByTimeAsync(1999);

        expect(mockRequest).toHaveBeenCalledTimes(2);

        await vi.advanceTimersByTimeAsync(1);

        expect(mockRequest).toHaveBeenCalledTimes(3);
      }
    );

    it.each([
      ['zero', 0],
      ['negative', -1],
      ['a string', '1800000'],
    ])(
      'should wait 5 min by default when timeout is %s',
      async (_, timeout) => {
        mockRequest
          .mockResolvedValueOnce({ data: {} })
          .mockResolvedValue({ data: { running: true } });
        wrapper = mountComponent({
          waitForCompletion: { ...waitForCompletion, timeout },
        });

        await wrapper.vm.submit();
        await vi.advanceTimersByTimeAsync(299999);

        expect(mockNotify).not.toHaveBeenCalledWith(
          expect.objectContaining({ message: 'completionTimeout' })
        );

        await vi.advanceTimersByTimeAsync(1);

        expect(mockNotify).toHaveBeenLastCalledWith({
          type: 'warning',
          message: 'completionTimeout',
        });
      }
    );

    it('should stop polling once the component is unmounted', async () => {
      mockRequest
        .mockResolvedValueOnce({ data: {} })
        .mockResolvedValue({ data: { running: true } });
      wrapper = mountComponent({ waitForCompletion });

      await wrapper.vm.submit();
      await vi.advanceTimersByTimeAsync(0);
      wrapper.unmount();
      await vi.advanceTimersByTimeAsync(5000);

      expect(mockRequest).toHaveBeenCalledTimes(2);
    });

    it('should stop silently when the component is unmounted during a status request', async () => {
      let answerStatus;
      mockRequest.mockResolvedValueOnce({ data: {} }).mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            answerStatus = resolve;
          })
      );
      wrapper = mountComponent({
        waitForCompletion,
        emitOnCompletion: 'job-completed',
      });

      await wrapper.vm.submit();
      await vi.advanceTimersByTimeAsync(0);
      mockNotify.mockClear();
      wrapper.unmount();
      answerStatus({ data: { running: false } });
      await vi.advanceTimersByTimeAsync(5000);

      expect(mockRequest).toHaveBeenCalledTimes(2);
      expect(uiEventSubject.next).not.toHaveBeenCalled();
      expect(mockNotify).not.toHaveBeenCalled();
    });

    it('should poll every 2 s for 5 min by default', async () => {
      mockRequest
        .mockResolvedValueOnce({ data: {} })
        .mockResolvedValue({ data: { running: true } });
      wrapper = mountComponent({
        waitForCompletion: {
          url: waitForCompletion.url,
          until: waitForCompletion.until,
        },
      });

      await wrapper.vm.submit();
      await vi.advanceTimersByTimeAsync(300000);

      // One status request at once, then one every 2 s until the 5 min timeout
      expect(mockRequest).toHaveBeenCalledTimes(152);
      expect(mockNotify).toHaveBeenLastCalledWith({
        type: 'warning',
        message: 'completionTimeout',
      });
    });

    it('should not poll when the request fails', async () => {
      mockRequest.mockRejectedValueOnce(new Error('request error'));
      wrapper = mountComponent({ waitForCompletion });

      await wrapper.vm.submit();
      await vi.advanceTimersByTimeAsync(5000);

      expect(mockRequest).toHaveBeenCalledTimes(1);
    });
  });

  describe('Test ACL', () => {
    it('should be displayed without ACL rule', () => {
      expect(wrapper.vm.isAllowedByAcl).toBe(true);
    });

    it('should be displayed when its ACL rule is allowed, evaluated with its entity', async () => {
      await wrapper.setProps({
        acl: ['allowed'],
        entity: { id: 'acl-entity' },
      });

      expect(wrapper.vm.isAllowedByAcl).toBe(true);
      expect(mockIsAllowed).toHaveBeenCalledWith(['allowed'], {
        id: 'acl-entity',
      });
    });

    it('should be hidden when its ACL rule is refused', async () => {
      await wrapper.setProps({ acl: ['refused'] });

      expect(wrapper.vm.isAllowedByAcl).toBe(false);
    });
  });
});
