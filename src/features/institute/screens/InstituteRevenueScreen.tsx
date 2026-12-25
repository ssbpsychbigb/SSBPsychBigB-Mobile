/**
 * Institute revenue ledger. Prices include GST. Refunds are not enabled.
 */

import { StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';

import { useAuthStore } from '@/features/auth';
import {
  formatInr,
  instituteRevenueApi,
} from '@/features/institute/api/institute-revenue.api';
import { ms, s, vs } from '@/shared/lib/responsive';
import { useTheme } from '@/shared/theme';
import { AppText, SocialStackChrome, Spinner, usePullToRefresh } from '@/shared/ui';

function formatWhen(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Collected amount, GST split, course sales, and invoice rows.
 */
export function InstituteRevenueScreen() {
  const theme = useTheme();
  const token = useAuthStore((state) => state.accessToken);
  const query = useQuery({
    queryKey: ['institute', 'revenue', token],
    enabled: Boolean(token),
    queryFn: () => instituteRevenueApi.studio(token as string),
  });
  const data = query.data;
  const summary = data?.summary;
  const refreshControl = usePullToRefresh(() => query.refetch());

  return (
    <SocialStackChrome
      refreshControl={refreshControl}
      subtitle="GST included in the price"
      title="Revenue">
      <AppText color="secondary" style={styles.note} variant="caption">
        Prices include GST. Payouts are manual. Refunds are not enabled.
      </AppText>
      {query.isLoading ? <Spinner label="Loading revenue" /> : null}
      {query.isError ? (
        <AppText color="danger" variant="caption">
          {(query.error as Error)?.message || 'Could not load revenue.'}
        </AppText>
      ) : null}

      <View style={styles.metrics}>
        <Metric
          hint={
            summary?.sandboxGross && !summary.razorpayGross
              ? 'Sandbox Pay only'
              : 'GST included'
          }
          label="Collected"
          value={summary ? formatInr(summary.gross) : '—'}
        />
        <Metric
          hint={`${summary?.gstRatePct ?? 18}% GST ${
            summary ? formatInr(summary.gst) : ''
          }`}
          label="Taxable"
          value={summary ? formatInr(summary.taxable) : '—'}
        />
        <Metric
          hint="Paid invoices"
          label="Orders"
          value={summary ? String(summary.orders) : '—'}
        />
      </View>

      <AppText style={styles.section} weight="bold">
        Course sales
      </AppText>
      {(data?.courses || []).length === 0 && !query.isLoading && !query.isError ? (
        <AppText color="secondary" variant="caption">
          No course sales yet.
        </AppText>
      ) : null}
      {(data?.courses || []).map((course) => (
        <View
          key={course.id}
          style={[
            styles.card,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
            },
          ]}>
          <AppText variant="label" weight="semibold">
            {course.title}
          </AppText>
          <AppText color="secondary" variant="caption">
            {course.sales} sales · {formatInr(course.gross)}
          </AppText>
        </View>
      ))}

      <AppText style={styles.section} weight="bold">
        Invoices
      </AppText>
      {(data?.items || []).length === 0 && !query.isLoading && !query.isError ? (
        <AppText color="secondary" variant="caption">
          No paid orders yet.
        </AppText>
      ) : null}
      {(data?.items || []).map((row) => (
        <View
          key={row.id}
          style={[
            styles.card,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
            },
          ]}>
          <AppText variant="label" weight="semibold">
            {row.invoiceNo || 'Invoice'} · {formatInr(row.amount)}
          </AppText>
          <AppText color="secondary" variant="caption">
            {row.courseTitle} · {row.buyerName || 'Buyer'}
          </AppText>
          <AppText color="muted" variant="caption">
            GST {formatInr(row.gst)} · {formatWhen(row.paidAt)}
          </AppText>
        </View>
      ))}
    </SocialStackChrome>
  );
}

function Metric({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint: string;
}) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.metric,
        {
          backgroundColor: theme.colors.background,
          borderColor: theme.colors.border,
        },
      ]}>
      <AppText color="muted" variant="caption">
        {label}
      </AppText>
      <AppText weight="bold">{value}</AppText>
      <AppText color="secondary" numberOfLines={2} variant="caption">
        {hint}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  note: {
    marginBottom: vs(10),
  },
  metrics: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: s(8),
    marginBottom: vs(8),
  },
  metric: {
    flexGrow: 1,
    minWidth: s(100),
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(16),
    paddingHorizontal: s(12),
    paddingVertical: vs(10),
    gap: vs(2),
  },
  section: {
    marginTop: vs(12),
    marginBottom: vs(8),
  },
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(16),
    paddingHorizontal: s(14),
    paddingVertical: vs(12),
    gap: vs(3),
    marginBottom: vs(8),
  },
});
