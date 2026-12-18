import { NativeTabs } from 'expo-router/native-tabs';

import { useThemeMode } from '@/context/theme-mode';

const navPalette = {
  light: {
    surface: '#FFFFFF',
    muted: '#5E716B',
    border: '#E3EAE5',
    accent: '#157367',
    pale: '#EAF4EF',
  },
  dark: {
    surface: '#1C2B28',
    muted: '#A9BAB3',
    border: '#344640',
    accent: '#8ED5BD',
    pale: '#294139',
  },
} as const;

export default function AppTabs() {
  const { colorMode } = useThemeMode();
  const palette = navPalette[colorMode];

  return (
    <NativeTabs
      backgroundColor={palette.surface}
      indicatorColor={palette.pale}
      tintColor={palette.accent}
      shadowColor={palette.border}
      rippleColor={palette.pale}
      labelVisibilityMode="labeled"
      disableTransparentOnScrollEdge
      iconColor={{
        default: palette.muted,
        selected: palette.accent,
      }}
      labelStyle={{
        default: {
          color: palette.muted,
          fontSize: 11,
          fontWeight: '500',
        },
        selected: {
          color: palette.accent,
          fontSize: 11,
          fontWeight: '700',
        },
      }}
    >
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="house.fill" md="home" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="explore">
        <NativeTabs.Trigger.Label>Explore</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="safari.fill" md="explore" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="trips">
        <NativeTabs.Trigger.Label>My Trips</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="map.fill" md="map" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="saved">
        <NativeTabs.Trigger.Label>Saved Places</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="bookmark.fill" md="bookmark" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="profile">
        <NativeTabs.Trigger.Label>Profile</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="person.fill" md="person" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
