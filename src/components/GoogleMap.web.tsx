// The map on the web: the Google Maps JavaScript API through
// @vis.gl/react-google-maps. It needs EXPO_PUBLIC_GOOGLE_MAPS_API_KEY.
// Without a key it shows Google's simple embedded map of the spot you pick,
// so the web preview still shows a real Google map.
import { AdvancedMarker, APIProvider, Map, Polyline, useMap } from '@vis.gl/react-google-maps';
import { useEffect } from 'react';
import { View } from 'react-native';
import { radius, useColors } from '@/theme';
import { GOOGLE_MAPS_WEB_KEY, type GoogleMapProps, type MapFocus, type MapPin } from './GoogleMap.types';

// Advanced markers need a "Map ID". Google's demo ID works until you make your own.
const MAP_ID = process.env.EXPO_PUBLIC_GOOGLE_MAPS_MAP_ID || 'DEMO_MAP_ID';

function Camera({ focus }: { focus: MapFocus }) {
  const map = useMap();
  useEffect(() => {
    if (!map) return;
    map.panTo(focus.center);
    map.setZoom(focus.zoom);
  }, [map, focus]);
  return null;
}

function Badge({ pin, selected }: { pin: MapPin; selected: boolean }) {
  const size = selected ? 34 : 28;
  return (
    <div
      title={pin.title}
      style={{
        width: size,
        height: size,
        borderRadius: pin.shape === 'round' ? size / 2 : 8,
        background: pin.color,
        border: `${selected ? 3 : 2}px solid ${selected ? '#F5C65B' : '#FFFFFF'}`,
        color: '#FFFFFF',
        font: `700 ${selected ? 14 : 12}px system-ui, sans-serif`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: '0 1px 4px rgba(0,0,0,.35)',
        cursor: 'pointer',
      }}
    >
      {pin.label}
    </div>
  );
}

function EmbeddedMap({ focus, height }: { focus: MapFocus; height: number }) {
  const c = useColors();
  const { lat, lng } = focus.center;
  const src = `https://www.google.com/maps?q=${lat},${lng}&z=${Math.round(focus.zoom)}&output=embed`;
  return (
    <View style={{ height, borderRadius: radius, overflow: 'hidden', borderWidth: 1, borderColor: c.line }}>
      <iframe title="Google map" src={src} style={{ border: 0, width: '100%', height: '100%' }} loading="lazy" />
    </View>
  );
}

export default function GoogleMap({ pins, lines, focus, selectedId, onSelect, dropMode, onDropPin, height }: GoogleMapProps) {
  const c = useColors();
  if (!GOOGLE_MAPS_WEB_KEY) return <EmbeddedMap focus={focus} height={height} />;

  return (
    <View style={{ height, borderRadius: radius, overflow: 'hidden', borderWidth: 1, borderColor: c.line }}>
      <APIProvider apiKey={GOOGLE_MAPS_WEB_KEY}>
        <Map
          mapId={MAP_ID}
          defaultCenter={focus.center}
          defaultZoom={focus.zoom}
          gestureHandling="greedy"
          clickableIcons={false}
          disableDefaultUI={false}
          streetViewControl={false}
          mapTypeControl={false}
          style={{ width: '100%', height: '100%', cursor: dropMode ? 'crosshair' : undefined }}
          onClick={(e) => {
            if (dropMode && e.detail.latLng) onDropPin(e.detail.latLng);
          }}
          onContextmenu={(e) => {
            if (e.detail.latLng) onDropPin(e.detail.latLng);
          }}
        >
          <Camera focus={focus} />
          {lines.map((l) => (
            <Polyline
              key={l.id}
              path={l.path}
              geodesic
              strokeOpacity={0}
              icons={[{ icon: { path: 'M 0,-1 0,1', strokeOpacity: 0.9, strokeColor: l.color, scale: 2 }, offset: '0', repeat: '10px' }]}
            />
          ))}
          {pins.map((p) => (
            <AdvancedMarker key={p.id} position={p.position} title={p.title} zIndex={p.id === selectedId ? 10 : 1} onClick={() => onSelect(p.id)}>
              <Badge pin={p} selected={p.id === selectedId} />
            </AdvancedMarker>
          ))}
        </Map>
      </APIProvider>
    </View>
  );
}
