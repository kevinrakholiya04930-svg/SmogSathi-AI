import { useEffect, useState } from "react";
import Card from "../common/Card.jsx";
import { InfoIcon, MapPinIcon, SlidersIcon } from "../common/Icons.jsx";
import {
  COMMUTE_MODES,
  COOKING_FUELS,
  DEFAULT_PROFILE,
  INDOOR_FILTRATION_OPTIONS,
  OUTDOOR_ACTIVITY_OPTIONS,
  PROFILE_FIELD_REASONS,
  SCHEDULE_OPTIONS,
  SENSITIVE_GROUP_OPTIONS,
  SMOKE_HABIT_OPTIONS,
  SUSTAINABILITY_GOAL_OPTIONS,
  VENTILATION_OPTIONS,
} from "../../services/profileService.js";

const ONBOARDING_STEPS = [
  { id: 1, title: "Home & Sensitivity" },
  { id: 2, title: "Commute & Schedule" },
  { id: 3, title: "Indoor Air & Goals" },
];

function findLabel(options, value, key = "value") {
  return options.find((item) => item[key] === value)?.label || value;
}

function ReasonText({ text }) {
  return <p className="mt-1 text-[11px] leading-snug text-slate-500">{text}</p>;
}

function CheckboxGroup({
  legend,
  optional = false,
  reason,
  options,
  selectedIds,
  onToggle,
}) {
  return (
    <fieldset>
      <legend className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
        <span>{legend}</span>
        {optional && (
          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
            Optional
          </span>
        )}
      </legend>
      {reason && <ReasonText text={reason} />}
      <div className="mt-2 space-y-1.5">
        {options.map((option) => {
          const checked = selectedIds.includes(option.id);
          return (
            <label
              key={option.id}
              className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                checked
                  ? "border-teal-300 bg-teal-50/60 text-teal-950"
                  : "border-slate-200 bg-slate-50/70 text-slate-800 hover:bg-slate-100"
              }`}
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => onToggle(option.id)}
                className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
              />
              <span>{option.label}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export default function HouseholdProfileForm({
  profile,
  validationErrors = {},
  onSave,
  onQuickStart,
  onReset,
}) {
  const [draft, setDraft] = useState(profile);
  const [isEditing, setIsEditing] = useState(!profile.isConfigured);
  const [step, setStep] = useState(1);
  const [statusNotice, setStatusNotice] = useState("");

  useEffect(() => {
    setDraft(profile);
    if (!profile.isConfigured) {
      setIsEditing(true);
    }
  }, [profile]);

  const toggleArrayItem = (field, itemId) => {
    setDraft((prev) => {
      const current = Array.isArray(prev[field]) ? prev[field] : [];
      const exists = current.includes(itemId);
      return {
        ...prev,
        [field]: exists
          ? current.filter((id) => id !== itemId)
          : [...current, itemId],
      };
    });
  };

  const handleStepNext = () => {
    setStatusNotice("");
    setStep((prev) => Math.min(ONBOARDING_STEPS.length, prev + 1));
  };

  const handleStepBack = () => {
    setStatusNotice("");
    setStep((prev) => Math.max(1, prev - 1));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const result = onSave(draft);
    if (result?.ok) {
      setIsEditing(false);
      setStep(1);
      setStatusNotice("Household profile saved locally.");
    }
  };

  const handleQuickStart = () => {
    const result = onQuickStart();
    if (result?.ok) {
      setIsEditing(false);
      setStep(1);
      setStatusNotice("Starter profile applied with sensible defaults.");
    }
  };

  const handleReset = () => {
    onReset();
    setDraft(DEFAULT_PROFILE);
    setStep(1);
    setIsEditing(true);
    setStatusNotice("Profile reset to defaults.");
  };

  const showStep = (stepNumber) => !profile.isConfigured ? step === stepNumber : true;

  return (
    <Card
      id="profile-settings-heading"
      title="Household & Lifestyle Profile"
      subtitle={
        profile.isConfigured && !isEditing
          ? "Stored locally on this device — edit or reset anytime"
          : "Quick, privacy-first setup using only air-quality essentials"
      }
      icon={SlidersIcon}
      headerAction={
        profile.isConfigured && !isEditing ? (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setStatusNotice("");
                setIsEditing(true);
              }}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Edit
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Reset
            </button>
          </div>
        ) : null
      }
    >
      {profile.isConfigured && !isEditing ? (
        <div className="space-y-4">
          <dl className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs sm:grid-cols-2">
            <div>
              <dt className="font-medium text-slate-500">Selected Location</dt>
              <dd className="mt-0.5 font-semibold text-slate-900">
                {profile.location?.label}
              </dd>
            </div>
            <div>
              <dt className="font-medium text-slate-500">Household Size</dt>
              <dd className="mt-0.5 font-semibold text-slate-900">
                {profile.householdSize} {profile.householdSize === 1 ? "member" : "members"}
              </dd>
            </div>
            <div>
              <dt className="font-medium text-slate-500">Commute Method</dt>
              <dd className="mt-0.5 font-semibold text-slate-900">
                {findLabel(COMMUTE_MODES, profile.commuteMode)}
              </dd>
            </div>
            <div>
              <dt className="font-medium text-slate-500">Work / School Schedule</dt>
              <dd className="mt-0.5 font-semibold text-slate-900">
                {findLabel(SCHEDULE_OPTIONS, profile.scheduleType)}
              </dd>
            </div>
            <div>
              <dt className="font-medium text-slate-500">Typical Outdoor Activity</dt>
              <dd className="mt-0.5 font-semibold text-slate-900">
                {findLabel(OUTDOOR_ACTIVITY_OPTIONS, profile.outdoorActivity)}
              </dd>
            </div>
            <div>
              <dt className="font-medium text-slate-500">Cooking &amp; Filtration</dt>
              <dd className="mt-0.5 font-semibold text-slate-900">
                {findLabel(COOKING_FUELS, profile.cookingFuel)} ·{" "}
                {findLabel(INDOOR_FILTRATION_OPTIONS, profile.indoorFiltration)}
              </dd>
            </div>
            <div>
              <dt className="font-medium text-slate-500">Ventilation</dt>
              <dd className="mt-0.5 font-semibold text-slate-900">
                {findLabel(VENTILATION_OPTIONS, profile.ventilationOption)}
              </dd>
            </div>
            <div>
              <dt className="font-medium text-slate-500">Sensitive Groups (Optional)</dt>
              <dd className="mt-0.5 font-semibold text-slate-900">
                {profile.sensitiveGroups.length > 0
                  ? profile.sensitiveGroups
                      .map((id) => findLabel(SENSITIVE_GROUP_OPTIONS, id, "id"))
                      .join(", ")
                  : "None selected"}
              </dd>
            </div>
          </dl>

          {profile.sustainabilityGoals.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {profile.sustainabilityGoals.map((goalId) => (
                <span
                  key={goalId}
                  className="rounded-full border border-teal-200 bg-teal-50 px-2.5 py-1 text-[11px] font-medium text-teal-900"
                >
                  {findLabel(SUSTAINABILITY_GOAL_OPTIONS, goalId, "id")}
                </span>
              ))}
            </div>
          )}

          {statusNotice && (
            <p
              role="status"
              aria-live="polite"
              className="text-xs font-medium text-teal-800"
            >
              {statusNotice}
            </p>
          )}
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="flex items-start gap-2 rounded-xl border border-teal-100 bg-teal-50/60 px-3 py-2.5 text-xs text-teal-950">
            <InfoIcon className="mt-0.5 h-4 w-4 text-teal-700" />
            <p>
              No names, emails, or street addresses are collected. Your profile
              is saved in this browser. When you send a Gemini chat message, your
              selected profile details (including sensitivity selections) and
              current air-quality context are sent to the backend and Google
              Gemini to generate a reply.
            </p>
          </div>

          {!profile.isConfigured && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-teal-800">
                  Step {step} of {ONBOARDING_STEPS.length}:{" "}
                  {ONBOARDING_STEPS[step - 1].title}
                </span>
                <button
                  type="button"
                  onClick={handleQuickStart}
                  className="font-semibold text-teal-700 underline-offset-2 hover:underline"
                >
                  Skip &amp; use defaults
                </button>
              </div>
              <div className="grid grid-cols-3 gap-1.5" aria-hidden="true">
                {ONBOARDING_STEPS.map((item) => (
                  <div
                    key={item.id}
                    className={`h-1.5 rounded-full ${
                      item.id <= step ? "bg-teal-700" : "bg-slate-200"
                    }`}
                  />
                ))}
              </div>
            </div>
          )}

          {showStep(1) && (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                    <MapPinIcon className="h-3.5 w-3.5 text-teal-700" />
                    Selected City / Location
                  </span>
                  <span className="font-semibold text-teal-800">
                    {draft.location?.label || "Using header location"}
                  </span>
                </div>
                <ReasonText text={PROFILE_FIELD_REASONS.location} />
              </div>

              <div>
                <label
                  htmlFor="household-size"
                  className="block text-xs font-semibold text-slate-800"
                >
                  Household Size (1–20)
                </label>
                <ReasonText text={PROFILE_FIELD_REASONS.householdSize} />
                <input
                  id="household-size"
                  type="number"
                  min={1}
                  max={20}
                  step={1}
                  value={draft.householdSize}
                  aria-invalid={Boolean(validationErrors.householdSize)}
                  aria-describedby={
                    validationErrors.householdSize
                      ? "household-size-error"
                      : undefined
                  }
                  onChange={(e) => {
                    const raw = e.target.value;
                    setDraft((prev) => ({
                      ...prev,
                      householdSize: raw === "" ? "" : Number(raw),
                    }));
                  }}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                />
                {validationErrors.householdSize && (
                  <p
                    id="household-size-error"
                    role="alert"
                    className="mt-1 text-xs font-medium text-rose-700"
                  >
                    {validationErrors.householdSize}
                  </p>
                )}
              </div>

              <CheckboxGroup
                legend="Sensitive Groups at Home"
                optional
                reason={PROFILE_FIELD_REASONS.sensitiveGroups}
                options={SENSITIVE_GROUP_OPTIONS}
                selectedIds={draft.sensitiveGroups}
                onToggle={(id) => toggleArrayItem("sensitiveGroups", id)}
              />
            </div>
          )}

          {showStep(2) && (
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="commute-mode"
                  className="block text-xs font-semibold text-slate-800"
                >
                  Main Commute Method
                </label>
                <ReasonText text={PROFILE_FIELD_REASONS.commuteMode} />
                <select
                  id="commute-mode"
                  value={draft.commuteMode}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, commuteMode: e.target.value }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                >
                  {COMMUTE_MODES.map((mode) => (
                    <option key={mode.value} value={mode.value}>
                      {mode.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="outdoor-activity"
                  className="block text-xs font-semibold text-slate-800"
                >
                  Typical Outdoor Activity
                </label>
                <ReasonText text={PROFILE_FIELD_REASONS.outdoorActivity} />
                <select
                  id="outdoor-activity"
                  value={draft.outdoorActivity}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      outdoorActivity: e.target.value,
                    }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                >
                  {OUTDOOR_ACTIVITY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="schedule-type"
                  className="block text-xs font-semibold text-slate-800"
                >
                  Work or School Schedule
                </label>
                <ReasonText text={PROFILE_FIELD_REASONS.scheduleType} />
                <select
                  id="schedule-type"
                  value={draft.scheduleType}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      scheduleType: e.target.value,
                    }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                >
                  {SCHEDULE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {showStep(3) && (
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="cooking-fuel"
                  className="block text-xs font-semibold text-slate-800"
                >
                  Primary Cooking Fuel
                </label>
                <ReasonText text={PROFILE_FIELD_REASONS.cookingFuel} />
                <select
                  id="cooking-fuel"
                  value={draft.cookingFuel}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, cookingFuel: e.target.value }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                >
                  {COOKING_FUELS.map((fuel) => (
                    <option key={fuel.value} value={fuel.value}>
                      {fuel.label}
                    </option>
                  ))}
                </select>
              </div>

              <CheckboxGroup
                legend="Indoor Smoke-Related Habits"
                optional
                reason={PROFILE_FIELD_REASONS.smokeHabits}
                options={SMOKE_HABIT_OPTIONS}
                selectedIds={draft.smokeHabits}
                onToggle={(id) => toggleArrayItem("smokeHabits", id)}
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="indoor-filtration"
                    className="block text-xs font-semibold text-slate-800"
                  >
                    Indoor Filtration
                  </label>
                  <ReasonText text={PROFILE_FIELD_REASONS.indoorFiltration} />
                  <select
                    id="indoor-filtration"
                    value={draft.indoorFiltration}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        indoorFiltration: e.target.value,
                      }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                  >
                    {INDOOR_FILTRATION_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="ventilation-option"
                    className="block text-xs font-semibold text-slate-800"
                  >
                    Ventilation Access
                  </label>
                  <ReasonText text={PROFILE_FIELD_REASONS.ventilationOption} />
                  <select
                    id="ventilation-option"
                    value={draft.ventilationOption}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        ventilationOption: e.target.value,
                      }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                  >
                    {VENTILATION_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <CheckboxGroup
                legend="Sustainability Goals"
                optional
                reason={PROFILE_FIELD_REASONS.sustainabilityGoals}
                options={SUSTAINABILITY_GOAL_OPTIONS}
                selectedIds={draft.sustainabilityGoals}
                onToggle={(id) => toggleArrayItem("sustainabilityGoals", id)}
              />
            </div>
          )}

          {validationErrors.form && (
            <p role="alert" className="text-xs font-medium text-rose-700">
              {validationErrors.form}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            {!profile.isConfigured ? (
              <>
                <div className="flex items-center gap-2">
                  {step > 1 && (
                    <button
                      type="button"
                      onClick={handleStepBack}
                      className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      Back
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {step < ONBOARDING_STEPS.length ? (
                    <button
                      type="button"
                      onClick={handleStepNext}
                      className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
                    >
                      Next
                    </button>
                  ) : (
                    <button
                      type="submit"
                      className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
                    >
                      Save Profile
                    </button>
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
                  >
                    Save Changes
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDraft(profile);
                      setIsEditing(false);
                    }}
                    className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    Cancel
                  </button>
                </div>
                <button
                  type="button"
                  onClick={handleReset}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Reset
                </button>
              </>
            )}
          </div>

          {statusNotice && (
            <p
              role="status"
              aria-live="polite"
              className="text-xs font-medium text-teal-800"
            >
              {statusNotice}
            </p>
          )}
        </form>
      )}
    </Card>
  );
}
