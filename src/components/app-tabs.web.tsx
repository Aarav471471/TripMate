import React, { useEffect, useState } from 'react';
import {
  Tabs,
  TabList,
  TabTrigger,
  TabSlot,
  type TabTriggerSlotProps,
  type TabListProps,
} from 'expo-router/ui';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Fonts } from '@/constants/theme';
import { useThemeMode } from '@/context/theme-mode';

const DESKTOP_BREAKPOINT = 768;
const COMPACT_MOBILE_BREAKPOINT = 420;

const navPalette = {
  light: {
    background: '#F7F8F5',
    surface: '#FFFFFF',
    ink: '#18302E',
    muted: '#5E716B',
    border: '#E3EAE5',
    accent: '#157367',
    pale: '#EAF4EF',
    hoverBg: '#F2F6F4',
    shadow: '0 2px 10px rgba(24, 48, 46, 0.06)',
    bottomShadow: '0 -2px 10px rgba(24, 48, 46, 0.06)',
  },
  dark: {
    background: '#111D1B',
    surface: '#1C2B28',
    ink: '#F5F8F3',
    muted: '#A9BAB3',
    border: '#344640',
    accent: '#8ED5BD',
    pale: '#294139',
    hoverBg: '#233631',
    shadow: '0 2px 12px rgba(0, 0, 0, 0.28)',
    bottomShadow: '0 -2px 12px rgba(0, 0, 0, 0.28)',
  },
} as const;

type NavPalette = (typeof navPalette)[keyof typeof navPalette];
type TabIconName = 'home' | 'explore' | 'trips' | 'saved' | 'profile';

interface NavTabButtonProps extends TabTriggerSlotProps {
  icon: TabIconName;
  label: string;
  mobileLabel?: string;
  isDesktop: boolean;
  isCompactMobile: boolean;
  palette: NavPalette;
}

interface CustomTabListProps extends TabListProps {
  isDesktop: boolean;
  palette: NavPalette;
  bottomInset: number;
}

function NavIcon({
  name,
  color,
  focused,
  size = 19,
}: {
  name: TabIconName;
  color: string;
  focused: boolean;
  size?: number;
}) {
  const strokeWidth = focused ? 2.2 : 1.85;
  const fillColor = focused ? color : 'none';
  const fillOpacity = focused ? 0.16 : 0;

  switch (name) {
    case 'home':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6.5h-5V21H4a1 1 0 0 1-1-1v-9.5z"
            fill={fillColor}
            fillOpacity={fillOpacity}
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'explore':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <circle
            cx="12"
            cy="12"
            r="9"
            fill={fillColor}
            fillOpacity={fillOpacity}
            stroke={color}
            strokeWidth={strokeWidth}
          />
          <polygon
            points="15.8,8.2 13.7,13.7 8.2,15.8 10.3,10.3"
            fill={focused ? color : 'none'}
            stroke={color}
            strokeWidth={1.6}
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'trips':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M9 18l-5 2V6l5-2m0 14l6 2m-6-2V4m6 16l5-2V4l-5 2m0 14V6m0 0L9 4"
            fill={fillColor}
            fillOpacity={fillOpacity}
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'saved':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M6 4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5V21l-6-3.75L6 21V4.5z"
            fill={fillColor}
            fillOpacity={fillOpacity}
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'profile':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <circle
            cx="12"
            cy="8.5"
            r="3.75"
            fill={fillColor}
            fillOpacity={fillOpacity}
            stroke={color}
            strokeWidth={strokeWidth}
          />
          <path
            d="M4.5 20a7.5 7.5 0 0 1 15 0"
            fill={fillColor}
            fillOpacity={fillOpacity}
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
        </svg>
      );
  }
}

function BrandMark({ palette }: { palette: NavPalette }) {
  return (
    <View style={styles.brandRow}>
      <View style={[styles.brandBadge, { backgroundColor: palette.pale }]}>
        <svg
          width={18}
          height={18}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <circle
            cx="12"
            cy="12"
            r="9"
            stroke={palette.accent}
            strokeWidth={2.1}
          />
          <polygon
            points="16,8 13.7,13.7 8,16 10.3,10.3"
            fill={palette.accent}
          />
        </svg>
      </View>
      <Text style={[styles.brandText, { color: palette.ink }]}>TripMate</Text>
    </View>
  );
}

export default function AppTabs() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { colorMode } = useThemeMode();
  const [hasMounted, setHasMounted] = useState(false);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  const isDesktop = hasMounted && width >= DESKTOP_BREAKPOINT;
  const isCompactMobile = hasMounted && width < COMPACT_MOBILE_BREAKPOINT;
  const palette = navPalette[colorMode];

  return (
    <Tabs
      style={[
        styles.tabsRoot,
        {
          backgroundColor: palette.background,
          flexDirection: isDesktop ? 'column-reverse' : 'column',
        },
      ]}
    >
      <TabSlot style={styles.tabSlot} />

      <TabList asChild>
        <CustomTabList
          isDesktop={isDesktop}
          palette={palette}
          bottomInset={insets.bottom}
        >
          <TabTrigger name="index" href="/" asChild>
            <TabButton
              icon="home"
              label="Home"
              isDesktop={isDesktop}
              isCompactMobile={isCompactMobile}
              palette={palette}
            />
          </TabTrigger>

          <TabTrigger name="explore" href="/explore" asChild>
            <TabButton
              icon="explore"
              label="Explore"
              isDesktop={isDesktop}
              isCompactMobile={isCompactMobile}
              palette={palette}
            />
          </TabTrigger>

          <TabTrigger name="trips" href="/trips" asChild>
            <TabButton
              icon="trips"
              label="My Trips"
              mobileLabel="Trips"
              isDesktop={isDesktop}
              isCompactMobile={isCompactMobile}
              palette={palette}
            />
          </TabTrigger>

          <TabTrigger name="saved" href="/saved" asChild>
            <TabButton
              icon="saved"
              label="Saved Places"
              mobileLabel="Saved"
              isDesktop={isDesktop}
              isCompactMobile={isCompactMobile}
              palette={palette}
            />
          </TabTrigger>

          <TabTrigger name="profile" href="/profile" asChild>
            <TabButton
              icon="profile"
              label="Profile"
              isDesktop={isDesktop}
              isCompactMobile={isCompactMobile}
              palette={palette}
            />
          </TabTrigger>

          {/* Not a tab, but a route with no trigger redirects to the first tab. */}
          <TabTrigger name="place/[id]" href="/place/[id]" asChild>
            <Pressable style={styles.hiddenTrigger} />
          </TabTrigger>
        </CustomTabList>
      </TabList>
    </Tabs>
  );
}

export function TabButton({
  icon,
  label,
  mobileLabel,
  isDesktop,
  isCompactMobile,
  palette,
  isFocused,
  ...props
}: NavTabButtonProps) {
  // Expo Router's ref is not forwarded to Pressable.
  const { ref: _ref, ...pressableProps } = props;
  const focused = Boolean(isFocused);
  const iconColor = focused ? palette.accent : palette.muted;
  const displayLabel = !isDesktop && isCompactMobile && mobileLabel ? mobileLabel : label;

  return (
    <Pressable
      {...pressableProps}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: focused }}
      style={(state) => {
        const hovered = 'hovered' in state && Boolean(state.hovered);
        return [
          isDesktop ? styles.desktopTabButton : styles.mobileTabButton,
          isDesktop && focused && {
            backgroundColor: palette.pale,
            borderColor: palette.border,
          },
          isDesktop && !focused && hovered && {
            backgroundColor: palette.hoverBg,
          },
          state.pressed && styles.pressed,
        ];
      }}
    >
      {isDesktop ? (
        <View style={styles.desktopTabInner}>
          <NavIcon name={icon} color={iconColor} focused={focused} size={18} />
          <Text
            numberOfLines={1}
            style={[
              styles.desktopLabel,
              {
                color: focused ? palette.accent : palette.muted,
                fontWeight: focused ? '700' : '500',
              },
            ]}
          >
            {displayLabel}
          </Text>
        </View>
      ) : (
        <View style={styles.mobileTabInner}>
          <View
            style={[
              styles.mobileIconPill,
              focused && { backgroundColor: palette.pale },
            ]}
          >
            <NavIcon name={icon} color={iconColor} focused={focused} size={20} />
          </View>
          <Text
            numberOfLines={1}
            style={[
              styles.mobileLabel,
              {
                color: focused ? palette.accent : palette.muted,
                fontWeight: focused ? '700' : '500',
              },
            ]}
          >
            {displayLabel}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

export function CustomTabList({
  isDesktop,
  palette,
  bottomInset,
  children,
  ...props
}: CustomTabListProps) {
  if (isDesktop) {
    const desktopBarShadow = {
      boxShadow: palette.shadow,
    } as ViewStyle;

    return (
      <View
        {...props}
        accessibilityRole="tablist"
        style={[
          styles.desktopBar,
          desktopBarShadow,
          {
            backgroundColor: palette.surface,
            borderBottomColor: palette.border,
          },
        ]}
      >
        <View style={styles.desktopInner}>
          <BrandMark palette={palette} />
          <View style={styles.desktopNavGroup}>{children}</View>
        </View>
      </View>
    );
  }

  const mobileBarShadow = {
    boxShadow: palette.bottomShadow,
  } as ViewStyle;

  return (
    <View
      {...props}
      accessibilityRole="tablist"
      style={[
        styles.mobileBar,
        mobileBarShadow,
        {
          backgroundColor: palette.surface,
          borderTopColor: palette.border,
          paddingBottom: Math.max(bottomInset, 8),
        },
      ]}
    >
      <View style={styles.mobileInner}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  tabsRoot: {
    flex: 1,
    minHeight: 0,
  },

  tabSlot: {
    flex: 1,
    minHeight: 0,
  },

  desktopBar: {
    width: '100%',
    borderBottomWidth: 1,
    zIndex: 20,
    flexShrink: 0,
  },

  desktopInner: {
    width: '100%',
    maxWidth: 1120,
    alignSelf: 'center',
    height: 64,
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 20,
  },

  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexShrink: 0,
  },

  brandBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },

  brandText: {
    fontFamily: Fonts?.sans,
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
  },

  desktopNavGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },

  desktopTabButton: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'transparent',
    paddingVertical: 8,
    paddingHorizontal: 14,
  },

  desktopTabInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  desktopLabel: {
    fontFamily: Fonts?.sans,
    fontSize: 14,
    lineHeight: 20,
  },

  mobileBar: {
    width: '100%',
    borderTopWidth: 1,
    paddingTop: 6,
    paddingHorizontal: 6,
    zIndex: 20,
    flexShrink: 0,
  },

  mobileInner: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    gap: 2,
  },

  mobileTabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 2,
  },

  mobileTabInner: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },

  mobileIconPill: {
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },

  mobileLabel: {
    fontFamily: Fonts?.sans,
    fontSize: 11,
    lineHeight: 14,
    textAlign: 'center',
  },

  hiddenTrigger: {
    display: 'none',
  },

  pressed: {
    opacity: 0.72,
  },
});
