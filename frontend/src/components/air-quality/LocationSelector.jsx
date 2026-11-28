import { useState } from "react";
import { MapPinIcon, RefreshIcon } from "../common/Icons.jsx";
import { CITY_PRESETS } from "../../data/airQualityGuidance.js";
import { searchLocations } from "../../services/airQualityApi.js";

export default function LocationSelector({
  selectedLocation,
  onSelectLocation,
  onRefresh,
  isRefreshing = false,
}) {
  const [searchText, setSearchText] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [geoStatus, setGeoStatus] = useState(null);

  const isPreset = CITY_PRESETS.some((city) => city.id === selectedLocation.id);

  const handlePresetChange = (event) => {
    const chosen = CITY_PRESETS.find((city) => city.id === event.target.value);
    if (chosen) {
      setSearchResults([]);
      setGeoStatus(null);
      onSelectLocation(chosen);
    }
  };

  const handleSearchSubmit = async (event) => {
    event.preventDefault();
    const trimmed = searchText.trim();
    if (trimmed.length < 2) {
      setGeoStatus({
        type: "error",
        message: "Enter at least 2 characters to search a city or town.",
      });
      return;
    }

    setIsSearching(true);
    setGeoStatus(null);
    setSearchResults([]);

    try {
      const data = await searchLocations(trimmed);
      const matches = Array.isArray(data?.results) ? data.results : [];
      if (matches.length === 0) {
        setGeoStatus({
          type: "empty",
          message: `No matching locations found for "${trimmed}".`,
        });
      } else if (matches.length === 1) {
        onSelectLocation(matches[0]);
        setSearchText("");
      } else {
        setSearchResults(matches);
      }
    } catch (error) {
      setGeoStatus({
        type: "error",
        message: error.message || "Unable to search locations right now.",
      });
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectSearchResult = (location) => {
    onSelectLocation(location);
    setSearchResults([]);
    setSearchText("");
    setGeoStatus(null);
  };

  const handleUseMyLocation = () => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setGeoStatus({
        type: "error",
        message: "Browser geolocation is not supported on this device.",
      });
      return;
    }

    setGeoStatus({
      type: "loading",
      message: "Requesting location permission...",
    });

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const latitude = Number(position.coords.latitude.toFixed(4));
        const longitude = Number(position.coords.longitude.toFixed(4));
        setSearchResults([]);
        setGeoStatus(null);
        onSelectLocation({
          id: "browser-geolocation",
          label: `My Location (${latitude.toFixed(2)}°, ${longitude.toFixed(2)}°)`,
          latitude,
          longitude,
          isGeolocation: true,
        });
      },
      (error) => {
        let message = "Unable to retrieve your current location.";
        if (error.code === error.PERMISSION_DENIED) {
          message =
            "Location permission was denied. You can still select or search any city.";
        } else if (error.code === error.TIMEOUT) {
          message = "Location request timed out. Try searching your city instead.";
        }
        setGeoStatus({ type: "error", message });
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 5 * 60 * 1000 }
    );
  };

  return (
    <div className="relative flex flex-col items-stretch gap-2 lg:items-end">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5">
          <MapPinIcon className="h-4 w-4 text-teal-700" />
          <label htmlFor="city-preset-select" className="sr-only">
            Select preset city
          </label>
          <select
            id="city-preset-select"
            value={isPreset ? selectedLocation.id : "__resolved"}
            onChange={handlePresetChange}
            className="max-w-44 bg-transparent text-sm font-medium text-slate-900 focus:outline-none"
          >
            {CITY_PRESETS.map((city) => (
              <option key={city.id} value={city.id}>
                {city.label}
              </option>
            ))}
            {!isPreset && (
              <option value="__resolved">{selectedLocation.label}</option>
            )}
          </select>
        </div>

        <form onSubmit={handleSearchSubmit} className="flex items-center gap-1.5">
          <label htmlFor="location-search-input" className="sr-only">
            Search city or location
          </label>
          <input
            id="location-search-input"
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Search any city..."
            maxLength={100}
            className="w-36 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none sm:w-44"
          />
          <button
            type="submit"
            disabled={isSearching || !searchText.trim()}
            className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSearching ? "Finding..." : "Find"}
          </button>
        </form>

        <button
          type="button"
          onClick={handleUseMyLocation}
          className="inline-flex items-center gap-1 rounded-xl border border-teal-200 bg-teal-50 px-2.5 py-1.5 text-xs font-semibold text-teal-900 transition-colors hover:bg-teal-100"
        >
          <MapPinIcon className="h-3.5 w-3.5" />
          <span>Use My Location</span>
        </button>

        <button
          type="button"
          onClick={onRefresh}
          disabled={isRefreshing}
          aria-label="Refresh air quality data"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshIcon
            className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`}
          />
          <span>Refresh</span>
        </button>
      </div>

      {searchResults.length > 0 && (
        <div
          role="region"
          aria-label="Matching locations"
          className="w-full rounded-xl border border-slate-200 bg-white p-2 shadow-md lg:absolute lg:top-12 lg:right-0 lg:z-30 lg:w-96"
        >
          <div className="mb-1 flex items-center justify-between px-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Select matching location
            </span>
            <button
              type="button"
              onClick={() => setSearchResults([])}
              className="text-xs font-medium text-slate-500 hover:text-slate-900"
            >
              Close
            </button>
          </div>
          <ul className="max-h-56 divide-y divide-slate-100 overflow-y-auto">
            {searchResults.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => handleSelectSearchResult(item)}
                  className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors hover:bg-teal-50"
                >
                  <span className="font-medium text-slate-900">{item.label}</span>
                  <span className="shrink-0 font-mono text-[11px] text-slate-500">
                    {item.latitude.toFixed(2)}, {item.longitude.toFixed(2)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {geoStatus && (
        <p
          role={geoStatus.type === "error" ? "alert" : "status"}
          aria-live="polite"
          className={`text-xs font-medium ${
            geoStatus.type === "error" ? "text-rose-700" : "text-slate-600"
          }`}
        >
          {geoStatus.message}
        </p>
      )}
    </div>
  );
}
