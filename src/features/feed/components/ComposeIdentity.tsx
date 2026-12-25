/**
 * Composer identity preview. Linked educators pick personal or an institute;
 * institute accounts stay locked to the institute name and logo.
 */

import { type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Check } from 'lucide-react-native';

import type { PostAsChoice } from '@/features/feed/lib/post-as-institute';
import { getUserInitials } from '@/features/home/lib/user-initials';
import { resolveUploadUrl } from '@/shared/lib/resolve-upload-url';
import { ms, s, vs } from '@/shared/lib/responsive';
import { useTheme } from '@/shared/theme';
import { AppText, AvatarFace } from '@/shared/ui';

type ComposeIdentityProps = {
  choice: PostAsChoice;
  choices: PostAsChoice[];
  caption: string;
  locked?: boolean;
  trailing?: ReactNode;
  onChange?: (key: string) => void;
};

export function ComposeIdentity({
  choice,
  choices,
  caption,
  locked = false,
  trailing,
  onChange,
}: ComposeIdentityProps) {
  const theme = useTheme();
  const photo = resolveUploadUrl(choice.logoPath);
  const showPicker = !locked && choices.length > 1;

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <View
          style={[
            styles.avatar,
            { backgroundColor: theme.colors.primaryMuted, borderColor: theme.colors.border },
          ]}>
          <AvatarFace
            label={getUserInitials(choice.name)}
            size={ms(42)}
            tone="brand"
            uri={photo}
          />
        </View>
        <View style={styles.copy}>
          <View style={styles.nameRow}>
            <AppText numberOfLines={2} style={styles.name} variant="label" weight="semibold">
              {choice.name}
            </AppText>
            {choice.kind === 'institute' ? (
              <View style={[styles.badge, { backgroundColor: theme.colors.primaryMuted }]}>
                <AppText color="brand" variant="caption" weight="semibold">
                  Institute
                </AppText>
              </View>
            ) : null}
          </View>
          <AppText color="muted" numberOfLines={2} variant="caption">
            {locked ? `Posts as ${choice.name}` : caption}
          </AppText>
        </View>
        {trailing}
      </View>

      {showPicker ? (
        <View style={styles.choices}>
          {choices.map((item) => {
            const active = item.key === choice.key;
            const chipPhoto = resolveUploadUrl(item.logoPath);
            return (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                key={item.key}
                onPress={() => onChange?.(item.key)}
                style={[
                  styles.chip,
                  {
                    borderColor: active ? theme.colors.primary : theme.colors.border,
                    backgroundColor: active ? theme.colors.primaryMuted : theme.colors.surface,
                  },
                ]}>
                <View
                  style={[
                    styles.chipAvatar,
                    { backgroundColor: theme.colors.background },
                  ]}>
                  <AvatarFace
                    label={getUserInitials(item.name)}
                    size={ms(26)}
                    tone="brand"
                    uri={chipPhoto}
                  />
                </View>
                <AppText
                  color={active ? 'brand' : 'secondary'}
                  numberOfLines={1}
                  style={styles.chipLabel}
                  variant="caption"
                  weight="semibold">
                  {item.kind === 'personal' ? 'Post as personal' : `Post as ${item.name}`}
                </AppText>
                {active ? (
                  <Check color={theme.colors.primary} size={ms(14)} strokeWidth={2.4} />
                ) : null}
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: vs(10),
    marginTop: vs(4),
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(10),
  },
  avatar: {
    width: ms(42),
    height: ms(42),
    borderRadius: ms(21),
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  copy: {
    flex: 1,
    minWidth: 0,
    gap: vs(2),
  },
  nameRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: s(6),
    minWidth: 0,
  },
  name: {
    flexShrink: 1,
    maxWidth: '100%',
  },
  badge: {
    borderRadius: ms(8),
    paddingHorizontal: s(7),
    paddingVertical: vs(2),
  },
  choices: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: s(8),
  },
  chip: {
    maxWidth: '100%',
    minHeight: ms(40),
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(6),
    borderWidth: 1,
    borderRadius: ms(18),
    paddingVertical: vs(4),
    paddingLeft: s(4),
    paddingRight: s(10),
  },
  chipAvatar: {
    width: ms(26),
    height: ms(26),
    borderRadius: ms(13),
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  chipLabel: {
    flexShrink: 1,
    maxWidth: s(240),
  },
});
