// Adds the Google Maps keys to the app at build time. app.json holds
// everything else; this file only reads the keys from .env (or EAS secrets),
// so they never need to be typed into app.json. See MAPS.md.
module.exports = ({ config }) => {
  const webKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY;
  const androidKey = process.env.GOOGLE_MAPS_ANDROID_API_KEY || webKey;
  const iosKey = process.env.GOOGLE_MAPS_IOS_API_KEY || webKey;
  return {
    ...config,
    plugins: [
      ...(config.plugins ?? []),
      ['react-native-maps', { androidGoogleMapsApiKey: androidKey, iosGoogleMapsApiKey: iosKey }],
    ],
    extra: { ...(config.extra ?? {}), googleMapsIos: Boolean(iosKey) },
  };
};
