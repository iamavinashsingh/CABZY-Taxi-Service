const axios = require('axios');
const { createTtlCache } = require('./maps.service');

const WEATHER_API_URL = 'https://api.open-meteo.com/v1/forecast';
const WEATHER_TIMEOUT_MS = 3500;
const WEATHER_CACHE_TTL_MS = 10 * 60 * 1000;

const weatherCache = createTtlCache({ ttlMs: WEATHER_CACHE_TTL_MS, maxSize: 200 });

const THUNDERSTORM_CODES = new Set([95, 96, 99]);
const HEAVY_RAIN_CODES = new Set([65, 67, 82]);
const MODERATE_RAIN_CODES = new Set([63, 66, 81]);
const LIGHT_RAIN_CODES = new Set([51, 53, 55, 56, 57, 61, 80]);
const SNOW_CODES = new Set([71, 73, 75, 77, 85, 86]);
const FOG_CODES = new Set([45, 48]);

/**
 * Pure WMO weather classifier mapping live readings into pricing-ready conditions.
 * Returns truthful labels and severity levels with no random/simulated state.
 */
function classifyWeather(raw = {}) {
    const code = Number(raw.weatherCode ?? raw.weather_code ?? 0);
    const precipitationMm = Math.max(
        0,
        Number(raw.precipitationMm ?? raw.precipitation ?? raw.rain ?? raw.showers ?? 0) || 0
    );
    const temperatureC = Number.isFinite(Number(raw.temperatureC ?? raw.temperature_2m))
        ? Number((Number(raw.temperatureC ?? raw.temperature_2m)).toFixed(1))
        : null;
    const windSpeedKmh = Math.max(
        0,
        Number((Number(raw.windSpeedKmh ?? raw.wind_speed_10m ?? 0) || 0).toFixed(1))
    );

    let condition = 'clear';
    let label = 'Clear weather';
    let severity = 'normal';

    if (THUNDERSTORM_CODES.has(code)) {
        condition = 'thunderstorm';
        label = 'Thunderstorm demand';
        severity = 'severe';
    } else if (HEAVY_RAIN_CODES.has(code) || precipitationMm >= 7.5) {
        condition = 'heavy_rain';
        label = 'Heavy rain demand';
        severity = 'high';
    } else if (MODERATE_RAIN_CODES.has(code) || precipitationMm >= 2.5) {
        condition = 'moderate_rain';
        label = 'Rainy weather demand';
        severity = 'moderate';
    } else if (LIGHT_RAIN_CODES.has(code) || precipitationMm >= 0.2) {
        condition = 'light_rain';
        label = 'Light rain demand';
        severity = 'low';
    } else if (SNOW_CODES.has(code)) {
        condition = 'snow';
        label = 'Snowy weather demand';
        severity = 'high';
    } else if (FOG_CODES.has(code)) {
        condition = 'fog';
        label = 'Dense fog conditions';
        severity = 'low';
    } else if (temperatureC !== null && temperatureC >= 40) {
        condition = 'extreme_heat';
        label = 'Extreme heat demand';
        severity = 'moderate';
    } else if (windSpeedKmh >= 45) {
        condition = 'strong_wind';
        label = 'High wind conditions';
        severity = 'low';
    } else if (code >= 1 && code <= 3) {
        condition = 'cloudy';
        label = code === 3 ? 'Overcast' : 'Partly cloudy';
        severity = 'normal';
    }

    return {
        weatherCode: Number.isFinite(code) ? code : 0,
        temperatureC,
        precipitationMm: Number(precipitationMm.toFixed(2)),
        windSpeedKmh,
        condition,
        label,
        severity,
        observedAt: raw.observedAt || new Date().toISOString(),
        source: raw.source || 'open-meteo',
    };
}

/**
 * Fetch live weather for pickup coordinates using Open-Meteo (free, no API key required).
 * Returns null gracefully when disabled, in test mode, or if the upstream service fails.
 */
async function getWeatherForCoordinates(lat, lng, options = {}) {
    if (process.env.WEATHER_API_ENABLED === 'false') {
        return null;
    }
    if (process.env.NODE_ENV === 'test' && !options.allowInTest) {
        return null;
    }

    const numericLat = Number(lat);
    const numericLng = Number(lng);
    if (
        !Number.isFinite(numericLat) ||
        !Number.isFinite(numericLng) ||
        numericLat < -90 ||
        numericLat > 90 ||
        numericLng < -180 ||
        numericLng > 180
    ) {
        return null;
    }

    const cacheKey = `${numericLat.toFixed(2)},${numericLng.toFixed(2)}`;
    const cached = weatherCache.get(cacheKey);
    if (cached !== undefined) {
        return cached;
    }

    const httpClient = options.httpClient || axios;
    try {
        const response = await httpClient.get(WEATHER_API_URL, {
            params: {
                latitude: Number(numericLat.toFixed(4)),
                longitude: Number(numericLng.toFixed(4)),
                current: 'temperature_2m,precipitation,rain,showers,weather_code,wind_speed_10m',
                forecast_days: 1,
            },
            timeout: WEATHER_TIMEOUT_MS,
        });

        const current = response?.data?.current;
        if (!current || typeof current !== 'object') {
            return null;
        }

        const classified = classifyWeather({
            weather_code: current.weather_code,
            temperature_2m: current.temperature_2m,
            precipitation: current.precipitation,
            rain: current.rain,
            showers: current.showers,
            wind_speed_10m: current.wind_speed_10m,
            observedAt: current.time ? new Date(current.time).toISOString() : new Date().toISOString(),
            source: 'open-meteo',
        });

        weatherCache.set(cacheKey, classified);
        return classified;
    } catch (_err) {
        // Fail open: pricing still works cleanly with time, traffic, and supply/demand
        return null;
    }
}

module.exports = {
    classifyWeather,
    getWeatherForCoordinates,
    WEATHER_CACHE_TTL_MS,
};
