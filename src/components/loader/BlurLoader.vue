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
  <div
    v-if="isAllowedByAcl"
    :class="['blur-box', widthClass, heightClass, primaryClass]"
  />
  <!-- v8 ignore stop -->
</template>

<script lang="ts" setup>
import { computed } from 'vue';
import { useDisplayAcl } from '../../composables/useDisplayAcl';
import type { BlurLoaderProps, BlurLoaderSize } from '../../types/blurLoader';

const props = withDefaults(defineProps<BlurLoaderProps>(), {
  width: 'md',
  height: 'md',
  primary: false,
});

/** Whether the component is displayed, according to its ACL rule evaluated with its entity. */
const isAllowedByAcl = useDisplayAcl(
  () => props.acl,
  () => props.entity
);

/** CSS class of each width preset. */
const widthClasses: Record<BlurLoaderSize, string> = {
  xs: 'blur-loader--width-xs',
  sm: 'blur-loader--width-sm',
  md: 'blur-loader--width-md',
  lg: 'blur-loader--width-lg',
  xl: 'blur-loader--width-xl',
};

/** CSS class of each height preset. */
const heightClasses: Record<BlurLoaderSize, string> = {
  xs: 'blur-loader--height-xs',
  sm: 'blur-loader--height-sm',
  md: 'blur-loader--height-md',
  lg: 'blur-loader--height-lg',
  xl: 'blur-loader--height-xl',
};

/**
 * Returns the CSS class of a size preset. The props are not checked at runtime by their type, and the loader can be
 * configured in JSON: an unknown preset gets no class and logs a warning, in every build.
 * @param classes - The CSS class of each preset of the dimension.
 * @param prop - The name of the prop holding the preset, for the warning.
 * @param size - The preset given to the prop.
 * @returns The CSS class of the preset, or `undefined` when the preset is unknown.
 */
function sizeClass(
  classes: Record<BlurLoaderSize, string>,
  prop: 'width' | 'height',
  size: string
): string | undefined {
  if (!Object.hasOwn(classes, size)) {
    console.warn(
      `[LinPulsar] Invalid BlurLoader ${prop} "${size}", expected one of: ${Object.keys(classes).join(', ')}`
    );
    return undefined;
  }
  return classes[size as BlurLoaderSize];
}

const widthClass = computed(() =>
  sizeClass(widthClasses, 'width', props.width)
);

const heightClass = computed(() =>
  sizeClass(heightClasses, 'height', props.height)
);

const primaryClass = computed(() => {
  return props.primary ? 'blur-loader--primary' : '';
});
</script>

<style lang="scss" scoped>
.blur-box {
  height: 1.25rem;
  background-color: #e0e0e0;
  position: relative;
  overflow: hidden;

  &::after {
    content: '';
    position: absolute;
    top: 0;
    left: -100%;
    height: 100%;
    width: 100%;
    background: linear-gradient(
      90deg,
      transparent,
      rgba(255, 255, 255, 0.6),
      transparent
    );
    animation: shimmer 1.5s infinite ease-in-out;
  }
}

.blur-loader--primary {
  background-color: rgba(255, 255, 255, 0.15);

  &::after {
    background: linear-gradient(
      90deg,
      transparent,
      rgba(255, 255, 255, 0.4),
      transparent
    );
  }
}

.blur-loader--width-xs {
  width: 25px;
}

.blur-loader--width-sm {
  width: 50px;
}

.blur-loader--width-md {
  width: 100px;
}

.blur-loader--width-lg {
  width: 150px;
}

.blur-loader--width-xl {
  width: 300px;
}

.blur-loader--height-xs {
  height: 0.75rem;
}

.blur-loader--height-sm {
  height: 1rem;
}

.blur-loader--height-md {
  height: 1.25rem;
}

.blur-loader--height-lg {
  height: 2rem;
}

.blur-loader--height-xl {
  height: 2.5rem;
}

@keyframes shimmer {
  100% {
    left: 100%;
  }
}
</style>
