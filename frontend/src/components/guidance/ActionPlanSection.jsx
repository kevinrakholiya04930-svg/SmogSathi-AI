import { useState } from "react";
import Card from "../common/Card.jsx";
import { CheckSquareIcon } from "../common/Icons.jsx";
import StateNotice from "../common/StateNotice.jsx";
import { RECOMMENDATION_CATEGORIES } from "../../engine/recommendationEngine.js";
import RecommendationCard from "./RecommendationCard.jsx";

const CATEGORY_TABS = [
  { id: "all", label: "All Actions" },
  { id: RECOMMENDATION_CATEGORIES.OUTDOOR_ROUTINE, label: "Outdoor Routine" },
  {
    id: RECOMMENDATION_CATEGORIES.HOUSEHOLD_REDUCTION,
    label: "Household",
  },
  { id: RECOMMENDATION_CATEGORIES.COMMUNITY, label: "Community" },
];

export default function ActionPlanSection({
  profile,
  recommendations,
  completedActionIds,
  onToggleAction,
  onUseStarterProfile,
}) {
  const [selectedTab, setSelectedTab] = useState("all");

  const visibleItems =
    selectedTab === "all"
      ? recommendations
      : recommendations.filter((item) => item.category === selectedTab);

  const completedCount = recommendations.filter((item) =>
    completedActionIds.includes(item.id)
  ).length;

  return (
    <Card
      id="action-plan-heading"
      title="Today's Personalized Action Plan"
      subtitle="Context-aware outdoor, household, and community actions driven by your profile & live AQI"
      icon={CheckSquareIcon}
      headerAction={
        profile.isConfigured && recommendations.length > 0 ? (
          <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
            {completedCount} of {recommendations.length} done
          </span>
        ) : null
      }
    >
      {!profile.isConfigured ? (
        <StateNotice
          variant="empty"
          title="Complete or apply your household profile to unlock personalized actions"
          message="Your action plan adapts to live AQI conditions, sensitive groups, commute mode, and indoor habits. Complete the 3-step profile or apply sensible defaults."
          actionLabel="Apply Starter Profile"
          onAction={onUseStarterProfile}
        />
      ) : (
        <div className="space-y-4">
          <div
            role="group"
            aria-label="Filter action plan categories"
            className="flex flex-wrap gap-1.5"
          >
            {CATEGORY_TABS.map((tab) => {
              const active = selectedTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedTab(tab.id)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-teal-700 text-white"
                      : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {visibleItems.length === 0 ? (
            <StateNotice
              variant="empty"
              title="No actions in this category right now"
              message="Switch back to All Actions to view all generated recommendations."
              actionLabel="Show All"
              onAction={() => setSelectedTab("all")}
            />
          ) : (
            <div className="space-y-3">
              {visibleItems.map((item) => (
                <RecommendationCard
                  key={item.id}
                  recommendation={item}
                  checkable
                  checked={completedActionIds.includes(item.id)}
                  onToggle={onToggleAction}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
