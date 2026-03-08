import { Mode } from '@/stores/mode'

export { Mode }

export const POINT_TYPES = [
  { id: 'camera', name: '监控摄像头', icon: 'lucide:camera', color: '#3b82f6' },

  { id: 'store', name: '商店', icon: 'lucide:store', color: '#3b82f6' },

  { id: 'danger', name: '危险区域', icon: 'lucide:triangle-alert', color: '#f59e0b' },

  { id: 'default', name: '默认点位', icon: 'lucide:circle', color: '#10b981' },
] as const

export const ROAD_TYPES = [
  { id: 'main', name: '主干道', icon: 'lucide:move-up', color: '#007acc' },

  { id: 'sub', name: '次干道', icon: 'lucide:move-right', color: '#10b981' },

  { id: 'path', name: '人行步道', icon: 'lucide:footprints', color: '#37373d' },
] as const

export const UI_CLASSES = {
  btnBase:
    'w-auto min-w-7 h-7 flex items-center justify-center rounded transition-all duration-100 hover:bg-[#444444] text-[#cccccc]',

  btnActive: 'bg-[#007acc] text-white',

  sidebarBtn: 'w-full flex items-center gap-2 px-3 py-1.5 text-xs rounded transition-colors mb-0.5',

  sidebarBtnActive: 'bg-[#37373d] text-white border border-[#007acc]',
}
