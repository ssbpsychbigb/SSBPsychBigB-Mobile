/**
 * App-wide post share sheet. Any Share tap opens this host.
 */

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { PostShareSheet } from '@/features/feed/components/PostShareSheet';

type PostShareContextValue = {
  openShare: (postId: string) => void;
};

const PostShareContext = createContext<PostShareContextValue | null>(null);

export function PostShareProvider({ children }: { children: ReactNode }) {
  const [postId, setPostId] = useState<string | null>(null);
  const openShare = useCallback((id: string) => {
    setPostId(id);
  }, []);
  const close = useCallback(() => setPostId(null), []);
  const value = useMemo(() => ({ openShare }), [openShare]);

  return (
    <PostShareContext.Provider value={value}>
      {children}
      <PostShareSheet onClose={close} postId={postId} />
    </PostShareContext.Provider>
  );
}

export function usePostShare() {
  const ctx = useContext(PostShareContext);
  if (!ctx) {
    throw new Error('usePostShare must be used inside PostShareProvider');
  }
  return ctx;
}
