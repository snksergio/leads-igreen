// Arquitetura em adapter: o protótipo usa Leaflet + OpenStreetMap (zero API key).
// Quando VITE_GOOGLE_MAPS_API_KEY existir no ambiente, o provider troca para
// Google Maps JS — basta implementar GoogleMapaReal com a mesma interface
// (MapaRealProps) e registrá-lo aqui.

export type MapProvider = "leaflet" | "google"

export function getMapProvider(): MapProvider {
  const key = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined
  return key ? "google" : "leaflet"
}

// Rota funciona sem key: abre o Google Maps directions em nova aba.
export function urlRota(lat: number, lng: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=driving`
}

export const CENTRO_UBERLANDIA: [number, number] = [-18.9186, -48.2772]
