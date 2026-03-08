import { request } from './apiClient'

export const syncRoadNetwork = (payload: any) => {
  return request('/sync_road_network', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export const getRoadNetwork = () => {
  return request('/get_road_network', {
    method: 'GET',
  })
}
