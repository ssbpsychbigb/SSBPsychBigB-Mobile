/**
 * Off-catalogue notice on course detail and checkout.
 */

import { StyleSheet, View } from 'react-native';
import { Info } from 'lucide-react-native';

import { ms, s, vs } from '@/shared/lib/responsive';
import { useTheme } from '@/shared/theme';
import { AppText } from '@/shared/ui';

type Props = {
  enrolled: boolean;
};

export function CourseStatusBanner({ enrolled }: Props) {
  const theme = useTheme();
  const amber = theme.mode === 'dark' ? 'rgba(245, 158, 11, 0.16)' : '#FFF7ED';
  const border = theme.mode === 'dark' ? 'rgba(245, 158, 11, 0.38)' : '#FDBA74';

  return (
    <View
      style={[
        styles.banner,
        { backgroundColor: amber, borderColor: border },
      ]}>
      <Info color={theme.colors.warning} size={ms(16)} strokeWidth={2.2} />
      <AppText color="secondary" style={styles.copy} variant="caption">
        {enrolled
          ? 'This course is off the catalogue. New enrolments are closed. Your progress stays available.'
          : 'Off the catalogue. Enrolled learners keep access; new enrolments are closed.'}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: s(8),
    borderWidth: 1,
    borderRadius: ms(12),
    paddingHorizontal: s(12),
    paddingVertical: vs(10),
    marginTop: vs(4),
  },
  copy: {
    flex: 1,
    minWidth: 0,
  },
});
