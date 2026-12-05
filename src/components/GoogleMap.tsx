// The map on phones: Google Maps through react-native-maps.
// Android always uses Google Maps. iPhones use Google Maps once an iOS key is
// set in app.config.js (a development or store build); in Expo Go they fall
// back to Apple Maps so the screen still works while testing.
import Constants from 'expo-constants';
import { useEffect, useRef } from 'react';
import { Platform, View } from 'react-native';
import { Text } from '@/components/Text';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE, type Region } from 'react-native-maps';
import { radius, useColors } from '@/theme';
import type { GoogleMapProps, MapFocus, MapPin } from './GoogleMap.types';

const iosHasGoogle = Boolean((Constants.expoConfig?.extra as { googleMapsIos?: boolean } | undefined)?.googleMapsIos);
const provider = Platform.OS === 'android' || iosHasGoogle ? PROVIDER_GOOGLE : undefined;

function toRegion(f: MapFocus): Region {
  const delta = Math.min(160, 360 / 2 ** f.zoom);
  return { latitude: f.center.lat, longitude: f.center.lng, latitudeDelta: delta, longitudeDelta: delta };
}

export function PinBadge({ pin, selected }: { pin: MapPin; selected: boolean }) {
  const size = selected ? 34 : 28;
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: pin.shape === 'round' ? size / 2 : 8,
        backgroundColor: pin.color,
        borderWidth: selected ? 3 : 2,
        borderColor: selected ? '#F5C65B' : '#FFFFFF',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: selected ? 14 : 12 }}>{pin.label}</Text>
    </View>
  );
}

export default function GoogleMap({ pins, lines, focus, selectedId, onSelect, dropMode, onDropPin, height }: GoogleMapProps) {
  const c = useColors();
  const ref = useRef<MapView>(null);

  useEffect(() => {
    ref.current?.animateToRegion(toRegion(focus), 600);
  }, [focus]);

  return (
    <View style={{ height, borderRadius: radius, overflow: 'hidden', borderWidth: 1, borderColor: c.line }}>
      <MapView
        ref={ref}
        provider={provider}
        style={{ flex: 1 }}
        initialRegion={toRegion(focus)}
        onPress={(e) => {
          if (dropMode && e.nativeEvent.action !== 'marker-press') {
            const { latitude, longitude } = e.nativeEvent.coordinate;
            onDropPin({ lat: latitude, lng: longitude });
          }
        }}
        onLongPress={(e) => {
          const { latitude, longitude } = e.nativeEvent.coordinate;
          onDropPin({ lat: latitude, lng: longitude });
        }}
      >
        {lines.map((l) => (
          <Polyline
            key={l.id}
            coordinates={l.path.map((p) => ({ latitude: p.lat, longitude: p.lng }))}
            strokeColor={l.color}
            strokeWidth={2}
            geodesic
            lineDashPattern={[8, 6]}
          />
        ))}
        {pins.map((p) => (
          <Marker
            // A new key when selection changes, so Android redraws the pin.
            key={`${p.id}-${p.id === selectedId ? 'on' : 'off'}`}
            coordinate={{ latitude: p.position.lat, longitude: p.position.lng }}
            title={p.title}
            onPress={() => onSelect(p.id)}
            zIndex={p.id === selectedId ? 10 : 1}
            tracksViewChanges={false}
          >
            <PinBadge pin={p} selected={p.id === selectedId} />
          </Marker>
        ))}
      </MapView>
    </View>
  );
}
