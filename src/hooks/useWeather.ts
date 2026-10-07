import { useEffect, useState } from 'react';
import * as Location from 'expo-location';

export type WeatherIcon = 'rainy' | 'sunny' | 'thunderstorm' | 'partly-sunny' | 'cloudy' | 'snow';
export type ForecastHour = { time: string; temperature: number; humidity: number; rainChance: number; windSpeed: number; code: number };
export type ForecastDay = { date: string; min: number; max: number; precipitationMm: number; rainChance: number; windSpeed: number; code: number; sunrise: string; sunset: string };
export type WeatherState = {
  temperature: number | null;
  feelsLike: number | null;
  humidity: number | null;
  precipitation: number | null;
  windSpeed: number | null;
  rainChance: number | null;
  code: number | null;
  message: string;
  detail: string;
  icon: WeatherIcon;
  locationLabel: string;
  updatedAt: string | null;
  hourly: ForecastHour[];
  daily: ForecastDay[];
  loading: boolean;
  error: string | null;
};

const fallback: WeatherState = {
  temperature: null, feelsLike: null, humidity: null, precipitation: null, windSpeed: null, rainChance: null, code: null,
  message: '날씨 정보를 불러오지 못했어요', detail: '인터넷 연결을 확인한 뒤 다시 시도해 주세요.', icon: 'partly-sunny',
  locationLabel: '위치 확인 중', updatedAt: null, hourly: [], daily: [], loading: false, error: null,
};

const numericAt = (values: unknown[] | undefined, index: number, defaultValue = 0) => {
  const value = Number(values?.[index]);
  return Number.isFinite(value) ? value : defaultValue;
};

export function weatherIcon(code: number): WeatherIcon {
  if (code >= 95) return 'thunderstorm';
  if (code >= 71 && code <= 86) return 'snow';
  if (code === 45 || code === 48) return 'cloudy';
  if (code >= 51) return 'rainy';
  if (code === 3) return 'cloudy';
  if (code === 1 || code === 2) return 'partly-sunny';
  return 'sunny';
}

export function weatherLabel(code: number) {
  if (code === 0) return '맑음';
  if (code === 1) return '대체로 맑음';
  if (code === 2) return '구름 조금';
  if (code === 3) return '흐림';
  if (code === 45 || code === 48) return '안개';
  if (code >= 51 && code <= 57) return '이슬비';
  if (code >= 61 && code <= 67) return '비';
  if (code >= 71 && code <= 77) return '눈';
  if (code >= 80 && code <= 82) return '소나기';
  if (code >= 85 && code <= 86) return '눈 소나기';
  if (code >= 95) return '뇌우';
  return '구름 많음';
}

export function useWeather() {
  const [weather, setWeather] = useState<WeatherState>({ ...fallback, loading: true });
  const [refreshKey, setRefreshKey] = useState(0);
  useEffect(() => {
    let active = true;
    const load = async () => {
      setWeather((current) => ({ ...current, loading: true, error: null }));
      let latitude = 37.5665;
      let longitude = 126.978;
      let locationLabel = '서울 기준';
      try {
        const permission = await Location.requestForegroundPermissionsAsync();
        if (permission.status === 'granted') {
          const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
          latitude = position.coords.latitude;
          longitude = position.coords.longitude;
          locationLabel = '내 주변';
          try {
            const places = await Location.reverseGeocodeAsync({ latitude, longitude });
            const place = places[0];
            locationLabel = place?.district || place?.city || place?.subregion || place?.region || '내 주변';
          } catch { /* Keep the nearby label when reverse geocoding is unavailable. */ }
        }

        const params = new URLSearchParams({
          latitude: String(latitude), longitude: String(longitude),
          current: 'temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,apparent_temperature',
          hourly: 'temperature_2m,relative_humidity_2m,precipitation_probability,wind_speed_10m,weather_code',
          daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,sunrise,sunset',
          forecast_days: '7', timezone: 'Asia/Seoul',
        });
        const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`);
        if (!response.ok) throw new Error('Weather request failed');
        const data = await response.json();
        const current = data.current;
        const currentHour = new Date().getHours();
        const startIndex = Math.max(0, (data.hourly?.time ?? []).findIndex((time: string) => Number(time.slice(11, 13)) >= currentHour));
        const hourly: ForecastHour[] = Array.from({ length: 24 }, (_, index) => {
          const hourIndex = startIndex + index;
          return {
            time: data.hourly?.time?.[hourIndex] ?? '',
            temperature: numericAt(data.hourly?.temperature_2m, hourIndex),
            humidity: numericAt(data.hourly?.relative_humidity_2m, hourIndex),
            rainChance: numericAt(data.hourly?.precipitation_probability, hourIndex),
            windSpeed: numericAt(data.hourly?.wind_speed_10m, hourIndex),
            code: numericAt(data.hourly?.weather_code, hourIndex),
          };
        }).filter((hour) => Boolean(hour.time));
        const daily: ForecastDay[] = (data.daily?.time ?? []).map((date: string, index: number) => ({
          date,
          min: numericAt(data.daily?.temperature_2m_min, index),
          max: numericAt(data.daily?.temperature_2m_max, index),
          precipitationMm: numericAt(data.daily?.precipitation_sum, index),
          rainChance: numericAt(data.daily?.precipitation_probability_max, index),
          windSpeed: numericAt(data.daily?.wind_speed_10m_max, index),
          code: numericAt(data.daily?.weather_code, index),
          sunrise: String(data.daily?.sunrise?.[index] ?? ''),
          sunset: String(data.daily?.sunset?.[index] ?? ''),
        }));
        const temperature = Math.round(Number(current.temperature_2m));
        const code = Number(current.weather_code);
        const rainChance = hourly.slice(0, 6).reduce((max, hour) => Math.max(max, hour.rainChance), 0);
        let message = '오늘은 작물을 돌보기 좋은 날이에요';
        let detail = `${weatherLabel(code)} · 현재 ${temperature}°C · 6시간 내 비 ${rainChance}%`;
        if (rainChance >= 65) { message = '비 소식이 있어요'; detail = `6시간 내 강수 확률 ${rainChance}% · 배수로와 지지대를 확인해 주세요.`; }
        else if (temperature >= 33) { message = '폭염에 대비해 주세요'; detail = '한낮 작업은 피하고 작물의 수분 상태를 확인해 주세요.'; }
        else if (Number(current.wind_speed_10m) >= 35) { message = '강한 바람이 예상돼요'; detail = '지지대와 비닐을 단단히 고정해 주세요.'; }
        if (active) setWeather({
          temperature, feelsLike: Math.round(Number(current.apparent_temperature)),
          humidity: Math.round(Number(current.relative_humidity_2m)), precipitation: Number(current.precipitation),
          windSpeed: Math.round(Number(current.wind_speed_10m)), rainChance, code, message, detail,
          icon: weatherIcon(code), locationLabel, updatedAt: new Date().toISOString(), hourly, daily, loading: false, error: null,
        });
      } catch {
        if (active) setWeather({ ...fallback, locationLabel, error: '예보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.' });
      }
    };
    void load();
    return () => { active = false; };
  }, [refreshKey]);
  return { ...weather, refresh: () => setRefreshKey((key) => key + 1) };
}
