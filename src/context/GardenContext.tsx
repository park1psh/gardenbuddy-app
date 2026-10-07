import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { useAuth } from '@/context/AuthContext';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { CommunityComment, CommunityPost, Crop, CropStage, GardenTask, JournalEntry } from '@/types';

type GardenData = { crops: Crop[]; tasks: GardenTask[]; entries: JournalEntry[]; posts: CommunityPost[]; comments: CommunityComment[]; likedPostIds: string[] };
type CommunityPhoto = { uri: string; base64?: string | null; mimeType?: string | null };
type GardenValue = GardenData & {
  ready: boolean;
  addCrop: (name: string, variety: string) => void;
  removeCrop: (id: string) => void;
  adjustCrop: (id: string, change: number) => void;
  recordHarvest: (id: string, kilograms: number) => void;
  setStage: (id: string, stage: CropStage) => void;
  addTask: (title: string, cropName: string) => void;
  toggleTask: (id: string) => void;
  addEntry: (title: string, cropName: string, imageUri: string) => void;
  addPost: (category: CommunityPost['category'], title: string, content: string, region?: string, photo?: CommunityPhoto | null) => Promise<string | null>;
  toggleLike: (postId: string) => void;
  addComment: (postId: string, content: string) => Promise<string | null>;
};

const GardenContext = createContext<GardenValue | null>(null);
const initialData: GardenData = {
  crops: [
    { id: 'tomato', name: '방울토마토', variety: '대추방울 · 12번 두둑', stage: '생장', progress: 66, plantedAt: '2026-09-01', harvestKg: 2.4 },
    { id: 'lettuce', name: '청상추', variety: '청치마 · 13번 두둑', stage: '생장', progress: 82, plantedAt: '2026-09-15', harvestKg: 1.8 },
  ],
  tasks: [
    { id: 'water', title: '아침 물주기', cropName: '방울토마토', done: false },
    { id: 'leaves', title: '시든 잎 정리', cropName: '청상추', done: true },
    { id: 'check', title: '배수로 확인', cropName: '텃밭 전체', done: false },
  ],
  entries: [
    { id: 'entry-1', title: '첫 열매가 맺혔어요!', cropName: '방울토마토', imageUri: 'https://images.unsplash.com/photo-1546094096-0df4bcaaa337?w=800&q=85', createdAt: '2026-10-07T09:00:00.000Z' },
    { id: 'entry-2', title: '잎이 한층 풍성해졌어요', cropName: '청상추', imageUri: 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=800&q=85', createdAt: '2026-10-03T09:00:00.000Z' },
  ],
  posts: [
    { id: 'post-1', category: '재배 질문', title: '토마토 잎이 말리는데 물이 부족한 걸까요?', content: '며칠 전부터 잎 끝이 안쪽으로 말려요. 물은 매일 주고 있습니다.', author: '초보농부', region: '양평군', comments: 2, likes: 12, createdAt: '2026-10-07T08:00:00.000Z' },
    { id: 'post-2', category: '수확 자랑', title: '주말농장 첫 고구마 수확했어요 🍠', content: '올해 첫 수확이라 정말 뿌듯합니다!', author: '햇살가득', region: '남양주시', comments: 1, likes: 8, createdAt: '2026-10-06T08:00:00.000Z' },
  ],
  comments: [
    { id: 'comment-1', postId: 'post-1', author: '햇살가득', content: '한낮에만 말리면 고온 스트레스일 수 있어요. 잎 뒷면도 한번 살펴보세요!', createdAt: '2026-10-07T08:30:00.000Z' },
    { id: 'comment-2', postId: 'post-1', author: '주말텃밭러', content: '흙이 계속 젖어 있지는 않은지도 확인해 보세요.', createdAt: '2026-10-07T09:10:00.000Z' },
    { id: 'comment-3', postId: 'post-2', author: '초보농부', content: '축하드려요! 고구마가 정말 실해 보이네요 🍠', createdAt: '2026-10-06T09:00:00.000Z' },
  ],
  likedPostIds: [],
};

const base64Alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function decodeBase64(value: string) {
  const source = value.replace(/^data:[^;]+;base64,/, '').replace(/\s/g, '');
  const padding = source.endsWith('==') ? 2 : source.endsWith('=') ? 1 : 0;
  const bytes = new Uint8Array(Math.floor((source.length * 3) / 4) - padding);
  let outputIndex = 0;
  for (let index = 0; index < source.length; index += 4) {
    const a = base64Alphabet.indexOf(source[index] ?? 'A');
    const b = base64Alphabet.indexOf(source[index + 1] ?? 'A');
    const c = base64Alphabet.indexOf(source[index + 2] ?? 'A');
    const d = base64Alphabet.indexOf(source[index + 3] ?? 'A');
    const block = (a << 18) | (b << 12) | ((c < 0 ? 0 : c) << 6) | (d < 0 ? 0 : d);
    if (outputIndex < bytes.length) bytes[outputIndex++] = (block >> 16) & 255;
    if (outputIndex < bytes.length) bytes[outputIndex++] = (block >> 8) & 255;
    if (outputIndex < bytes.length) bytes[outputIndex++] = block & 255;
  }
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

export function GardenProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const storageKey = `gardenbuddy.data.${user?.id ?? 'guest'}`;
  const [data, setData] = useState<GardenData>(initialData);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    setReady(false);
    AsyncStorage.getItem(storageKey)
      .then((stored) => {
        if (!alive) return;
        if (stored) {
          const parsed = JSON.parse(stored) as Partial<GardenData>;
          setData({ ...initialData, ...parsed, comments: parsed.comments ?? [], likedPostIds: parsed.likedPostIds ?? [] });
        } else setData(initialData);
      })
      .catch(() => { if (alive) setData(initialData); })
      .finally(() => { if (alive) setReady(true); });
    return () => { alive = false; };
  }, [storageKey]);

  useEffect(() => {
    if (!ready || !isSupabaseConfigured || !supabase || !user || user.id.startsWith('demo:')) return;
    let alive = true;
    void (async () => {
      const { data: rows, error } = await supabase.from('community_posts').select('*').order('created_at', { ascending: false }).limit(50);
      if (!alive || error || !rows) return;
      const posts: CommunityPost[] = rows.map((row: any) => ({ id: row.id, category: row.category, title: row.title, content: row.content ?? '', author: row.author ?? '가드너', region: row.region ?? '우리 동네', comments: row.comments ?? 0, likes: row.likes ?? 0, imageUri: row.image_url ?? undefined, createdAt: row.created_at }));
      let comments: CommunityComment[] = [];
      if (posts.length) {
        const { data: commentRows } = await supabase.from('community_comments').select('*').in('post_id', posts.map((post) => post.id)).order('created_at', { ascending: true });
        comments = (commentRows ?? []).map((row: any) => ({ id: row.id, postId: row.post_id, author: row.author ?? '가드너', content: row.content, createdAt: row.created_at }));
      }
      if (!alive) return;
      setData((current) => {
        const localLikes = new Map(current.posts.map((post) => [post.id, post.likes ?? 0]));
        const next = { ...current, posts: posts.map((post) => ({ ...post, likes: localLikes.get(post.id) ?? post.likes ?? 0 })), comments };
        void AsyncStorage.setItem(storageKey, JSON.stringify(next));
        return next;
      });
    })();
    return () => { alive = false; };
  }, [storageKey, user?.id, ready]);

  const update = useCallback((mutate: (current: GardenData) => GardenData) => {
    setData((current) => {
      const next = mutate(current);
      void AsyncStorage.setItem(storageKey, JSON.stringify(next));
      return next;
    });
  }, [storageKey]);

  const value = useMemo<GardenValue>(() => ({
    ...data,
    ready,
    addCrop: (name, variety) => update((current) => ({ ...current, crops: [{ id: `${Date.now()}`, name: name.trim(), variety: variety.trim() || '일반 품종', stage: '발아', progress: 5, plantedAt: new Date().toISOString(), harvestKg: 0 }, ...current.crops] })),
    removeCrop: (id) => update((current) => ({ ...current, crops: current.crops.filter((crop) => crop.id !== id) })),
    adjustCrop: (id, change) => update((current) => ({ ...current, crops: current.crops.map((crop) => crop.id === id ? { ...crop, progress: Math.max(0, Math.min(100, crop.progress + change)) } : crop) })),
    recordHarvest: (id, kilograms) => update((current) => ({ ...current, crops: current.crops.map((crop) => crop.id === id ? { ...crop, harvestKg: Number(((crop.harvestKg ?? 0) + kilograms).toFixed(1)) } : crop) })),
    setStage: (id, stage) => update((current) => ({ ...current, crops: current.crops.map((crop) => crop.id === id ? { ...crop, stage, progress: stage === '수확' ? 100 : crop.progress } : crop) })),
    addTask: (title, cropName) => update((current) => ({ ...current, tasks: [{ id: `${Date.now()}`, title: title.trim(), cropName, done: false }, ...current.tasks] })),
    toggleTask: (id) => update((current) => ({ ...current, tasks: current.tasks.map((task) => task.id === id ? { ...task, done: !task.done } : task) })),
    addEntry: (title, cropName, imageUri) => update((current) => ({ ...current, entries: [{ id: `${Date.now()}`, title: title.trim(), cropName, imageUri, createdAt: new Date().toISOString() }, ...current.entries] })),
    addPost: async (category, title, content, region = '양평군', photo = null) => {
      const author = user?.email?.split('@')[0] || '가드너';
      const createdAt = new Date().toISOString();
      if (supabase && user && !user.id.startsWith('demo:')) {
        let imageUrl: string | undefined;
        if (photo) {
          if (!photo.base64) return '사진 데이터를 읽지 못했어요. 사진을 다시 선택해 주세요.';
          const extension = photo.mimeType?.includes('png') ? 'png' : photo.mimeType?.includes('webp') ? 'webp' : 'jpg';
          const path = `${user.id}/${Date.now()}.${extension}`;
          const { error: uploadError } = await supabase.storage.from('community-photos').upload(path, decodeBase64(photo.base64), { contentType: photo.mimeType ?? 'image/jpeg', cacheControl: '3600', upsert: false });
          if (uploadError) return `사진 업로드에 실패했어요. Supabase 사진 저장소 설정을 확인해 주세요. (${uploadError.message})`;
          imageUrl = supabase.storage.from('community-photos').getPublicUrl(path).data.publicUrl;
        }
        const { data: row, error } = await supabase.from('community_posts').insert({ user_id: user.id, category, title: title.trim(), content: content.trim(), author, region, image_url: imageUrl ?? null }).select('id, created_at').single();
        if (error || !row) return `게시물을 공유하지 못했어요. ${error?.message ?? '잠시 후 다시 시도해 주세요.'}`;
        const post: CommunityPost = { id: row.id, category, title: title.trim(), content: content.trim(), author, region, comments: 0, likes: 0, imageUri: imageUrl, createdAt: row.created_at ?? createdAt };
        update((current) => ({ ...current, posts: [post, ...current.posts] }));
        return null;
      }
      const post: CommunityPost = { id: `${Date.now()}`, category, title: title.trim(), content: content.trim(), author, region, comments: 0, likes: 0, imageUri: photo?.uri, createdAt };
      update((current) => ({ ...current, posts: [post, ...current.posts] }));
      return null;
    },
    toggleLike: (postId) => update((current) => {
      const wasLiked = current.likedPostIds.includes(postId);
      return {
        ...current,
        likedPostIds: wasLiked ? current.likedPostIds.filter((id) => id !== postId) : [...current.likedPostIds, postId],
        posts: current.posts.map((post) => post.id === postId ? { ...post, likes: Math.max(0, (post.likes ?? 0) + (wasLiked ? -1 : 1)) } : post),
      };
    }),
    addComment: async (postId, content) => {
      const trimmed = content.trim();
      if (!trimmed) return '댓글 내용을 입력해 주세요.';
      const author = user?.email?.split('@')[0] || '가드너';
      const createdAt = new Date().toISOString();
      if (supabase && user && !user.id.startsWith('demo:')) {
        const { data: row, error } = await supabase.from('community_comments').insert({ post_id: postId, user_id: user.id, author, content: trimmed }).select('id, created_at').single();
        if (error || !row) return `댓글을 등록하지 못했어요. ${error?.message ?? '잠시 후 다시 시도해 주세요.'}`;
        const comment: CommunityComment = { id: row.id, postId, author, content: trimmed, createdAt: row.created_at ?? createdAt };
        update((current) => ({ ...current, comments: [...current.comments, comment], posts: current.posts.map((post) => post.id === postId ? { ...post, comments: post.comments + 1 } : post) }));
        return null;
      }
      const comment: CommunityComment = { id: `${Date.now()}`, postId, author, content: trimmed, createdAt };
      update((current) => ({ ...current, comments: [...current.comments, comment], posts: current.posts.map((post) => post.id === postId ? { ...post, comments: post.comments + 1 } : post) }));
      return null;
    },
  }), [data, ready, update, user?.email, user?.id]);

  return <GardenContext.Provider value={value}>{children}</GardenContext.Provider>;
}

export function useGarden() {
  const value = useContext(GardenContext);
  if (!value) throw new Error('useGarden must be used inside GardenProvider');
  return value;
}
