import type { ForecastDay } from '@/hooks/useWeather';
import { weatherLabel } from '@/hooks/useWeather';

export type WeatherBriefing = { title: string; summary: string; level: 'normal' | 'caution' | 'warning'; tasks: string[] };

export function createWeatherBriefing(days: ForecastDay[], cropNames: string[] = []): WeatherBriefing {
  if (!days.length) return {
    title: '예보를 기다리고 있어요',
    summary: '날씨 정보를 다시 불러오면 텃밭 관리 시점을 안내할게요.',
    level: 'normal',
    tasks: ['현재 작물 잎과 흙 상태를 직접 확인해 주세요.'],
  };

  const rainDay = days.find((day) => day.rainChance >= 70 || day.precipitationMm >= 10);
  const heatDay = days.find((day) => day.max >= 33);
  const frostDay = days.find((day) => day.min <= 0);
  const windDay = days.find((day) => day.windSpeed >= 35);
  const cropNote = cropNames.length ? ` 등록 작물 ${cropNames.slice(0, 3).join(', ')}을 참고했어요.` : ' 디지털 팜에 작물을 등록하면 작물별 안내를 더할 수 있어요.';
  const tasks: string[] = [];
  if (rainDay) tasks.push(`${dateLabel(rainDay.date)} 비 예보 전 배수로를 열고 화분 받침의 물을 비워 주세요.`);
  if (heatDay) tasks.push(`${dateLabel(heatDay.date)} 한낮에는 차광하고 이른 아침에 흙 수분을 확인해 주세요.`);
  if (frostDay) tasks.push(`${dateLabel(frostDay.date)} 밤에는 어린 모종과 화분을 보온해 주세요.`);
  if (windDay) tasks.push(`${dateLabel(windDay.date)} 지지대와 방충망, 비닐 고정 상태를 점검해 주세요.`);

  if (tasks.length) {
    const headline = rainDay ? `${dateLabel(rainDay.date)} 비 예보, 배수 준비가 필요해요` : heatDay ? `${dateLabel(heatDay.date)} 더위에 대비해 주세요` : frostDay ? `${dateLabel(frostDay.date)} 서리 가능성을 살펴봐 주세요` : `${dateLabel(windDay!.date)} 바람에 대비해 주세요`;
    const causes = [rainDay && '강수', heatDay && '고온', frostDay && '저온', windDay && '강풍'].filter(Boolean).join(' · ');
    return { title: headline, summary: `이번 주 예보에서 ${causes} 가능성을 찾았어요. 작물 피해를 줄이도록 아래 순서로 준비해 보세요.${cropNote}`, level: 'warning', tasks };
  }

  const next = days[1] ?? days[0];
  return {
    title: '이번 주는 무리 없는 재배 관리 주간이에요',
    summary: `${weatherLabel(next.code)} 날씨가 이어질 전망이에요. 물주기는 달력보다 흙 표면을 만져 보고 결정해 주세요.${cropNote}`,
    level: 'normal',
    tasks: ['아침에 잎 뒷면과 새순을 살펴 병해충을 확인해 주세요.', '비가 오지 않는 날에는 흙이 마른 화분부터 물을 주세요.'],
  };
}

function dateLabel(date: string) {
  const value = new Date(`${date}T12:00:00`);
  return new Intl.DateTimeFormat('ko-KR', { month: 'numeric', day: 'numeric', weekday: 'short' }).format(value);
}
