/**
 * Circular workspace photo with initials fallback.
 */

import { StyleSheet, View } from 'react-native';

import { getUserInitials } from '@/features/home/lib/user-initials';
import { ms } from '@/shared/lib/responsive';
import { resolveUploadUrl } from '@/shared/lib/resolve-upload-url';
import { useTheme } from '@/shared/theme';
import { AvatarFace } from '@/shared/ui';

export type WorkspaceAvatarProps = {
  name: string;
  photoPath?: string | null;
  size?: number;
};

export function WorkspaceAvatar({
  name,
  photoPath,
  size = 40,
}: WorkspaceAvatarProps) {
  const theme = useTheme();
  const photo = resolveUploadUrl(photoPath || undefined);
  const dim = ms(size);

  return (
    <View
      style={[
        styles.avatar,
        {
          width: dim,
          height: dim,
          borderRadius: dim / 2,
          backgroundColor: theme.colors.primaryMuted,
          borderColor: theme.colors.border,
        },
      ]}>
      <AvatarFace
        label={getUserInitials(name)}
        size={dim}
        tone="brand"
        uri={photo}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    flexShrink: 0,
  },
});
