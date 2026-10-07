import { useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { COLORS } from '@/theme';
import { useGarden } from '@/context/GardenContext';
import { useAuth } from '@/context/AuthContext';
import type { CommunityPost } from '@/types';

const categories: CommunityPost['category'][] = ['재배 질문', '수확 자랑', '정보 공유'];
const filters = ['동네생활', ...categories] as const;
type FeedSort = '최신순' | '인기순';
type PhotoDraft = { uri: string; base64: string | null; mimeType: string | null };

function relativeTime(value: string) {
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 60000));
  if (minutes < 1) return '방금 전';
  if (minutes < 60) return `${minutes}분 전`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}시간 전`;
  return new Intl.DateTimeFormat('ko-KR', { month: 'numeric', day: 'numeric' }).format(new Date(value));
}

export default function CommunityScreen() {
  const garden = useGarden();
  const { signOut, configured } = useAuth();
  const [composerOpen, setComposerOpen] = useState(false);
  const [regionModal, setRegionModal] = useState(false);
  const [category, setCategory] = useState<CommunityPost['category']>('재배 질문');
  const [filter, setFilter] = useState<(typeof filters)[number]>('동네생활');
  const [sortMode, setSortMode] = useState<FeedSort>('최신순');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [photo, setPhoto] = useState<PhotoDraft | null>(null);
  const [posting, setPosting] = useState(false);
  const regions = ['양평군', '남양주시', '서울 근교', '전체 지역'];
  const [selectedRegion, setSelectedRegion] = useState('양평군');
  const [commentPostId, setCommentPostId] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');
  const [commentBusy, setCommentBusy] = useState(false);
  const [postError, setPostError] = useState('');

  const selectedPost = garden.posts.find((post) => post.id === commentPostId) ?? null;
  const postComments = useMemo(() => garden.comments.filter((comment) => comment.postId === commentPostId), [garden.comments, commentPostId]);
  const visiblePosts = garden.posts
    .filter((post) => (filter === '동네생활' || post.category === filter) && (selectedRegion === '전체 지역' || post.region === selectedRegion))
    .sort((a, b) => sortMode === '인기순' ? (b.likes ?? 0) - (a.likes ?? 0) || b.comments - a.comments : new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const harvest = garden.crops.reduce((sum, crop) => sum + (crop.harvestKg ?? 0), 0);

  const pickPhoto = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('사진 권한이 필요해요', '커뮤니티 글에 사진을 첨부하려면 사진 보관함 접근을 허용해 주세요.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [4, 3], quality: 0.72, base64: true, exif: false });
      if (!result.canceled) {
        const asset = result.assets[0];
        setPhoto({ uri: asset.uri, base64: asset.base64 ?? null, mimeType: asset.mimeType ?? 'image/jpeg' });
        setPostError('');
      }
    } catch {
      Alert.alert('사진을 열지 못했어요', '잠시 후 다시 사진을 선택해 주세요.');
    }
  };

  const openComposer = () => {
    setPostError('');
    setComposerOpen(true);
  };
  const closeComposer = () => {
    if (posting) return;
    setComposerOpen(false);
    setPostError('');
  };
  const submitPost = async () => {
    if (!title.trim()) { Alert.alert('제목을 입력해 주세요.'); return; }
    setPosting(true);
    setPostError('');
    try {
      const message = await garden.addPost(category, title, body, selectedRegion, photo);
      if (message) { setPostError(message); return; }
      setTitle('');
      setBody('');
      setPhoto(null);
      setFilter('동네생활');
      setComposerOpen(false);
    } catch (error) {
      setPostError(error instanceof Error ? error.message : '게시물을 저장하지 못했어요.');
    } finally {
      setPosting(false);
    }
  };

  const submitComment = async () => {
    if (!commentPostId) return;
    if (!commentText.trim()) { Alert.alert('댓글 내용을 입력해 주세요.'); return; }
    setCommentBusy(true);
    try {
      const message = await garden.addComment(commentPostId, commentText);
      if (message) { Alert.alert('댓글 등록 안내', message); return; }
      setCommentText('');
    } catch (error) {
      Alert.alert('댓글 등록 실패', error instanceof Error ? error.message : '잠시 후 다시 시도해 주세요.');
    } finally {
      setCommentBusy(false);
    }
  };

  const logout = () => Alert.alert('로그아웃', '가든 버디에서 로그아웃할까요?', [
    { text: '취소', style: 'cancel' },
    { text: '로그아웃', style: 'destructive', onPress: async () => { await signOut(); router.replace('/auth'); } },
  ]);

  return <SafeAreaView style={styles.safe} edges={['top']}>
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
      <View style={styles.brandRow}><View style={styles.brandIcon}><Ionicons name="leaf" size={16} color="white" /></View><Text style={styles.brand}>GardenBuddy</Text><View style={{ flex: 1 }} /><Pressable accessibilityRole="button" accessibilityLabel="로그아웃" hitSlop={8} onPress={logout} style={styles.profile}><Ionicons name="person-circle-outline" size={23} color={COLORS.greenDark} /></Pressable></View>
      <View style={styles.header}>
        <View><Text style={styles.eyebrow}>GARDEN COMMUNITY</Text><Text style={styles.title}>이웃 가드너</Text></View>
      </View>
      <Text style={styles.sub}>우리 동네의 재배 노하우와 수확 소식을 나눠요.</Text>

      <Pressable accessibilityRole="button" accessibilityLabel="동네 지역 선택" onPress={() => setRegionModal(true)} style={styles.regionRow}>
        <Ionicons name="location" size={16} color={COLORS.green} />
        <View><Text style={styles.regionKicker}>내 동네</Text><Text style={styles.regionText}>{selectedRegion === '전체 지역' ? selectedRegion : `경기도 ${selectedRegion}`}</Text></View>
        <View style={{ flex: 1 }} /><Text style={styles.regionChangeText}>동네 바꾸기</Text><Ionicons name="chevron-down" size={14} color={COLORS.green} />
      </Pressable>

      <View style={styles.localSummary}><View style={styles.summaryIcon}><Ionicons name="leaf" size={16} color={COLORS.greenDark} /></View><View style={{ flex: 1 }}><Text style={styles.summaryTitle}>이번 시즌 내 수확</Text><Text style={styles.summarySub}>{harvest.toFixed(1)}kg · {configured ? '이웃과 함께 키우는 중' : '내 기기에 기록된 수확량'}</Text></View><Pressable accessibilityRole="button" onPress={() => router.push('/farm')} style={styles.manageButton}><Text style={styles.manageText}>내 밭 보기</Text></Pressable></View>

      <View style={styles.sectionHead}><View><Text style={styles.sectionTitle}>동네 텃밭 이야기</Text><Text style={styles.sectionSub}>가까운 이웃의 질문과 재배 소식</Text></View><Pressable accessibilityRole="button" hitSlop={6} onPress={openComposer} style={styles.write}><Ionicons name="create-outline" size={15} color="white" /><Text style={styles.writeText}>글쓰기</Text></Pressable></View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
        {filters.map((item) => <Pressable key={item} accessibilityRole="button" onPress={() => setFilter(item)} style={[styles.filterChip, filter === item && styles.filterChipOn]}><Text style={[styles.filterText, filter === item && styles.filterTextOn]}>{item}</Text></Pressable>)}
      </ScrollView>
      <View style={styles.sortRow}><Text style={styles.postCount}>게시글 {visiblePosts.length}</Text><View style={styles.sortChoices}>{(['최신순', '인기순'] as FeedSort[]).map((item) => <Pressable accessibilityRole="button" key={item} onPress={() => setSortMode(item)} style={[styles.sortChoice, sortMode === item && styles.sortChoiceOn]}><Text style={[styles.sortText, sortMode === item && styles.sortTextOn]}>{item}</Text></Pressable>)}</View></View>

      {visiblePosts.length ? visiblePosts.map((post) => {
        const liked = garden.likedPostIds.includes(post.id);
        return <View key={post.id} style={styles.postCard}>
          <View style={styles.postTop}><Text style={styles.category}>{post.category}</Text><Text style={styles.postRegion}>{post.region}</Text></View>
          <View style={styles.postMeta}><View style={styles.authorAvatar}><Ionicons name="person" size={12} color={COLORS.greenDark} /></View><Text style={styles.author}>{post.author}</Text><Text style={styles.metaDot}>·</Text><Text style={styles.date}>{relativeTime(post.createdAt)}</Text></View>
          <Text style={styles.postTitle}>{post.title}</Text>
          {post.content ? <Text style={styles.postBody}>{post.content}</Text> : null}
          {post.imageUri ? <Image source={{ uri: post.imageUri }} style={styles.postImage} resizeMode="cover" /> : null}
          <View style={styles.postActions}>
            <Pressable accessibilityRole="button" accessibilityLabel={liked ? '좋아요 취소' : '좋아요'} hitSlop={8} onPress={() => garden.toggleLike(post.id)} style={styles.postAction}><Ionicons name={liked ? 'heart' : 'heart-outline'} size={17} color={liked ? COLORS.coral : COLORS.muted} /><Text style={[styles.actionText, liked && { color: COLORS.coral }]}>좋아요 {post.likes ?? 0}</Text></Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={`${post.comments}개 댓글 보기`} hitSlop={8} onPress={() => { setCommentPostId(post.id); setCommentText(''); }} style={styles.postAction}><Ionicons name="chatbubble-ellipses-outline" size={16} color={COLORS.green} /><Text style={styles.actionText}>댓글 {post.comments}</Text></Pressable>
          </View>
        </View>;
      }) : <View style={styles.empty}><Text style={styles.emptyEmoji}>🌱</Text><Text style={styles.emptyTitle}>아직 이곳의 이야기가 없어요</Text><Text style={styles.emptyBody}>첫 재배 팁이나 질문을 이웃과 나눠보세요.</Text><Pressable accessibilityRole="button" onPress={openComposer} style={styles.emptyButton}><Text style={styles.emptyButtonText}>첫 글 쓰기</Text></Pressable></View>}

    </ScrollView>

    <Modal transparent visible={regionModal} animationType="slide" onRequestClose={() => setRegionModal(false)}>
      <View style={styles.shade}><Pressable style={StyleSheet.absoluteFill} onPress={() => setRegionModal(false)} /><View style={styles.regionSheet}><View style={styles.sheetHandle} /><View style={styles.sheetHeader}><View><Text style={styles.modalTitle}>동네 선택</Text><Text style={styles.regionModalSub}>선택한 지역의 텃밭 이야기를 모아볼게요.</Text></View><Pressable accessibilityRole="button" hitSlop={10} onPress={() => setRegionModal(false)}><Ionicons name="close" size={21} color={COLORS.ink} /></Pressable></View>{regions.map((region) => <Pressable accessibilityRole="button" key={region} onPress={() => { setSelectedRegion(region); setRegionModal(false); }} style={styles.regionOption}><View style={[styles.regionOptionIcon, selectedRegion === region && styles.regionOptionIconOn]}><Ionicons name="location" size={15} color={selectedRegion === region ? 'white' : COLORS.green} /></View><Text style={[styles.regionOptionText, selectedRegion === region && styles.regionOptionTextOn]}>{region === '전체 지역' ? region : `경기도 ${region}`}</Text><View style={{ flex: 1 }} />{selectedRegion === region ? <Ionicons name="checkmark-circle" size={19} color={COLORS.green} /> : null}</Pressable>)}</View></View>
    </Modal>

    <Modal transparent visible={composerOpen} animationType="slide" onRequestClose={closeComposer}>
      <View style={styles.shade}><KeyboardAvoidingView style={styles.keyboard} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.sheet}>
          <View style={styles.sheetHandle} />
          <View style={styles.sheetHeader}><Text style={styles.modalTitle}>동네 이야기 쓰기 ✍️</Text><Pressable accessibilityRole="button" hitSlop={10} disabled={posting} onPress={closeComposer}><Ionicons name="close" size={21} color={COLORS.ink} /></Pressable></View>
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={styles.sheetContent}>
            <Text style={styles.label}>글 종류</Text>
            <View style={styles.categoryRow}>{categories.map((item) => <Pressable key={item} accessibilityRole="button" onPress={() => setCategory(item)} style={[styles.categoryChip, category === item && styles.categoryChipOn]}><Text style={[styles.categoryChipText, category === item && styles.categoryChipTextOn]}>{item}</Text></Pressable>)}</View>
            <Text style={styles.label}>제목</Text><TextInput value={title} onChangeText={setTitle} placeholder="이웃에게 나눌 이야기를 적어주세요" style={styles.input} maxLength={120} returnKeyType="next" />
            <Text style={styles.label}>내용</Text><TextInput value={body} onChangeText={setBody} placeholder="재배 팁이나 질문을 자세히 써주세요" style={[styles.input, styles.multiline]} multiline textAlignVertical="top" maxLength={3000} />
            <Pressable accessibilityRole="button" onPress={pickPhoto} style={styles.photoButton}>{photo ? <><Image source={{ uri: photo.uri }} style={styles.photoPreview} /><View style={styles.photoOverlay}><Ionicons name="camera-reverse-outline" size={17} color="white" /><Text style={styles.photoOverlayText}>사진 바꾸기</Text></View></> : <><View style={styles.photoIcon}><Ionicons name="image-outline" size={20} color={COLORS.green} /></View><View style={{ flex: 1 }}><Text style={styles.photoTitle}>사진 첨부</Text><Text style={styles.photoHint}>작물 사진을 이웃에게 보여주세요</Text></View><Ionicons name="add-circle-outline" size={21} color={COLORS.green} /></>}</Pressable>
            {postError ? <Text style={styles.error}>{postError}</Text> : null}
            <View style={styles.modalActions}><Pressable accessibilityRole="button" disabled={posting} onPress={closeComposer} style={styles.cancel}><Text style={styles.cancelText}>취소</Text></Pressable><Pressable accessibilityRole="button" disabled={posting} onPress={submitPost} style={[styles.save, posting && { opacity: 0.65 }]}>{posting ? <ActivityIndicator size="small" color="white" /> : <Text style={styles.saveText}>게시하기</Text>}</Pressable></View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView></View>
    </Modal>

    <Modal transparent visible={Boolean(commentPostId)} animationType="slide" onRequestClose={() => setCommentPostId(null)}>
      <View style={styles.shade}><KeyboardAvoidingView style={styles.keyboard} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.commentSheet}>
          <View style={styles.sheetHandle} />
          <View style={styles.sheetHeader}><View><Text style={styles.modalTitle}>이야기와 댓글</Text><Text numberOfLines={1} style={styles.commentPostTitle}>{selectedPost?.title}</Text></View><Pressable accessibilityRole="button" hitSlop={10} onPress={() => setCommentPostId(null)}><Ionicons name="close" size={21} color={COLORS.ink} /></Pressable></View>
          <ScrollView style={styles.commentList} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 14 }}>
            {postComments.length ? postComments.map((comment) => <View key={comment.id} style={styles.commentCard}><View style={styles.commentAvatar}><Ionicons name="person" size={14} color={COLORS.greenDark} /></View><View style={{ flex: 1 }}><View style={styles.commentMeta}><Text style={styles.commentAuthor}>{comment.author}</Text><Text style={styles.commentDate}>{new Intl.DateTimeFormat('ko-KR', { month: 'numeric', day: 'numeric' }).format(new Date(comment.createdAt))}</Text></View><Text style={styles.commentBody}>{comment.content}</Text></View></View>) : <View style={styles.noComments}><Text style={styles.noCommentsText}>아직 댓글이 없어요. 첫 의견을 남겨보세요.</Text></View>}
          </ScrollView>
          <View style={styles.commentComposer}><TextInput value={commentText} onChangeText={setCommentText} placeholder="따뜻한 의견을 남겨주세요" style={styles.commentInput} maxLength={1000} returnKeyType="send" onSubmitEditing={submitComment} /><Pressable accessibilityRole="button" accessibilityLabel="댓글 보내기" disabled={commentBusy} onPress={submitComment} style={styles.sendButton}>{commentBusy ? <ActivityIndicator size="small" color="white" /> : <Ionicons name="send" size={16} color="white" />}</Pressable></View>
        </View>
      </KeyboardAvoidingView></View>
    </Modal>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.canvas }, content: { padding: 20, paddingBottom: 34 }, brandRow: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingTop: 7, paddingBottom: 12 }, brandIcon: { width: 27, height: 27, borderRadius: 10, backgroundColor: COLORS.green, alignItems: 'center', justifyContent: 'center' }, brand: { color: COLORS.greenDark, fontSize: 14, fontWeight: '900' }, header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, eyebrow: { color: COLORS.violet, fontWeight: '800', fontSize: 10, letterSpacing: 1.2, marginTop: 2 }, title: { color: COLORS.ink, fontSize: 27, fontWeight: '900', marginTop: 5 }, profile: { width: 36, height: 36, borderRadius: 12, backgroundColor: COLORS.lime, alignItems: 'center', justifyContent: 'center' }, sub: { color: COLORS.muted, fontSize: 12, marginTop: 6 },
  regionRow: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 49, backgroundColor: 'white', alignSelf: 'flex-start', paddingHorizontal: 11, borderRadius: 13, marginTop: 14, borderWidth: 1, borderColor: COLORS.line }, regionKicker: { color: COLORS.muted, fontSize: 7 }, regionText: { color: COLORS.ink, fontSize: 10, fontWeight: '900', marginTop: 2 }, regionChangeText: { color: COLORS.green, fontSize: 8, fontWeight: '900' },
  localSummary: { flexDirection: 'row', alignItems: 'center', gap: 9, padding: 11, borderRadius: 14, backgroundColor: '#EAF5E7', marginTop: 10 }, summaryIcon: { width: 32, height: 32, borderRadius: 11, backgroundColor: 'white', alignItems: 'center', justifyContent: 'center' }, summaryTitle: { color: COLORS.ink, fontSize: 9, fontWeight: '900' }, summarySub: { color: COLORS.muted, fontSize: 8, marginTop: 3 },
  manageButton: { marginLeft: 'auto', minHeight: 36, justifyContent: 'center', paddingHorizontal: 9, backgroundColor: COLORS.greenLight, borderRadius: 10 }, manageText: { color: COLORS.greenDark, fontSize: 10, fontWeight: '800' },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 20, marginBottom: 10 }, sectionTitle: { color: COLORS.ink, fontSize: 17, fontWeight: '900' }, sectionSub: { color: COLORS.muted, fontSize: 9, marginTop: 3 }, write: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, minHeight: 40, backgroundColor: COLORS.coral, borderRadius: 12, paddingHorizontal: 12 }, writeText: { color: 'white', fontSize: 10, fontWeight: '900' }, filterRow: { gap: 7, paddingBottom: 9 }, filterChip: { minHeight: 35, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 18, backgroundColor: 'white', borderWidth: 1, borderColor: COLORS.line }, filterChipOn: { backgroundColor: COLORS.greenDark, borderColor: COLORS.greenDark }, filterText: { color: COLORS.muted, fontSize: 9, fontWeight: '700' }, filterTextOn: { color: 'white' },
  sortRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 9 }, postCount: { color: COLORS.muted, fontSize: 8, fontWeight: '700' }, sortChoices: { flexDirection: 'row', gap: 5 }, sortChoice: { minHeight: 26, justifyContent: 'center', paddingHorizontal: 8, borderRadius: 9, backgroundColor: '#EAEFE8' }, sortChoiceOn: { backgroundColor: COLORS.greenLight }, sortText: { color: COLORS.muted, fontSize: 8 }, sortTextOn: { color: COLORS.greenDark, fontWeight: '900' },
  postCard: { padding: 14, backgroundColor: 'white', borderRadius: 17, borderWidth: 1, borderColor: COLORS.line, marginBottom: 10 }, postTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, category: { color: COLORS.violet, fontSize: 9, fontWeight: '900', backgroundColor: COLORS.lavender, paddingHorizontal: 8, paddingVertical: 5, borderRadius: 8 }, postRegion: { color: COLORS.green, fontSize: 9, fontWeight: '800' }, postTitle: { color: COLORS.ink, fontSize: 13, fontWeight: '900', lineHeight: 19, marginTop: 9 }, postBody: { color: COLORS.muted, fontSize: 11, lineHeight: 17, marginTop: 5 }, postImage: { width: '100%', height: 190, borderRadius: 13, backgroundColor: COLORS.mint, marginTop: 11 }, postMeta: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 }, authorAvatar: { width: 24, height: 24, borderRadius: 9, backgroundColor: COLORS.greenLight, alignItems: 'center', justifyContent: 'center' }, author: { color: COLORS.ink, fontSize: 9, fontWeight: '800' }, metaDot: { color: COLORS.muted, fontSize: 9 }, date: { color: COLORS.muted, fontSize: 9 }, postActions: { flexDirection: 'row', alignItems: 'center', gap: 18, borderTopWidth: 1, borderTopColor: COLORS.line, marginTop: 11, paddingTop: 9 }, postAction: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 34, paddingHorizontal: 2 }, actionText: { color: COLORS.muted, fontSize: 10, fontWeight: '700' },
  empty: { alignItems: 'center', padding: 25, backgroundColor: 'white', borderRadius: 17, borderWidth: 1, borderColor: COLORS.line }, emptyEmoji: { fontSize: 32 }, emptyTitle: { color: COLORS.ink, fontSize: 13, fontWeight: '900', marginTop: 9 }, emptyBody: { color: COLORS.muted, fontSize: 10, marginTop: 5, textAlign: 'center' }, emptyButton: { minHeight: 39, justifyContent: 'center', backgroundColor: COLORS.green, paddingHorizontal: 16, borderRadius: 11, marginTop: 13 }, emptyButtonText: { color: 'white', fontSize: 10, fontWeight: '900' },
  regionSheet: { backgroundColor: 'white', borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingHorizontal: 20, paddingBottom: 25 }, regionModalSub: { color: COLORS.muted, fontSize: 9, marginTop: 4 }, regionOption: { minHeight: 53, flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: 1, borderBottomColor: COLORS.line }, regionOptionIcon: { width: 31, height: 31, borderRadius: 10, backgroundColor: COLORS.greenLight, alignItems: 'center', justifyContent: 'center' }, regionOptionIconOn: { backgroundColor: COLORS.green }, regionOptionText: { color: COLORS.ink, fontSize: 10, fontWeight: '700' }, regionOptionTextOn: { color: COLORS.greenDark, fontWeight: '900' },
  shade: { flex: 1, backgroundColor: '#14261977', justifyContent: 'flex-end' }, keyboard: { flex: 1, width: '100%', justifyContent: 'flex-end' }, sheet: { maxHeight: '94%', backgroundColor: 'white', borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingHorizontal: 20, paddingBottom: 18 }, sheetHandle: { width: 42, height: 5, borderRadius: 4, backgroundColor: '#CFD8CF', alignSelf: 'center', marginTop: 10, marginBottom: 13 }, sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }, modalTitle: { color: COLORS.ink, fontSize: 18, fontWeight: '900' }, sheetContent: { paddingBottom: 12 }, label: { color: COLORS.ink, fontSize: 11, fontWeight: '900', marginTop: 15, marginBottom: 8 }, categoryRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 }, categoryChip: { minHeight: 36, justifyContent: 'center', borderRadius: 10, paddingHorizontal: 10, backgroundColor: COLORS.canvas, borderWidth: 1, borderColor: COLORS.line }, categoryChipOn: { backgroundColor: COLORS.violet, borderColor: COLORS.violet }, categoryChipText: { color: COLORS.muted, fontSize: 9, fontWeight: '800' }, categoryChipTextOn: { color: 'white' }, input: { minHeight: 46, borderRadius: 12, borderColor: COLORS.line, borderWidth: 1, backgroundColor: COLORS.canvas, paddingHorizontal: 12, color: COLORS.ink, fontSize: 11 }, multiline: { height: 92, paddingTop: 12, textAlignVertical: 'top' }, photoButton: { minHeight: 66, flexDirection: 'row', alignItems: 'center', gap: 11, padding: 9, borderRadius: 13, borderWidth: 1, borderColor: COLORS.line, backgroundColor: '#FBFCFA', marginTop: 13, overflow: 'hidden' }, photoIcon: { width: 41, height: 41, borderRadius: 13, backgroundColor: COLORS.mint, alignItems: 'center', justifyContent: 'center' }, photoTitle: { color: COLORS.ink, fontSize: 11, fontWeight: '900' }, photoHint: { color: COLORS.muted, fontSize: 9, marginTop: 3 }, photoPreview: { width: 100, height: 62, borderRadius: 9 }, photoOverlay: { position: 'absolute', left: 9, bottom: 9, width: 100, height: 62, borderRadius: 9, backgroundColor: '#14261988', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 3 }, photoOverlayText: { color: 'white', fontSize: 8, fontWeight: '800' }, error: { color: '#B53D31', backgroundColor: '#FFF0ED', padding: 10, borderRadius: 10, fontSize: 10, lineHeight: 15, marginTop: 10 }, modalActions: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 9, marginTop: 14 }, cancel: { minHeight: 43, justifyContent: 'center', paddingHorizontal: 14 }, cancelText: { color: COLORS.muted, fontWeight: '800', fontSize: 11 }, save: { minWidth: 100, minHeight: 43, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, borderRadius: 11, backgroundColor: COLORS.violet }, saveText: { color: 'white', fontWeight: '900', fontSize: 11 },
  commentSheet: { height: '82%', backgroundColor: COLORS.canvas, borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingHorizontal: 18, paddingBottom: 18 }, commentPostTitle: { color: COLORS.muted, maxWidth: 280, fontSize: 10, marginTop: 4 }, commentList: { flex: 1, marginTop: 15 }, commentCard: { flexDirection: 'row', alignItems: 'flex-start', gap: 9, padding: 11, borderRadius: 14, backgroundColor: 'white', marginBottom: 8 }, commentAvatar: { width: 31, height: 31, borderRadius: 11, backgroundColor: COLORS.greenLight, alignItems: 'center', justifyContent: 'center' }, commentMeta: { flexDirection: 'row', alignItems: 'center', gap: 8 }, commentAuthor: { color: COLORS.ink, fontSize: 10, fontWeight: '900' }, commentDate: { color: COLORS.muted, fontSize: 9 }, commentBody: { color: COLORS.ink, fontSize: 10, lineHeight: 16, marginTop: 4 }, noComments: { padding: 15, backgroundColor: 'white', borderRadius: 13 }, noCommentsText: { color: COLORS.muted, fontSize: 10, textAlign: 'center' }, commentComposer: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 10, borderTopWidth: 1, borderTopColor: COLORS.line }, commentInput: { flex: 1, minHeight: 44, borderRadius: 13, borderWidth: 1, borderColor: COLORS.line, backgroundColor: 'white', paddingHorizontal: 12, color: COLORS.ink, fontSize: 10 }, sendButton: { width: 43, height: 43, borderRadius: 14, backgroundColor: COLORS.green, alignItems: 'center', justifyContent: 'center' },
});
