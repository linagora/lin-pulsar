import { federation } from '@module-federation/vite';
import { quasar } from '@quasar/vite-plugin';
import vue from '@vitejs/plugin-vue';
import path, { resolve } from 'path';
import { defineConfig } from 'vite';

export default defineConfig({
  base: '',
  root: resolve(__dirname, './'),
  server: {
    port: 5001,
    strictPort: true,
  },
  preview: {
    port: 5001,
    strictPort: true,
  },
  plugins: [
    vue(),
    quasar(),
    federation({
      name: 'LinPulsar',
      filename: 'remoteEntry.js',
      manifest: true,
      exposes: {
        './BaseLayout': resolve(__dirname, 'src/layouts/BaseLayout.vue'),
        './GenericEntityTable': resolve(
          __dirname,
          'src/components/table/GenericEntityTable.vue'
        ),
        './GenericTree': resolve(
          __dirname,
          'src/components/tree/GenericTree.vue'
        ),
        './NavigationMenu': resolve(
          __dirname,
          'src/components/menu/NavigationMenu.vue'
        ),
        './BlurLoader': resolve(
          __dirname,
          'src/components/loader/BlurLoader.vue'
        ),
        './InformationCard': resolve(
          __dirname,
          'src/components/card/InformationCard.vue'
        ),
        './EntityDetailsCard': resolve(
          __dirname,
          'src/components/card/EntityDetailsCard.vue'
        ),
        './ButtonsCard': resolve(
          __dirname,
          'src/components/card/ButtonsCard.vue'
        ),
        './LifecycleButtonsCard': resolve(
          __dirname,
          'src/components/card/LifecycleButtonsCard.vue'
        ),
        './LifecycleBannersCard': resolve(
          __dirname,
          'src/components/card/LifecycleBannersCard.vue'
        ),
        './LifecyclePanel': resolve(
          __dirname,
          'src/components/panel/LifecyclePanel.vue'
        ),
        './EntityAttributeField': resolve(
          __dirname,
          'src/components/field/EntityAttributeField.vue'
        ),
        './EntityAttributeBooleanField': resolve(
          __dirname,
          'src/components/field/EntityAttributeBooleanField.vue'
        ),
        './EntityAttributeNumberField': resolve(
          __dirname,
          'src/components/field/EntityAttributeNumberField.vue'
        ),
        './EntityAttributeTextField': resolve(
          __dirname,
          'src/components/field/EntityAttributeTextField.vue'
        ),
        './EntityAttributeDateField': resolve(
          __dirname,
          'src/components/field/EntityAttributeDateField.vue'
        ),
        './AdvancedSearchCard': resolve(
          __dirname,
          'src/components/card/AdvancedSearchCard.vue'
        ),
        './ConfirmationDialog': resolve(
          __dirname,
          'src/components/dialog/ConfirmationDialog.vue'
        ),
        './EntityAttributeListField': resolve(
          __dirname,
          'src/components/field/EntityAttributeListField.vue'
        ),
        './EntityAttributeCheckboxListField': resolve(
          __dirname,
          'src/components/field/EntityAttributeCheckboxListField.vue'
        ),
        './EntityAttributeDynamicListField': resolve(
          __dirname,
          'src/components/field/EntityAttributeDynamicListField.vue'
        ),
        './HeaderProfile': resolve(
          __dirname,
          'src/components/profile/HeaderProfile.vue'
        ),
        './DropdownButton': resolve(
          __dirname,
          'src/components/button/DropdownButton.vue'
        ),
        './EntityAttributeTextAreaField': resolve(
          __dirname,
          'src/components/field/EntityAttributeTextAreaField.vue'
        ),
        './EntityAttributeTextListField': resolve(
          __dirname,
          'src/components/field/EntityAttributeTextListField.vue'
        ),
        './EntityAttributeEmailField': resolve(
          __dirname,
          'src/components/field/EntityAttributeEmailField.vue'
        ),
        './EntityAttributePhoneField': resolve(
          __dirname,
          'src/components/field/EntityAttributePhoneField.vue'
        ),
        './EntityAttributeFileField': resolve(
          __dirname,
          'src/components/field/EntityAttributeFileField.vue'
        ),
        './FormDialog': resolve(
          __dirname,
          'src/components/dialog/FormDialog.vue'
        ),
        './EmptyRoutes': resolve(__dirname, 'src/federation/empty-route.ts'),
        './EmptyLifecycle': resolve(
          __dirname,
          'src/federation/empty-lifecycle.ts'
        ),
        './EmptyI18n': resolve(__dirname, 'src/federation/empty-i18n.ts'),
        './ImportPageI18n': resolve(
          __dirname,
          'src/federation/import-page-i18n.ts'
        ),
        './DetailsPageI18n': resolve(
          __dirname,
          'src/federation/details-page-i18n.ts'
        ),
        './EditionPageI18n': resolve(
          __dirname,
          'src/federation/edition-page-i18n.ts'
        ),
        './LifecycleI18n': resolve(
          __dirname,
          'src/federation/lifecycle-i18n.ts'
        ),
        './PageRoutes': resolve(
          __dirname,
          'src/federation/module-page-route.ts'
        ),
        './PageLifecycle': resolve(
          __dirname,
          'src/federation/module-page-lifecycle.ts'
        ),
        './GenericTablePage': resolve(
          __dirname,
          'src/pages/GenericTablePage.vue'
        ),
        './GenericDetailsPage': resolve(
          __dirname,
          'src/pages/GenericDetailsPage.vue'
        ),
        './GenericCreationPage': resolve(
          __dirname,
          'src/pages/GenericCreationPage.vue'
        ),
        './GenericEditionPage': resolve(
          __dirname,
          'src/pages/GenericEditionPage.vue'
        ),
        './GenericImportPage': resolve(
          __dirname,
          'src/pages/GenericImportPage.vue'
        ),
        './LinPulsarSmartFilter': resolve(
          __dirname,
          'src/components/smart-filter/LinPulsarSmartFilter.vue'
        ),
        './GenericTreeCard': resolve(
          __dirname,
          'src/components/card/GenericTreeCard.vue'
        ),
        './GenericEditableTableCard': resolve(
          __dirname,
          'src/components/card/GenericEditableTableCard.vue'
        ),
        './GenericSortableListCard': resolve(
          __dirname,
          'src/components/card/GenericSortableListCard.vue'
        ),
        './FormDialogButton': resolve(
          __dirname,
          'src/components/button/FormDialogButton.vue'
        ),
        './ConfirmDialogButton': resolve(
          __dirname,
          'src/components/button/ConfirmDialogButton.vue'
        ),
        './RedirectButton': resolve(
          __dirname,
          'src/components/button/RedirectButton.vue'
        ),
        './MenuButton': resolve(
          __dirname,
          'src/components/button/MenuButton.vue'
        ),
        './StatusBadge': resolve(
          __dirname,
          'src/components/badge/StatusBadge.vue'
        ),
        './SupersetWidgetCard': resolve(
          __dirname,
          'src/components/card/SupersetWidgetCard.vue'
        ),
        './EntityProfilePanel': resolve(
          __dirname,
          'src/components/panel/EntityProfilePanel.vue'
        ),
        './EntityLink': resolve(
          __dirname,
          'src/components/link/EntityLink.vue'
        ),
        './EntityAvatar': resolve(
          __dirname,
          'src/components/avatar/EntityAvatar.vue'
        ),
        './EntityChip': resolve(
          __dirname,
          'src/components/chip/EntityChip.vue'
        ),
        './ColorLegend': resolve(
          __dirname,
          'src/components/legend/ColorLegend.vue'
        ),
      },
      shared: {
        vue: {
          singleton: true,
          requiredVersion: '3.5.46',
        },
        quasar: {
          singleton: true,
          requiredVersion: '2.35.6',
        },
        axios: {
          singleton: true,
          requiredVersion: '1.21.1',
        },
        '@linagora/lin-pulsar-core': {
          singleton: true,
          strictVersion: true,
        },
        'vue-router': {
          singleton: true,
          requiredVersion: '5.5.1',
        },
        'vue-i18n': {
          singleton: true,
          requiredVersion: '11.4.23',
        },
        pinia: {
          singleton: true,
          requiredVersion: '4.1.0',
        },
        '@vueuse/core': {
          singleton: true,
          requiredVersion: '15.1.0',
        },
        '@superset-ui/embedded-sdk': {
          singleton: true,
          requiredVersion: '0.4.0',
        },
      },
    }),
  ],
  build: {
    target: 'esnext',
    emptyOutDir: true,
    rollupOptions: {
      input: path.resolve(__dirname, 'src/index.ts'),
      output: {
        entryFileNames: 'assets/[name].[hash:8].js',
        chunkFileNames: 'assets/[name].[hash:8].js',
        assetFileNames: 'assets/[name].[hash:8].[ext]',
      },
    },
    commonjsOptions: { transformMixedEsModules: true },
  },
});
