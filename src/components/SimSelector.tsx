import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useAppTheme } from '@/context/ThemeContext';
import { BrandTheme } from '@/constants/theme';

export type SimSelection = 'ALL' | 'SIM_1' | 'SIM_2';

interface SimSelectorProps {
  selected: SimSelection;
  onSelect: (sim: SimSelection) => void;
  counts?: {
    all: number;
    sim1: number;
    sim2: number;
  };
}

export const SimSelector: React.FC<SimSelectorProps> = ({
  selected,
  onSelect,
  counts,
}) => {
  const { theme } = useAppTheme();

  const options: { key: SimSelection; label: string; count?: number; activeColor?: string }[] = [
    { key: 'ALL', label: 'Both SIMs', count: counts?.all },
    { key: 'SIM_1', label: 'SIM 1', count: counts?.sim1, activeColor: theme.sim.sim1 },
    { key: 'SIM_2', label: 'SIM 2', count: counts?.sim2, activeColor: theme.sim.sim2 },
  ];

  return (
    <View style={[styles.container, { backgroundColor: theme.surfaceSubdued, borderColor: theme.border }]}>
      {options.map((opt) => {
        const isSelected = selected === opt.key;
        return (
          <TouchableOpacity
            key={opt.key}
            activeOpacity={0.7}
            onPress={() => onSelect(opt.key)}
            style={[
              styles.segmentBtn,
              isSelected && [
                styles.segmentBtnActive,
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.borderStrong,
                },
              ],
            ]}>
            {/* Color dot for SIM 1 & SIM 2 */}
            {opt.activeColor && (
              <View
                style={[
                  styles.colorDot,
                  { backgroundColor: opt.activeColor },
                ]}
              />
            )}

            <Text
              style={[
                styles.segmentLabel,
                {
                  color: isSelected ? theme.textPrimary : theme.textMuted,
                  fontWeight: isSelected ? '700' : '600',
                },
              ]}>
              {opt.label}
            </Text>

            {opt.count !== undefined && (
              <View
                style={[
                  styles.countBadge,
                  { backgroundColor: isSelected ? theme.surfaceSubdued : 'transparent' },
                ]}>
                <Text
                  style={[
                    styles.countText,
                    { color: isSelected ? theme.textSecondary : theme.textMuted },
                  ]}>
                  {opt.count}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: BrandTheme.radius.md,
    borderWidth: 1,
    marginBottom: 14,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 7,
    borderRadius: BrandTheme.radius.sm,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  segmentBtnActive: {
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
  },
  colorDot: {
    width: 6,
    height: 6,
    borderRadius: BrandTheme.radius.full,
  },
  segmentLabel: {
    fontSize: 11.5,
  },
  countBadge: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: BrandTheme.radius.full,
  },
  countText: {
    fontSize: 10,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
});
