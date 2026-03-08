<template>
  <div class="flex flex-col h-full w-full bg-[#1e1e1e] text-[#cccccc] select-none overflow-hidden">
    <header class="h-9 bg-[#333333] flex items-center px-2 border-b border-[#444444] z-20 gap-1">
      <button
        v-for="m in modeMenu"
        :key="m.id"
        @click="changeMode(m.id)"
        :class="[UI_CLASSES.btnBase, currentMode === m.id ? UI_CLASSES.btnActive : '']"
        :title="m.title"
      >
        <Icon :icon="m.icon" :class="m.size" />
      </button>

      <button @click="sendFeatures()" :class="UI_CLASSES.btnBase" title="sendFeatures">SAVE</button>

      <button @click="getFeatures()" :class="UI_CLASSES.btnBase" title="sendFeatures">LOAD</button>
    </header>

    <main class="flex-1 flex relative overflow-hidden bg-[#050505]">
      <aside class="w-60 h-full bg-[#252526] border-r border-[#444444] flex flex-col z-10">
        <div class="p-3 border-b border-[#444444] bg-[#2d2d2d]">
          <h2 class="text-[11px] font-bold text-gray-400 uppercase tracking-wider">工具箱</h2>
          <div class="text-[10px] font-bold text-[#1f8ad2]">MODE: {{ currentMode }}</div>
        </div>

        <div class="flex-1 overflow-y-auto p-2">
          <template v-if="currentMode !== Mode.DEFAULT">
            <div class="px-2 py-1 text-[10px] text-gray-500 font-bold uppercase">类型选择</div>

            <button
              v-for="item in currentSubTypes"
              :key="item.id"
              @click="activeSubId = item.id"
              :class="[
                UI_CLASSES.sidebarBtn,
                activeSubId === item.id ? UI_CLASSES.sidebarBtnActive : 'hover:bg-[#2a2d2e]',
              ]"
            >
              <Icon :icon="item.icon" class="w-4 h-4" />
              <span>{{ item.name }}</span>
            </button>
          </template>

          <div
            v-else
            class="h-full flex flex-col items-center justify-center opacity-30 text-center"
          >
            <Icon icon="lucide:mouse-pointer-2" class="w-8 h-8 mb-2" />
            <p class="text-[11px]">请选择编辑模式</p>
          </div>
        </div>
      </aside>

      <div id="map" class="flex-1 h-full"></div>
    </main>

    <footer
      class="h-6 bg-[#007acc] text-white flex items-center justify-between px-3 text-[10px] font-mono"
    >
      <div class="flex items-center gap-4">
        <span>ZOOM: {{ zoom.toFixed(1) }}</span>
      </div>

      <div class="flex items-center divide-x divide-white/20">
        <div class="px-3 cursor-pointer hover:bg-white/10" @click="copy(mouseCoord.join(','))">
          XY: {{ mouseCoord[0]?.toFixed(2) || '0.00' }}, {{ mouseCoord[1]?.toFixed(2) || '0.00' }}
        </div>

        <div class="px-3 cursor-pointer hover:bg-white/10" @click="copy(mouseWGS84.join(','))">
          WGS84: {{ mouseWGS84[0]?.toFixed(6) || '0.000000' }},
          {{ mouseWGS84[1]?.toFixed(6) || '0.000000' }}
        </div>
      </div>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useClipboard } from '@vueuse/core'
import { Icon } from '@iconify/vue'

import { useModeStore } from '@/stores/mode'
import { Mode, POINT_TYPES, ROAD_TYPES, UI_CLASSES } from './mapConfig'
import { useOlMap } from './useOlMap'

const { copy } = useClipboard()

const modeStore = useModeStore()
const { currentMode } = storeToRefs(modeStore)
const { changeMode } = modeStore

const activeSubId = ref('default')
const { zoom, mouseCoord, mouseWGS84, initMap, switchMode, sendFeatures, getFeatures } = useOlMap()

// 菜单配置
const modeMenu = [
  { id: Mode.DEFAULT, title: '查看', icon: 'lucide:eye', size: 'w-4 h-4' },
  { id: Mode.EDIT_POINT, title: '节点', icon: 'mdi:alpha-p-box', size: 'w-5 h-5' },
  { id: Mode.EDIT_ROAD, title: '路径', icon: 'mdi:alpha-l-box', size: 'w-5 h-5' },
]

const currentSubTypes = computed(() =>
  currentMode.value === Mode.EDIT_POINT ? POINT_TYPES : ROAD_TYPES,
)

// 模式或子类型变动时，重置地图交互
watch(
  [currentMode, activeSubId],
  () => {
    switchMode(currentMode.value, activeSubId.value)
  },
  { immediate: false },
)

// 切换大模式时，重置子类型
watch(currentMode, (val) => {
  activeSubId.value = val === Mode.EDIT_ROAD ? ROAD_TYPES[0].id : POINT_TYPES[0].id
})

onMounted(() => initMap('map'))
</script>
