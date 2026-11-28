import { useCallback, useEffect, useMemo, useState } from "react";
import Header from "./components/layout/Header.jsx";
import Footer from "./components/layout/Footer.jsx";
import AirQualityOverview from "./components/air-quality/AirQualityOverview.jsx";
import PollutantBreakdown from "./components/air-quality/PollutantBreakdown.jsx";
import ActionPlanSection from "./components/guidance/ActionPlanSection.jsx";
import IndoorAirSection from "./components/guidance/IndoorAirSection.jsx";
import CommuteAlternatives from "./components/guidance/CommuteAlternatives.jsx";
import ProgressSummary from "./components/guidance/ProgressSummary.jsx";
import AssistantChat from "./components/assistant/AssistantChat.jsx";
import HouseholdProfileForm from "./components/profile/HouseholdProfileForm.jsx";
import StateNotice from "./components/common/StateNotice.jsx";
import { CITY_PRESETS } from "./data/airQualityGuidance.js";
import {
  RECOMMENDATION_CATEGORIES,
  generateRecommendations,
} from "./engine/recommendationEngine.js";
import { useAirQuality } from "./hooks/useAirQuality.js";
import { useHouseholdProfile } from "./hooks/useHouseholdProfile.js";
import { useOnlineStatus } from "./hooks/useOnlineStatus.js";
import { usePersistedState } from "./hooks/usePersistedState.js";
import { fetchHealthStatus } from "./services/apiClient.js";

export default function App() {
  const isOnline = useOnlineStatus();

  const [selectedLocation, setSelectedLocation] = usePersistedState(
    "location",
    CITY_PRESETS[0]
  );
  const [completedActionIds, setCompletedActionIds] = usePersistedState(
    "completedActions",
    []
  );

  const {
    profile,
    validationErrors,
    saveProfileData,
    quickStartWithDefaults,
    resetProfileData,
  } = useHouseholdProfile(selectedLocation);

  const [health, setHealth] = useState({
    status: "loading",
    label: "Checking API...",
  });

  const airQuality = useAirQuality(selectedLocation, isOnline);

  const engineOutput = useMemo(
    () =>
      generateRecommendations({
        profile,
        airQualityData: airQuality.data,
        selectedLocation,
      }),
    [profile, airQuality.data, selectedLocation]
  );

  const actionPlanItems = useMemo(
    () => [
      ...engineOutput.byCategory[RECOMMENDATION_CATEGORIES.OUTDOOR_ROUTINE],
      ...engineOutput.byCategory[RECOMMENDATION_CATEGORIES.HOUSEHOLD_REDUCTION],
      ...engineOutput.byCategory[RECOMMENDATION_CATEGORIES.COMMUNITY],
    ],
    [engineOutput]
  );

  const checkHealth = useCallback(
    async (signal) => {
      if (!isOnline) {
        setHealth({ status: "offline", label: "Offline" });
        return;
      }

      setHealth({ status: "loading", label: "Checking API..." });
      try {
        const data = await fetchHealthStatus(signal);
        setHealth({
          status: "online",
          label: `API Online (${data.environment})`,
        });
      } catch (error) {
        if (error.name === "AbortError") return;
        setHealth({ status: "offline", label: "API Offline" });
      }
    },
    [isOnline]
  );

  useEffect(() => {
    const controller = new AbortController();
    checkHealth(controller.signal);
    return () => controller.abort();
  }, [checkHealth]);

  const handleRefreshAll = useCallback(() => {
    checkHealth();
    airQuality.refresh();
  }, [checkHealth, airQuality.refresh]);

  const handleToggleAction = useCallback(
    (actionId) => {
      setCompletedActionIds((prev) =>
        prev.includes(actionId)
          ? prev.filter((id) => id !== actionId)
          : [...prev, actionId]
      );
    },
    [setCompletedActionIds]
  );

  const handleClearProgress = useCallback(() => {
    setCompletedActionIds([]);
  }, [setCompletedActionIds]);

  const handleResetProfile = useCallback(() => {
    resetProfileData();
    setCompletedActionIds([]);
  }, [resetProfileData, setCompletedActionIds]);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Header
        apiStatus={health.status}
        apiLabel={health.label}
        selectedLocation={selectedLocation}
        onSelectLocation={setSelectedLocation}
        onRefresh={handleRefreshAll}
        isRefreshing={airQuality.status === "loading" || health.status === "loading"}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        {!isOnline && (
          <StateNotice
            variant="offline"
            title="Offline mode active"
            message="Network connectivity is unavailable. Live Open-Meteo requests and AI chat are paused, while your saved profile and offline checklists remain accessible."
            actionLabel="Retry"
            onAction={handleRefreshAll}
          />
        )}

        <AirQualityOverview
          selectedLocation={selectedLocation}
          feedState={airQuality}
          onRetry={handleRefreshAll}
        />

        <PollutantBreakdown
          feedStatus={airQuality.status}
          airQualityData={airQuality.data}
        />

        <ProgressSummary
          recommendations={engineOutput.recommendations}
          completedActionIds={completedActionIds}
          profileConfigured={profile.isConfigured}
          onClearProgress={handleClearProgress}
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <ActionPlanSection
              profile={profile}
              recommendations={actionPlanItems}
              completedActionIds={completedActionIds}
              onToggleAction={handleToggleAction}
              onUseStarterProfile={quickStartWithDefaults}
            />

            <IndoorAirSection
              recommendations={
                engineOutput.byCategory[RECOMMENDATION_CATEGORIES.INDOOR_AIR]
              }
              completedActionIds={completedActionIds}
              onToggleAction={handleToggleAction}
            />

            <CommuteAlternatives
              profile={profile}
              recommendations={
                engineOutput.byCategory[RECOMMENDATION_CATEGORIES.COMMUTE]
              }
              completedActionIds={completedActionIds}
              onToggleAction={handleToggleAction}
            />
          </div>

          <div className="space-y-6 lg:col-span-5">
            <AssistantChat
              selectedLocation={selectedLocation}
              airQualityData={airQuality.data}
              profile={profile}
              recommendations={engineOutput.recommendations}
              isOnline={isOnline}
              apiStatus={health.status}
            />

            <HouseholdProfileForm
              profile={profile}
              validationErrors={validationErrors}
              onSave={saveProfileData}
              onQuickStart={quickStartWithDefaults}
              onReset={handleResetProfile}
            />
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
