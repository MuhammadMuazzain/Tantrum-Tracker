// client/src/theme.js
// TantrumTracker Design System - Calm, high-stress friendly

import { Dimensions } from 'react-native';

const { width, height } = Dimensions.get('window');

// Color Palette
export const colors = {
    // Brand palette (calming blues and soft greens)
    primary: '#4A90D9',
    secondary: '#7BC67E',
    background: '#F5F7FA',
    cardBackground: '#FFFFFF',

    primaryLight: '#73A9E1',
    primaryDark: '#2E6FAF',
    secondaryLight: '#9AD59C',
    secondaryDark: '#4FAF55',

    surfaceLight: '#FFFFFF',

    // Simple state colors (avoid alarmist tones)
    moods: {
        calm: '#7BC67E',
        neutral: '#9CA3AF',
        stressed: '#4A90D9',
    },

    // Text
    textPrimary: '#0F172A',
    textSecondary: '#6B7280',
    textLight: '#9CA3AF',
    textOnPrimary: '#FFFFFF',

    // Accent & States
    accent: '#4A90D9',
    success: '#7BC67E',
    warning: '#F59E0B',
    error: '#EF4444',

    // Shadows
    shadowLight: 'rgba(0, 0, 0, 0.08)',
    shadowMedium: 'rgba(0, 0, 0, 0.12)',
};

// Typography
export const typography = {
    // Font families
    fontFamily: {
        heading: 'Lora-Regular',
        headingBold: 'Lora-Bold',
        body: 'Lato-Regular',
        bodyBold: 'Lato-Bold',
    },

    // Font sizes
    fontSize: {
        xs: 12,
        sm: 14,
        base: 16,
        lg: 18,
        xl: 20,
        '2xl': 24,
        '3xl': 30,
        '4xl': 36,
        '5xl': 48,
    },

    // Line heights
    lineHeight: {
        tight: 1.2,
        normal: 1.5,
        relaxed: 1.75,
    },
};

// Spacing system (based on 4px grid)
export const spacing = {
    xs: 4,
    sm: 8,
    md: 12,
    base: 16,
    lg: 20,
    xl: 24,
    '2xl': 32,
    '3xl': 40,
    '4xl': 48,
    '5xl': 64,
};

// Border radius
export const borderRadius = {
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    '2xl': 24,
    full: 9999,
};

// Shadow presets
export const shadows = {
    sm: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.08,
        shadowRadius: 2,
        elevation: 2,
    },
    md: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.12,
        shadowRadius: 4,
        elevation: 4,
    },
    lg: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 8,
        elevation: 8,
    },
    glow: {
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.4,
        shadowRadius: 12,
        elevation: 8,
    },
};

// Animation presets (for react-native-reanimated)
export const animations = {
    // Spring configurations
    spring: {
        gentle: { damping: 15, stiffness: 150 },
        bouncy: { damping: 10, stiffness: 180 },
        snappy: { damping: 20, stiffness: 300 },
        slow: { damping: 20, stiffness: 100 },
    },

    // Timing configurations
    timing: {
        fast: 150,
        normal: 250,
        slow: 400,
    },
};

// Screen dimensions
export const screen = {
    width,
    height,
    isSmall: width < 375,
};

// Mood configuration with colors and emojis
export const moodConfig = {
    stressed: { emoji: '😰', color: colors.moods.stressed, label: 'Stressed' },
    neutral: { emoji: '😐', color: colors.moods.neutral, label: 'Neutral' },
    calm: { emoji: '🙂', color: colors.moods.calm, label: 'Calm' },
};

// Greeting messages based on time of day
export const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return { text: 'Good morning' };
    if (hour < 17) return { text: 'Good afternoon' };
    if (hour < 21) return { text: 'Good evening' };
    return { text: 'Good night' };
};

// Encouraging messages for empty states
export const encouragements = [
    "You’re doing your best.",
    "When you’re ready, tap to record.",
    "Small steps count.",
];

export const getRandomEncouragement = () => {
    return encouragements[Math.floor(Math.random() * encouragements.length)];
};

// Export everything as default theme object too
export default {
    colors,
    typography,
    spacing,
    borderRadius,
    shadows,
    animations,
    screen,
    moodConfig,
    getGreeting,
    getRandomEncouragement,
};
