import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CloudRain,
  Droplets,
  Loader2,
  MapPin,
  Search,
  Thermometer,
  Wind,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import type { CurrentWeatherResponse, ForecastWeatherResponse } from '../services/api';

export default function WeatherPage() {
  const { user } = useAuth();
  const [locationInput, setLocationInput] = useState(user?.farmLocation || 'Guntur');
  const [current, setCurrent] = useState<CurrentWeatherResponse | null>(null);
  const [forecast, setForecast] = useState<ForecastWeatherResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadWeather = useCallback(async (queryLocation: string) => {
    setLoading(true);
    setError(null);
    try {
      const encoded = encodeURIComponent(queryLocation.trim() || 'Guntur');
      const [curRes, foreRes] = await Promise.all([
        fetch(`/api/weather/current?location=${encoded}`),
        fetch(`/api/weather/forecast?location=${encoded}`),
      ]);

      const curJson = await curRes.json();
      if (!curRes.ok) throw new Error(curJson.error || 'Failed to fetch current weather.');

      const foreJson = await foreRes.json();
      if (!foreRes.ok) throw new Error(foreJson.error || 'Failed to fetch forecast.');

      setCurrent(curJson);
      setForecast(foreJson);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to load weather data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWeather(user?.farmLocation || 'Guntur');
  }, [loadWeather, user?.farmLocation]);

  return (
    <div className="space-y-6">
      {/* Location Search Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          loadWeather(locationInput);
        }}
        className="rounded-xl border border-stone-200 bg-white p-5 flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
      >
        <div className="relative flex-1">
          <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
          <input
            type="text"
            value={locationInput}
            onChange={(e) => setLocationInput(e.target.value)}
            placeholder="Enter district, town, or city (e.g. Guntur, Nashik, Fresno)"
            className="w-full rounded-lg border border-stone-300 pl-10 pr-4 py-2.5 text-sm text-stone-900 focus:border-emerald-700 focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50 whitespace-nowrap"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
          <span>Check Weather</span>
        </button>
      </form>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </div>
      )}

      {current && (
        <>
          {/* Current Weather Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl border border-stone-200 bg-white p-5">
              <div className="flex items-center justify-between text-xs text-stone-500">
                <span>Temperature</span>
                <Thermometer className="h-4 w-4 text-emerald-800" />
              </div>
              <p className="mt-2 text-3xl font-bold font-mono tabular-nums text-stone-950">
                {current.current.temperatureC}°C
              </p>
              <p className="mt-1 text-xs text-stone-500">{current.current.condition}</p>
            </div>

            <div className="rounded-xl border border-stone-200 bg-white p-5">
              <div className="flex items-center justify-between text-xs text-stone-500">
                <span>Relative Humidity</span>
                <Droplets className="h-4 w-4 text-emerald-800" />
              </div>
              <p className="mt-2 text-3xl font-bold font-mono tabular-nums text-stone-950">
                {current.current.humidityPct}%
              </p>
              <p className="mt-1 text-xs text-stone-500">
                {current.current.humidityPct >= 80 ? 'High leaf wetness window' : 'Moderate air moisture'}
              </p>
            </div>

            <div className="rounded-xl border border-stone-200 bg-white p-5">
              <div className="flex items-center justify-between text-xs text-stone-500">
                <span>Precipitation</span>
                <CloudRain className="h-4 w-4 text-emerald-800" />
              </div>
              <p className="mt-2 text-3xl font-bold font-mono tabular-nums text-stone-950">
                {current.current.rainfallMm} mm
              </p>
              <p className="mt-1 text-xs text-stone-500">Current hourly rainfall</p>
            </div>

            <div className="rounded-xl border border-stone-200 bg-white p-5">
              <div className="flex items-center justify-between text-xs text-stone-500">
                <span>Wind Speed</span>
                <Wind className="h-4 w-4 text-emerald-800" />
              </div>
              <p className="mt-2 text-3xl font-bold font-mono tabular-nums text-stone-950">
                {current.current.windSpeedKmh} km/h
              </p>
              <p className="mt-1 text-xs text-stone-500">
                {current.location.name}
                {current.location.region ? `, ${current.location.region}` : ''}
              </p>
            </div>
          </div>

          {/* Disease Risk Environmental Heuristic + 24h Curve */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 rounded-xl border border-stone-200 bg-white p-6 space-y-4">
              <div>
                <p className="text-xs font-medium text-emerald-800">
                  Microclimate Assessment · {current.source}
                </p>
                <h3 className="mt-1 text-lg font-bold text-stone-950">
                  {current.environmentalIndicator.category} (
                  <span className="font-mono tabular-nums">
                    {current.environmentalIndicator.heuristicScore}/100
                  </span>
                  )
                </h3>
              </div>

              <div className="space-y-2 border-t border-stone-100 pt-4">
                <p className="text-xs font-semibold text-stone-800">Contributing Weather Factors</p>
                <ul className="space-y-1.5 text-xs text-stone-600 leading-relaxed">
                  {current.environmentalIndicator.factors.map((f, i) => (
                    <li key={i}>• {f}</li>
                  ))}
                </ul>
              </div>

              <div className="flex items-start gap-2 rounded-lg border border-stone-200 bg-[#f7f9f7] p-3 text-xs text-stone-600">
                <AlertCircle className="h-4 w-4 text-stone-500 shrink-0 mt-0.5" />
                <p>{current.environmentalIndicator.calibrationNotice}</p>
              </div>
            </div>

            {forecast && (
              <div className="lg:col-span-7 rounded-xl border border-stone-200 bg-white p-6">
                <div className="mb-4">
                  <h3 className="text-base font-semibold text-stone-950">
                    Next 24 Hours: Temperature (°C) &amp; Humidity (%)
                  </h3>
                  <p className="text-xs text-stone-500">
                    Hourly Open-Meteo curve to time morning irrigation and fungicide scouting
                  </p>
                </div>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={forecast.next24Hours} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                      <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#57534e' }} />
                      <YAxis tick={{ fontSize: 11, fill: '#57534e' }} />
                      <Tooltip />
                      <Line
                        type="monotone"
                        dataKey="humidityPct"
                        name="Humidity (%)"
                        stroke="#059669"
                        strokeWidth={2}
                        dot={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="temperatureC"
                        name="Temp (°C)"
                        stroke="#d97706"
                        strokeWidth={2}
                        dot={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </div>

          {/* 7-Day Forecast Table */}
          {forecast && (
            <div className="rounded-xl border border-stone-200 bg-white p-6">
              <h3 className="text-base font-semibold text-stone-950 mb-4">7-Day Farm Forecast</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-stone-200 text-xs text-stone-500">
                      <th className="py-2.5 pr-4 font-medium">Date</th>
                      <th className="py-2.5 pr-4 font-medium">Condition</th>
                      <th className="py-2.5 pr-4 text-right font-medium">Min / Max °C</th>
                      <th className="py-2.5 pr-4 text-right font-medium">Mean Humidity</th>
                      <th className="py-2.5 pr-4 text-right font-medium">Rainfall</th>
                      <th className="py-2.5 text-right font-medium">Max Wind</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {forecast.daily.map((day) => (
                      <tr key={day.date} className="hover:bg-stone-50">
                        <td className="py-3 pr-4 font-mono tabular-nums text-stone-900">{day.date}</td>
                        <td className="py-3 pr-4 text-stone-700">{day.condition}</td>
                        <td className="py-3 pr-4 text-right font-mono tabular-nums text-stone-800">
                          {day.tempMinC}° / {day.tempMaxC}°
                        </td>
                        <td className="py-3 pr-4 text-right font-mono tabular-nums text-stone-800">
                          {day.humidityMeanPct}%
                        </td>
                        <td className="py-3 pr-4 text-right font-mono tabular-nums text-stone-800">
                          {day.precipitationMm} mm
                        </td>
                        <td className="py-3 text-right font-mono tabular-nums text-stone-800">
                          {day.windMaxKmh} km/h
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
