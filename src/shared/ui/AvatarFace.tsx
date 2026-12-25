/**
 * Photo avatar with a centered initials fallback when the image is missing or fails.
 */

import { useEffect, useState } from 'react';
import { Image, StyleSheet } from 'react-native';

import { AvatarInitials, type AvatarInitialsProps } from './AvatarInitials';

export type AvatarFaceProps = AvatarInitialsProps & {
  uri?: string | null;
};

export function AvatarFace({ uri, label, size, color, tone }: AvatarFaceProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [uri]);

  if (uri && !failed) {
    return (
      <Image
        onError={() => setFailed(true)}
        source={{ uri }}
        style={StyleSheet.absoluteFill}
      />
    );
  }

  return <AvatarInitials color={color} label={label} size={size} tone={tone} />;
}
