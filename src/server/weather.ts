import { Router, Request, Response } from 'express';

export const weatherRouter = Router();

interface GeoLocation {
  name: string;
  admin1?: string;
  country?: string;
  latitude: number;
  longitude: number;
}

const WMO_LABELS: Record<number, string> = {
  0: 'Clear sky',
  1: 'Mainly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Foggy',
  48: 'Depositing rime fog',
  51: 'Light drizzle',
  53: 'Moderate drizzle',
  55: 'Dense drizzle',
  61: 'Slight rain',
  63: 'Moderate rain',
  65: 'Heavy rain',
  71: 'Slight snow',
  80: 'Slight rain showers',
  81: 'Moderate rain showers',
  82: 'Violent rain showers',
  95: 'Thunderstorm',
};

function computeEnvironmentalRiskHeuristic(params: {
  temperature: number;
  humidity: number;
  rainfall: number;
  windSpeed: number;
  cropType?: string;
}) {
  // Explicitly a meteorological moisture/temperature heuristic, NOT a field-trained ML risk classifier.
  const { temperature, humidity, rainfall, windSpeed } = params;
  const factors: string[] = [];
  let score = 15;

  if (humidity >= 85) {
    score += 38;
    factors.push(`Very high relative humidity (${humidity}%) prolongs leaf wetness for fungal spore germination.`);
  } else if (humidity >= 72) {
    score += 22;
    factors.push(`Elevated humidity (${humidity}%) increases overnight dew persistence in dense canopies.`);
  } else {
    factors.push(`Moderate/low humidity (${humidity}%) limits prolonged leaf surface wetness.`);
  }

  if (temperature >= 18 && temperature <= 29) {
    score += 20;
    factors.push(`Mild-to-warm temperature (${temperature}°C) sits in the active range for common foliar blights.`);
  } else if (temperature > 34) {
    score += 5;
    factors.push(`High heat (${temperature}°C) suppresses several cool-weather oomycetes but increases heat stress.`);
  } else {
    score += 8;
    factors.push(`Cool temperature (${temperature}°C) slows rapid foliar fungal cycles.`);
  }

  if (rainfall >= 5) {
    score += 22;
    factors.push(`Active precipitation (${rainfall} mm) promotes spore splash from soil onto lower leaves.`);
  } else if (rainfall > 0) {
    score += 12;
    factors.push(`Light rainfall (${rainfall} mm) adds surface moisture.`);
  }

  if (windSpeed < 8 && humidity >= 75) {
    score += 5;
    factors.push(`Low air movement (${windSpeed} km/h) slows canopy drying.`);
  }

  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const category = clamped >= 70 ? 'High Moisture Index' : clamped >= 45 ? 'Moderate Moisture Index' : 'Low Moisture Index';

  return {
    heuristicScore: clamped,
    category,
    factors,
    calibrationNotice:
      'Environmental Moisture & Temperature Heuristic (Open-Meteo live data). A field-validated XGBoost disease risk model requires local multi-season incidence labels before clinical forecasting.',
  };
}

async function resolveLocation(locationQuery: string): Promise<GeoLocation> {
  const cleaned = locationQuery.trim() || 'Guntur';
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cleaned)}&count=1&language=en&format=json`;
  const resp = await fetch(url);
  if (!resp.ok) {
    throw new Error(`Open-Meteo Geocoding failed with status ${resp.status}`);
  }
  const data = (await resp.json()) as { results?: GeoLocation[] };
  if (!data.results || data.results.length === 0) {
    throw new Error(`Location "${cleaned}" was not found. Try a nearby city or district name.`);
  }
  return data.results[0];
}

weatherRouter.get('/current', async (req: Request, res: Response) => {
  try {
    const locationParam = typeof req.query.location === 'string' ? req.query.location : 'Guntur';
    const cropType = typeof req.query.crop === 'string' ? req.query.crop : undefined;

    const geo = await resolveLocation(locationParam);
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${geo.latitude}&longitude=${geo.longitude}&current=temperature_2m,relative_humidity_2m,precipitation,rain,wind_speed_10m,weather_code&timezone=auto`;
    const resp = await fetch(url);
    if (!resp.ok) {
      throw new Error(`Open-Meteo weather API returned status ${resp.status}`);
    }
    const weather = (await resp.json()) as {
      timezone: string;
      current: {
        time: string;
        temperature_2m: number;
        relative_humidity_2m: number;
        precipitation: number;
        rain: number;
        wind_speed_10m: number;
        weather_code: number;
      };
    };

    const current = weather.current;
    const environmentalIndicator = computeEnvironmentalRiskHeuristic({
      temperature: current.temperature_2m,
      humidity: current.relative_humidity_2m,
      rainfall: current.precipitation,
      windSpeed: current.wind_speed_10m,
      cropType,
    });

    return res.json({
      location: {
        name: geo.name,
        region: geo.admin1 || '',
        country: geo.country || '',
        latitude: geo.latitude,
        longitude: geo.longitude,
        timezone: weather.timezone,
      },
      current: {
        observedAt: current.time,
        temperatureC: current.temperature_2m,
        humidityPct: current.relative_humidity_2m,
        rainfallMm: current.precipitation,
        windSpeedKmh: current.wind_speed_10m,
        condition: WMO_LABELS[current.weather_code] ?? 'Variable conditions',
        weatherCode: current.weather_code,
      },
      environmentalIndicator,
      source: 'Open-Meteo Live Weather API',
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unable to fetch weather data.';
    console.error('Weather current error:', error);
    return res.status(400).json({ error: message });
  }
});

weatherRouter.get('/forecast', async (req: Request, res: Response) => {
  try {
    const locationParam = typeof req.query.location === 'string' ? req.query.location : 'Guntur';
    const geo = await resolveLocation(locationParam);
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${geo.latitude}&longitude=${geo.longitude}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,relative_humidity_2m_mean,wind_speed_10m_max&hourly=temperature_2m,relative_humidity_2m,precipitation&forecast_days=7&timezone=auto`;
    const resp = await fetch(url);
    if (!resp.ok) {
      throw new Error(`Open-Meteo forecast API returned status ${resp.status}`);
    }
    const data = (await resp.json()) as {
      daily: {
        time: string[];
        weather_code: number[];
        temperature_2m_max: number[];
        temperature_2m_min: number[];
        precipitation_sum: number[];
        relative_humidity_2m_mean: number[];
        wind_speed_10m_max: number[];
      };
      hourly: {
        time: string[];
        temperature_2m: number[];
        relative_humidity_2m: number[];
        precipitation: number[];
      };
    };

    const daily = data.daily.time.map((date, idx) => ({
      date,
      condition: WMO_LABELS[data.daily.weather_code[idx]] ?? 'Variable',
      tempMaxC: data.daily.temperature_2m_max[idx],
      tempMinC: data.daily.temperature_2m_min[idx],
      precipitationMm: data.daily.precipitation_sum[idx],
      humidityMeanPct: data.daily.relative_humidity_2m_mean[idx],
      windMaxKmh: data.daily.wind_speed_10m_max[idx],
    }));

    const next24Hours = data.hourly.time.slice(0, 24).map((iso, idx) => ({
      time: iso.slice(11, 16),
      temperatureC: data.hourly.temperature_2m[idx],
      humidityPct: data.hourly.relative_humidity_2m[idx],
      precipitationMm: data.hourly.precipitation[idx],
    }));

    return res.json({
      location: {
        name: geo.name,
        region: geo.admin1 || '',
        country: geo.country || '',
      },
      daily,
      next24Hours,
      source: 'Open-Meteo Live Weather API',
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unable to fetch weather forecast.';
    console.error('Weather forecast error:', error);
    return res.status(400).json({ error: message });
  }
});
