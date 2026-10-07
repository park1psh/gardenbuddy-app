import type { CropStage } from '@/types';

export const cropIssues = [
  { id: 'normal', label: '특이사항 없음', icon: '🌱' },
  { id: 'yellow', label: '잎이 노래요', icon: '🍂' },
  { id: 'curl', label: '잎이 말려요', icon: '🍃' },
  { id: 'spots', label: '반점·곰팡이', icon: '🔎' },
  { id: 'wilt', label: '시들어요', icon: '🥀' },
  { id: 'pest', label: '벌레가 보여요', icon: '🐛' },
  { id: 'slow', label: '성장이 느려요', icon: '⏳' },
] as const;

export type CropIssue = (typeof cropIssues)[number]['id'];
export type CropAdvice = { headline: string; possibleCause: string; actions: string[]; weatherNote?: string };

/** Gives practical, cautious recommendations from a grower's selected symptom and current local weather. */
export function recommendCropCare(
  cropName: string,
  stage: CropStage,
  issue: CropIssue,
  temperature: number | null,
  humidity: number | null,
): CropAdvice {
  const leafy = /상추|시금치|깻잎|배추/.test(cropName);
  let advice: CropAdvice;

  switch (issue) {
    case 'yellow':
      advice = {
        headline: '노란 잎은 물 빠짐과 양분 상태부터 확인해요',
        possibleCause: '과습·배수 불량, 오래된 아래 잎, 양분 부족 가능성',
        actions: ['흙 속 3~5cm가 젖어 있는지 먼저 확인해요.', '화분 받침이나 두둑에 물이 고이면 배수로를 열어줘요.', leafy ? '아래쪽 오래된 잎인지 새잎인지 구분해 사진으로 기록해요.' : '새잎까지 노랗다면 흙 상태를 확인하고 비료는 소량씩 나눠 줘요.'],
      };
      break;
    case 'curl':
      advice = {
        headline: '잎 뒷면과 한낮의 수분 스트레스를 함께 살펴봐요',
        possibleCause: '고온·수분 부족, 진딧물 등 흡즙 해충 가능성',
        actions: ['잎을 뒤집어 작은 벌레나 끈적한 흔적이 있는지 확인해요.', '한낮이 아닌 아침에 흙에 물을 주고 잎은 되도록 적시지 않아요.', '새순까지 계속 말리면 피해 잎과 위치를 성장 일기에 남겨요.'],
      };
      break;
    case 'spots':
      advice = {
        headline: '잎을 말리지 말고 통풍과 번짐 여부를 먼저 확인해요',
        possibleCause: '잎이 오래 젖어 생긴 곰팡이성 문제 또는 해충 흔적 가능성',
        actions: ['반점이 있는 잎의 앞·뒤와 주변 잎까지 살펴봐요.', '병든 잎은 다른 잎에 닿지 않게 정리하고 도구를 닦아요.', '물을 줄 때 잎보다 흙에 주고, 작물 사이 통풍 공간을 확보해요.'],
      };
      break;
    case 'wilt':
      advice = {
        headline: '바로 물을 더 주기 전에 흙의 실제 수분을 확인해요',
        possibleCause: '흙 마름 또는 뿌리 주변 과습·고온 스트레스 가능성',
        actions: ['흙 속 3~5cm를 확인해 마르면 천천히 흠뻑 물을 줘요.', '흙이 젖어 있는데도 시들면 추가 관수를 멈추고 배수와 뿌리 상태를 봐요.', '한낮에만 시들고 저녁에 회복하는지 하루 더 관찰해요.'],
      };
      break;
    case 'pest':
      advice = {
        headline: '해충 종류와 피해 범위를 먼저 확인해요',
        possibleCause: '잎 뒷면의 진딧물·응애 등 작은 해충 가능성',
        actions: ['잎 뒷면과 새순을 확인하고 피해 잎 수를 세어봐요.', '초기라면 피해 잎을 정리하거나 물줄기로 털어낸 뒤 다시 확인해요.', '방제제를 쓸 때는 작물 등록 여부와 제품 표시를 확인해요.'],
      };
      break;
    case 'slow':
      advice = {
        headline: '생육 단계와 재배 환경을 같이 조정해봐요',
        possibleCause: '온도·햇빛·뿌리 공간 또는 생육 단계 차이 가능성',
        actions: [`현재 단계(${stage})를 표준 생육 단계와 비교해요.`, '하루 햇빛 시간과 주변 작물에 가려지는지 확인해요.', '비료를 한 번에 많이 주기보다 새잎과 줄기 변화를 기록해요.'],
      };
      break;
    default:
      advice = {
        headline: '현재 상태를 기록하고 다음 변화를 비교해봐요',
        possibleCause: '선택한 증상 없음 · 정기 관찰을 권장해요',
        actions: ['오늘의 생육 단계와 사진을 성장 일기에 남겨요.', '흙 속 3~5cm의 수분과 배수 상태를 확인해요.', '다음 주에 새잎·꽃·열매 변화를 비교해요.'],
      };
  }

  const weatherNote = temperature !== null && temperature >= 32
    ? `현재 ${temperature}°C로 더워요. 한낮에는 뿌리 주변을 멀칭하고 아침에 관리해요.`
    : temperature !== null && temperature <= 7
      ? `현재 ${temperature}°C로 서늘해요. 어린 모종은 밤에 보온해 주세요.`
      : humidity !== null && humidity >= 85
        ? `현재 습도 ${humidity}%예요. 잎이 오래 젖지 않도록 통풍을 늘려요.`
        : undefined;

  return { ...advice, weatherNote };
}
