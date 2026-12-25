/**
 * Universal search hits — same envelope as web `GET /search`.
 */

export type SearchKind =
  | 'person'
  | 'institute'
  | 'post'
  | 'course'
  | 'community';

export type SearchHit = {
  kind: SearchKind;
  id: string;
  title: string;
  subtitle: string;
  href: string;
  photoPath: string;
  role?: string;
  username?: string;
  slug?: string;
  price?: number;
};

export type SearchType =
  | 'all'
  | 'people'
  | 'posts'
  | 'courses'
  | 'communities'
  | 'institutes';

export type SearchResults = {
  q: string;
  type: SearchType;
  people: SearchHit[];
  posts: SearchHit[];
  courses: SearchHit[];
  communities: SearchHit[];
  institutes: SearchHit[];
  suggestions: SearchHit[];
  counts: {
    people: number;
    posts: number;
    courses: number;
    communities: number;
    institutes: number;
  };
};

export const SEARCH_TABS: Array<{ id: SearchType; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'people', label: 'People' },
  { id: 'posts', label: 'Posts' },
  { id: 'courses', label: 'Courses' },
  { id: 'communities', label: 'Communities' },
  { id: 'institutes', label: 'Institutes' },
];

export const SEARCH_KIND_LABEL: Record<SearchKind, string> = {
  person: 'Person',
  institute: 'Institute',
  post: 'Post',
  course: 'Course',
  community: 'Community',
};
