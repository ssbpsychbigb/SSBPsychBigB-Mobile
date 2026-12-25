/**
 * Universal search — people, posts, courses, communities, institutes.
 */

import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Clock, Search, X } from 'lucide-react-native';

import { useRootNavigate } from '@/app/navigation/useRootNavigate';
import { requireMemberProfileParams } from '@/features/profile/lib/require-member-profile';
import { SearchHitRow } from '@/features/search/components/SearchHitRow';
import { useUniversalSearchQuery } from '@/features/search/hooks/useUniversalSearchQuery';
import {
  clearRecentSearches,
  readRecentSearches,
  rememberSearch,
  removeRecentSearch,
} from '@/features/search/lib/recent-searches';
import {
  SEARCH_TABS,
  type SearchHit,
  type SearchType,
} from '@/features/search/types';
import { resolveFontFamily } from '@/shared/constants/fonts';
import { ms, s, vs } from '@/shared/lib/responsive';
import { useTheme } from '@/shared/theme';
import { AppText, SocialStackChrome, Spinner } from '@/shared/ui';
import { showToast } from '@/shared/ui/toast';

const SECTION_ORDER: Array<{ key: Exclude<SearchType, 'all'>; title: string }> = [
  { key: 'people', title: 'People' },
  { key: 'institutes', title: 'Institutes' },
  { key: 'courses', title: 'Courses' },
  { key: 'communities', title: 'Communities' },
  { key: 'posts', title: 'Posts' },
];

export function SearchScreen() {
  const theme = useTheme();
  const goRoot = useRootNavigate();
  const [draft, setDraft] = useState('');
  const [query, setQuery] = useState('');
  const [type, setType] = useState<SearchType>('all');
  const [recents, setRecents] = useState(readRecentSearches);

  useEffect(() => {
    const timer = setTimeout(() => setQuery(draft.trim()), 300);
    return () => clearTimeout(timer);
  }, [draft]);

  const ready = query.length >= 2;
  const search = useUniversalSearchQuery(query, type);
  const data = search.data;

  useEffect(() => {
    if (ready) {
      setRecents(rememberSearch(query));
    }
  }, [query, ready]);

  const sections = useMemo(() => {
    if (!data) {
      return [];
    }
    return SECTION_ORDER.map((section) => ({
      ...section,
      items: data[section.key] ?? [],
    })).filter((section) => {
      if (type !== 'all' && section.key !== type) {
        return false;
      }
      return section.items.length > 0;
    });
  }, [data, type]);

  const empty = ready && !search.isPending && !search.isError && sections.length === 0;
  const showRecents = draft.trim().length < 2 && recents.length > 0;

  const openHit = (hit: SearchHit) => {
    if (hit.kind === 'person' || hit.kind === 'institute') {
      const params = requireMemberProfileParams(hit.username, hit.title);
      if (params) {
        goRoot('MemberProfile', params);
      }
      return;
    }
    if (hit.kind === 'post') {
      goRoot('PostDetail', { postId: hit.id });
      return;
    }
    if (hit.kind === 'course') {
      if (!hit.slug) {
        showToast.error('Course unavailable', 'This course has no public page yet.');
        return;
      }
      goRoot('CourseDetail', { slug: hit.slug });
      return;
    }
    if (!hit.slug) {
      showToast.error('Club unavailable', 'This community has no public page yet.');
      return;
    }
    goRoot('ClubHome', { slug: hit.slug });
  };

  const applyRecent = (value: string) => {
    setDraft(value);
    setQuery(value.trim());
  };

  return (
    <SocialStackChrome
      subtitle="People, posts, courses, and clubs"
      title="Search">
      <View
        style={[
          styles.field,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
        ]}>
        <Search color={theme.colors.textMuted} size={ms(18)} strokeWidth={2} />
        <TextInput
          accessibilityLabel="Search"
          autoFocus
          onChangeText={setDraft}
          multiline={false}
          placeholder="Search BIGB"
          placeholderTextColor={theme.colors.textMuted}
          returnKeyType="search"
          style={[
            styles.input,
            { color: theme.colors.text, fontFamily: resolveFontFamily('regular') },
          ]}
          value={draft}
        />
        {draft ? (
          <Pressable
            accessibilityLabel="Clear search"
            hitSlop={ms(8)}
            onPress={() => {
              setDraft('');
              setQuery('');
            }}
            style={styles.clear}>
            <X color={theme.colors.textMuted} size={ms(16)} strokeWidth={2.2} />
          </Pressable>
        ) : null}
      </View>

      <View style={styles.chips}>
        {SEARCH_TABS.map((item) => {
          const active = type === item.id;
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              key={item.id}
              onPress={() => setType(item.id)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? theme.colors.primary : theme.colors.background,
                  borderColor: active ? theme.colors.primary : theme.colors.border,
                },
              ]}>
              <AppText
                color={active ? 'inverse' : 'secondary'}
                numberOfLines={1}
                variant="caption"
                weight="semibold">
                {item.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      {showRecents ? (
        <View style={styles.recents}>
          <View style={styles.recentHead}>
            <AppText variant="label" weight="semibold">
              Recent
            </AppText>
            <Pressable
              accessibilityRole="button"
              hitSlop={ms(8)}
              onPress={() => {
                clearRecentSearches();
                setRecents([]);
              }}>
              <AppText color="brand" variant="caption" weight="semibold">
                Clear
              </AppText>
            </Pressable>
          </View>
          {recents.map((item) => (
            <View key={item} style={styles.recentRow}>
              <Pressable
                accessibilityRole="button"
                onPress={() => applyRecent(item)}
                style={styles.recentMain}>
                <Clock color={theme.colors.textMuted} size={ms(16)} strokeWidth={2} />
                <AppText numberOfLines={1} style={styles.recentText} variant="body">
                  {item}
                </AppText>
              </Pressable>
              <Pressable
                accessibilityLabel={`Remove ${item}`}
                hitSlop={ms(8)}
                onPress={() => setRecents(removeRecentSearch(item))}
                style={styles.clear}>
                <X color={theme.colors.textMuted} size={ms(14)} strokeWidth={2.2} />
              </Pressable>
            </View>
          ))}
        </View>
      ) : null}

      {!ready && !showRecents ? (
        <View
          style={[
            styles.empty,
            { backgroundColor: theme.colors.background, borderColor: theme.colors.border },
          ]}>
          <View style={[styles.emptyIcon, { backgroundColor: theme.colors.primaryMuted }]}>
            <Search color={theme.colors.primary} size={ms(22)} />
          </View>
          <AppText style={styles.center} variant="subtitle" weight="bold">
            Start a search
          </AppText>
          <AppText color="secondary" style={styles.center} variant="body">
            Type at least two letters. Try a name, a course, a club, or a word from a post.
          </AppText>
        </View>
      ) : null}

      {ready && search.isPending ? (
        <View style={styles.state}>
          <Spinner size="small" />
        </View>
      ) : null}

      {ready && search.isError ? (
        <Pressable onPress={() => void search.refetch()} style={styles.state}>
          <AppText variant="caption" weight="semibold">
            Could not search. Tap to try again.
          </AppText>
        </Pressable>
      ) : null}

      {empty ? (
        <View
          style={[
            styles.empty,
            { backgroundColor: theme.colors.background, borderColor: theme.colors.border },
          ]}>
          <AppText style={styles.center} variant="subtitle" weight="bold">
            No results for “{query}”
          </AppText>
          <AppText color="secondary" style={styles.center} variant="body">
            Try another spelling, a course title, or an @username.
          </AppText>
        </View>
      ) : null}

      {sections.map((section) => (
        <View key={section.key} style={styles.section}>
          {type === 'all' ? (
            <View style={styles.sectionHead}>
              <AppText color="muted" variant="caption" weight="semibold">
                {section.title.toUpperCase()}
              </AppText>
              {section.items.length >= 5 ? (
                <Pressable
                  accessibilityRole="button"
                  hitSlop={ms(8)}
                  onPress={() => setType(section.key)}>
                  <AppText color="brand" variant="caption" weight="semibold">
                    See all
                  </AppText>
                </Pressable>
              ) : null}
            </View>
          ) : null}
          {section.items.map((hit) => (
            <SearchHitRow
              hit={hit}
              key={`${hit.kind}-${hit.id}`}
              onPress={() => openHit(hit)}
            />
          ))}
        </View>
      ))}
    </SocialStackChrome>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(8),
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(999),
    paddingHorizontal: s(14),
    minHeight: vs(48),
    marginBottom: vs(12),
  },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: ms(44),
    fontSize: ms(15),
    paddingVertical: vs(8),
  },
  clear: {
    width: ms(28),
    height: ms(28),
    alignItems: 'center',
    justifyContent: 'center',
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: s(8),
    marginBottom: vs(12),
  },
  chip: {
    borderWidth: 1,
    borderRadius: ms(18),
    paddingHorizontal: s(12),
    paddingVertical: vs(6),
    minHeight: ms(36),
    alignItems: 'center',
    justifyContent: 'center',
  },
  recents: {
    gap: vs(4),
    marginBottom: vs(8),
  },
  recentHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: vs(4),
  },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: ms(44),
  },
  recentMain: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(10),
    paddingVertical: vs(8),
  },
  recentText: {
    flex: 1,
    minWidth: 0,
  },
  empty: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(20),
    padding: ms(20),
    alignItems: 'center',
    gap: ms(8),
    marginTop: vs(8),
  },
  emptyIcon: {
    width: ms(52),
    height: ms(52),
    borderRadius: ms(26),
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: vs(4),
  },
  center: {
    textAlign: 'center',
  },
  state: {
    minHeight: vs(72),
    alignItems: 'center',
    justifyContent: 'center',
  },
  section: {
    marginBottom: vs(10),
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: vs(4),
    gap: s(8),
  },
});
