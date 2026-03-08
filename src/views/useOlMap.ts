import { ref, shallowRef } from 'vue'
import { Map, View, Feature, type MapBrowserEvent } from 'ol'
import TileLayer from 'ol/layer/Tile'
import VectorLayer from 'ol/layer/Vector'
import VectorSource from 'ol/source/Vector'
import XYZ from 'ol/source/XYZ'
import { Draw, Snap } from 'ol/interaction'
import { Style, Stroke, Icon as OlIcon } from 'ol/style'
import { toLonLat } from 'ol/proj'
import { nanoid } from 'nanoid'
import { GeoJSON } from 'ol/format'

import { Point, LineString } from 'ol/geom'
import type { Coordinate } from 'ol/coordinate'
import type { FeatureLike } from 'ol/Feature'

import { Mode } from '@/stores/mode'
import { POINT_TYPES, ROAD_TYPES } from './mapConfig'
import { syncRoadNetwork, getRoadNetwork } from '@/api/network'

export function useOlMap() {
  const map = shallowRef<Map | null>(null)
  const mouseCoord = ref<number[]>([0, 0])
  const mouseWGS84 = ref<number[]>([0, 0])
  const zoom = ref(18)
  const nodeSource = new VectorSource()
  const roadSource = new VectorSource()
  const deletedFeatureIds = ref<string[]>([])
  const geojsonFormat = new GeoJSON()

  let drawInteraction: Draw | null = null
  let snapInteraction: Snap | null = null
  let activeClickListener: ((e: MapBrowserEvent<any>) => void) | null = null

  const findOrCreateNode = (coord: Coordinate) => {
    if (!map.value) return null

    const pixel = map.value.getPixelFromCoordinate(coord)

    let hitNode = map.value.forEachFeatureAtPixel(
      pixel,
      (f) => {
        return f.getGeometry() instanceof Point ? f : null
      },
      { hitTolerance: 10 },
    )

    if (!hitNode) {
      hitNode = new Feature({
        geometry: new Point(coord),
        id: 'node_' + nanoid(),
        type: 'default',
        name: '自动生成的节点',
      })
      nodeSource.addFeature(hitNode)
    }

    return hitNode as Feature
  }

  const getIconUrl = (typeId: string) => {
    const cfg = POINT_TYPES.find((t) => t.id === typeId) || POINT_TYPES[3]
    const iconStr = cfg?.icon || 'lucide:circle'
    const [prefix, name] = iconStr.split(':')
    const color = (cfg?.color || '#9ca3af').replace('#', '%23')
    return `https://api.iconify.design/${prefix || 'lucide'}-${name || 'circle'}.svg?color=${color}`
  }

  const getRoadStyle = (feature: FeatureLike) => {
    const typeId = feature.get('type')
    const config = ROAD_TYPES.find((t) => t.id === typeId) || ROAD_TYPES[2]
    return new Style({
      stroke: new Stroke({
        color: config?.color || '#64748b',
        width: typeId === 'main' ? 5 : 3,
      }),
    })
  }

  const initMap = (targetId: string) => {
    const nodeLayer = new VectorLayer({
      source: nodeSource,
      style: (f) =>
        new Style({
          image: new OlIcon({ src: getIconUrl(f.get('type')), scale: 2 }),
        }),
    })

    const roadLayer = new VectorLayer({
      source: roadSource,
      style: getRoadStyle,
    })

    map.value = new Map({
      target: targetId,
      layers: [
        new TileLayer({
          source: new XYZ({
            url: 'https://webrd01.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}',
          }),
        }),
        roadLayer,
        nodeLayer,
      ],
      view: new View({ center: [11854260, 3455109], zoom: zoom.value }),
    })

    map.value.on('pointermove', (e) => {
      mouseCoord.value = e.coordinate
      mouseWGS84.value = toLonLat(e.coordinate)
    })

    map.value.getView().on('change:resolution', () => {
      zoom.value = map.value?.getView().getZoom() || 0
    })
  }

  const switchMode = (mode: Mode, activeSubId: string) => {
    if (!map.value) return

    const _map = map.value

    if (drawInteraction) _map.removeInteraction(drawInteraction)
    if (snapInteraction) _map.removeInteraction(snapInteraction)

    if (activeClickListener) {
      _map.un('singleclick', activeClickListener)
      activeClickListener = null
    }

    _map.getTargetElement().style.cursor = 'default'

    if (mode === Mode.EDIT_POINT) {
      _map.getTargetElement().style.cursor = 'crosshair'
      activeClickListener = (e: MapBrowserEvent<any>) => handleMapClick(e, activeSubId)
      _map.on('singleclick', activeClickListener)
    } else if (mode === Mode.EDIT_ROAD) {
      _map.getTargetElement().style.cursor = 'copy'
      addRoadInteractions(activeSubId)
    }
  }

  const handleMapClick = (e: MapBrowserEvent<any>, type: string) => {
    const pixel = e.pixel
    const feature = map.value?.forEachFeatureAtPixel(pixel, (f) => f) as Feature

    if (feature) {
      const id = feature.get('id')
      const status = feature.get('syncStatus')

      if (status === 'synced' || status === 'updated') {
        deletedFeatureIds.value.push(id)
      }

      if (nodeSource.getFeatureById(id)) nodeSource.removeFeature(feature)
      if (roadSource.getFeatureById(id)) roadSource.removeFeature(feature)
    } else {
      nodeSource.addFeature(
        new Feature({
          geometry: new Point(e.coordinate),
          type: type,
          id: nanoid(),
        }),
      )
    }
  }

  const addRoadInteractions = (roadType: string) => {
    if (!map.value) return

    drawInteraction = new Draw({
      source: roadSource,
      type: 'LineString',
    })

    drawInteraction.on('drawend', (e) => {
      requestAnimationFrame(() => {
        const feature = e.feature
        const geometry = feature.getGeometry() as LineString
        const coords = geometry.getCoordinates()
        const startNode = findOrCreateNode(coords[0]!)
        const endNode = findOrCreateNode(coords[coords.length - 1]!)

        feature.setProperties({
          id: 'road_' + Date.now(),
          type: roadType,
          startNodeId: startNode?.get('id'),
          endNodeId: endNode?.get('id'),
          length: geometry.getLength(),
        })

        console.log('道路绘制完成，关联节点:', startNode?.get('id'), endNode?.get('id'))
      })
    })

    snapInteraction = new Snap({
      source: nodeSource,
      pixelTolerance: 15,
    })

    map.value.addInteraction(drawInteraction)
    map.value.addInteraction(snapInteraction)
  }

  const markAsUpdated = (feature: Feature) => {
    const status = feature.get('syncStatus')
    if (status === 'synced') {
      feature.set('syncStatus', 'updated')
    }
  }

  const markSourceAsSynced = (source: VectorSource) => {
    source.getFeatures().forEach((f) => f.set('syncStatus', 'synced'))
  }

  const bindSouceEvents = (source: VectorSource) => {
    source.on('addfeature', (e) => {
      if (!e.feature) return

      if (!e.feature.get('syncStatus')) {
        e.feature.set('syncStatus', 'created')
      }

      e.feature.getGeometry()?.on('change', () => {
        markAsUpdated(e.feature as Feature)
      })
    })
  }

  bindSouceEvents(nodeSource)
  bindSouceEvents(roadSource)

  const sendFeatures = async () => {
    const allRoads = roadSource.getFeatures()
    const allNodes = nodeSource.getFeatures()

    const payload = {
      created: geojsonFormat.writeFeaturesObject([
        ...allRoads.filter((f) => f.get('syncStatus') === 'created'),
        ...allNodes.filter((f) => f.get('syncStatus') === 'created'),
      ]),
      updated: geojsonFormat.writeFeaturesObject([
        ...allRoads.filter((f) => f.get('syncStatus') === 'updated'),
        ...allNodes.filter((f) => f.get('syncStatus') === 'updated'),
      ]),
      deletedIds: [...deletedFeatureIds.value],
    }

    if (
      payload.created.features.length === 0 &&
      payload.updated.features.length === 0 &&
      payload.deletedIds.length === 0
    ) {
      console.log('没有检测到变更')
      return
    }

    try {
      const res = await syncRoadNetwork(payload)
      if (res.status === 'ok') {
        markSourceAsSynced(nodeSource)
        markSourceAsSynced(roadSource)
        deletedFeatureIds.value = []
        console.log('同步成功')
      }
    } catch (error) {
      console.error('同步失败', error)
    }
  }

  const getFeatures = async () => {
    try {
      const data = await getRoadNetwork()

      if (data && data.features) {
        nodeSource.clear()
        roadSource.clear()
        deletedFeatureIds.value = []

        const allFeatures = geojsonFormat.readFeatures(data)

        allFeatures.forEach((feature) => {
          const geometry = feature.getGeometry()
          const type = geometry?.getType()
          feature.setId(feature.get('id'))
          feature.set('syncStatus', 'synced')

          if (type === 'Point') {
            nodeSource.addFeature(feature as Feature)
          } else if (type === 'LineString') {
            roadSource.addFeature(feature as Feature)
          }
        })
      }
    } catch (error) {
      console.log('获取路网失败:', error)
    }
  }

  return {
    map,
    mouseCoord,
    mouseWGS84,
    zoom,
    initMap,
    switchMode,
    sendFeatures,
    markSourceAsSynced,
    getFeatures,
  }
}
