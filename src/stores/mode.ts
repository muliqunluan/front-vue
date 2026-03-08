import { ref, computed } from 'vue'
import { defineStore } from 'pinia'

export enum Mode {
  DEFAULT = 'default',
  EDIT_POINT = 'editPoint',
  EDIT_ROAD = 'editRoad',
}

export const useModeStore = defineStore('mode', () => {
  const currentMode = ref<Mode>(Mode.DEFAULT)

  const changeMode = (mode: Mode) => {
    currentMode.value = mode
  }

  const isEditMode = computed(() => {
    return currentMode.value === Mode.EDIT_POINT
  })

  const isDefaultMode = computed(() => {
    return currentMode.value === Mode.DEFAULT
  })

  return {
    currentMode,
    changeMode,
    isEditMode,
    isDefaultMode,
  }
})
