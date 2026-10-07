import type { ComponentProps } from 'react';
import type { Ionicons } from '@expo/vector-icons';
export type IoniconName = ComponentProps<typeof Ionicons>['name'];
export type CropStage = '발아' | '유묘' | '생장' | '개화' | '수확';
export type Crop = { id: string; name: string; variety: string; stage: CropStage; progress: number; plantedAt: string; image?: string; harvestKg?: number };
export type GardenTask = { id: string; title: string; cropName: string; done: boolean };
export type JournalEntry = { id: string; title: string; cropName: string; imageUri: string; createdAt: string };
export type CommunityPost = { id: string; category: '재배 질문' | '수확 자랑' | '정보 공유'; title: string; content: string; author: string; region: string; comments: number; likes?: number; imageUri?: string; createdAt: string };
export type CommunityComment = { id: string; postId: string; author: string; content: string; createdAt: string };
