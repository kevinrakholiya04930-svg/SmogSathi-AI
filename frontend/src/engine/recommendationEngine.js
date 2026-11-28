import {
  DEFAULT_PROFILE,
  normalizeProfile,
} from "../services/profileService.js";

export const RECOMMENDATION_CATEGORIES = Object.freeze({
  OUTDOOR_ROUTINE: "outdoor_routine",
  INDOOR_AIR: "indoor_air",
  COMMUTE: "commute",
  HOUSEHOLD_REDUCTION: "household_reduction",
  COMMUNITY: "community",
});

export const CATEGORY_LABELS = Object.freeze({
  [RECOMMENDATION_CATEGORIES.OUTDOOR_ROUTINE]: "Outdoor Activity & Routine",
  [RECOMMENDATION_CATEGORIES.INDOOR_AIR]: "Indoor Air Quality",
  [RECOMMENDATION_CATEGORIES.COMMUTE]: "Low-Emission Commute",
  [RECOMMENDATION_CATEGORIES.HOUSEHOLD_REDUCTION]: "Household Pollution Reduction",
  [RECOMMENDATION_CATEGORIES.COMMUNITY]: "Community Sustainable Actions",
});

export const PRIORITY_ORDER = Object.freeze({
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
});

function createRecommendation({
  id,
  category,
  title,
  action,
  relevance,
  priority,
  trigger,
  expectedBenefit,
  benefitType = "qualitative",
  calculationNote = null,
  alternative,
}) {
  return {
    id,
    category,
    categoryLabel: CATEGORY_LABELS[category] || category,
    title,
    action,
    relevance,
    priority,
    trigger,
    expectedBenefit,
    benefitType,
    calculationNote,
    alternative,
  };
}

function getMetric(value) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function extractAirQualityContext(airQualityData) {
  const current = airQualityData?.current || {};
  const indices = current.indices || {};
  const pollutants = current.pollutants || {};

  const usAqi = getMetric(indices.usAqi?.value);
  const europeanAqi = getMetric(indices.europeanAqi?.value);
  const pm25 = getMetric(pollutants.pm2_5?.value);
  const pm10 = getMetric(pollutants.pm10?.value);
  const no2 = getMetric(pollutants.nitrogen_dioxide?.value);
  const so2 = getMetric(pollutants.sulphur_dioxide?.value);
  const co = getMetric(pollutants.carbon_monoxide?.value);
  const o3 = getMetric(pollutants.ozone?.value);

  let severityTier = "unavailable";
  if (
    (usAqi !== null && usAqi >= 201) ||
    (europeanAqi !== null && europeanAqi >= 80) ||
    (pm25 !== null && pm25 >= 150.5)
  ) {
    severityTier = "severe_or_very_unhealthy";
  } else if (
    (usAqi !== null && usAqi >= 151) ||
    (europeanAqi !== null && europeanAqi >= 60) ||
    (pm25 !== null && pm25 >= 55.5)
  ) {
    severityTier = "unhealthy";
  } else if (
    (usAqi !== null && usAqi >= 101) ||
    (europeanAqi !== null && europeanAqi >= 40) ||
    (pm25 !== null && pm25 >= 35.5)
  ) {
    severityTier = "sensitive_caution";
  } else if (usAqi !== null || europeanAqi !== null || pm25 !== null) {
    severityTier = "moderate_or_good";
  }

  // Identify the cleanest upcoming daytime hour (09:00-17:00) from forecast when available
  const hourly = Array.isArray(airQualityData?.forecast?.hourly)
    ? airQualityData.forecast.hourly
    : [];
  let cleanestDaytimeSlot = null;
  let forecastPeakUsAqi = null;

  for (const slot of hourly) {
    const slotUsAqi = getMetric(slot?.usAqi);
    if (slotUsAqi !== null) {
      if (forecastPeakUsAqi === null || slotUsAqi > forecastPeakUsAqi) {
        forecastPeakUsAqi = slotUsAqi;
      }
    }

    const hourStr = typeof slot?.time === "string" ? slot.time.split("T")[1] : null;
    const hourNum = hourStr ? Number.parseInt(hourStr.slice(0, 2), 10) : NaN;
    if (hourNum >= 9 && hourNum <= 17 && slotUsAqi !== null) {
      if (!cleanestDaytimeSlot || slotUsAqi < cleanestDaytimeSlot.usAqi) {
        cleanestDaytimeSlot = {
          hour: hourStr.slice(0, 5),
          usAqi: slotUsAqi,
        };
      }
    }
  }

  return {
    usAqi,
    europeanAqi,
    pm25,
    pm10,
    no2,
    so2,
    co,
    o3,
    severityTier,
    cleanestDaytimeSlot,
    forecastPeakUsAqi,
  };
}

function formatTriggerSummary(locationLabel, aqiCtx, extraParts = []) {
  const parts = [`Location: ${locationLabel}`];
  if (aqiCtx.usAqi !== null) {
    parts.push(`US AQI ${Math.round(aqiCtx.usAqi)}`);
  } else if (aqiCtx.europeanAqi !== null) {
    parts.push(`European AQI ${Math.round(aqiCtx.europeanAqi)}`);
  } else {
    parts.push("Live AQI unavailable");
  }
  if (aqiCtx.pm25 !== null) {
    parts.push(`PM2.5 ${aqiCtx.pm25.toFixed(1)} μg/m³`);
  }
  if (aqiCtx.pm10 !== null && aqiCtx.pm10 >= 100) {
    parts.push(`PM10 ${aqiCtx.pm10.toFixed(1)} μg/m³`);
  }
  return [...parts, ...extraParts.filter(Boolean)].join(" · ");
}

function buildOutdoorRecommendations(profile, aqiCtx, locationLabel) {
  const recs = [];
  const hasSensitive = profile.sensitiveGroups.length > 0;
  const isVigorousOutdoor =
    profile.outdoorActivity === "exercise_sports" ||
    profile.outdoorActivity === "outdoor_work";
  const isHighPollution =
    aqiCtx.severityTier === "severe_or_very_unhealthy" ||
    aqiCtx.severityTier === "unhealthy";

  if (isHighPollution) {
    recs.push(
      createRecommendation({
        id: "outdoor-move-exercise-indoors",
        category: RECOMMENDATION_CATEGORIES.OUTDOOR_ROUTINE,
        title: isVigorousOutdoor
          ? "Pause vigorous outdoor workouts and move activity indoors"
          : "Limit prolonged outdoor exertion and keep errands brief",
        action: isVigorousOutdoor
          ? "Replace outdoor running, sports, or heavy exertion with low-intensity indoor movement until modeled AQI improves."
          : "Keep outdoor errands short, avoid brisk exertion outdoors, and wear a well-fitted N95/KN95 mask if stepping out.",
        relevance: isVigorousOutdoor
          ? `Your profile lists "${profile.outdoorActivity.replace("_", " ")}" in ${locationLabel}, where high breathing rates draw elevated particulates deeper into the lungs.`
          : `Current conditions in ${locationLabel} present elevated particulate load for your ${profile.householdSize}-member household.`,
        priority:
          aqiCtx.severityTier === "severe_or_very_unhealthy" || isVigorousOutdoor
            ? "critical"
            : "high",
        trigger: formatTriggerSummary(locationLabel, aqiCtx, [
          `Outdoor activity: ${profile.outdoorActivity}`,
        ]),
        expectedBenefit:
          "Reduces acute inhalation of fine particulates and airway irritation during high-smog periods.",
        benefitType: "qualitative",
        alternative:
          "If outdoor travel is unavoidable, shift to slow-paced walking away from traffic and postpone vigorous training.",
      })
    );

    if (hasSensitive) {
      recs.push(
        createRecommendation({
          id: "outdoor-sensitive-precaution",
          category: RECOMMENDATION_CATEGORIES.OUTDOOR_ROUTINE,
          title: "Protect children, older adults, and sensitive lungs outdoors",
          action:
            "Keep sensitive household members indoors during peak haze; use a snug N95/KN95 mask for essential trips and consult a qualified clinician if breathing discomfort occurs.",
          relevance: `Your household includes sensitive groups (${profile.sensitiveGroups.join(", ")}), who face higher irritation risk at elevated PM levels.`,
          priority: "critical",
          trigger: formatTriggerSummary(locationLabel, aqiCtx, [
            `Sensitive groups: ${profile.sensitiveGroups.join(", ")}`,
          ]),
          expectedBenefit:
            "Lowers short-term respiratory stress and particulate exposure for vulnerable family members.",
          benefitType: "qualitative",
          alternative:
            "Arrange remote school/work participation or indoor play areas when sustained severe haze is present.",
        })
      );
    }

    if (
      profile.scheduleType === "early_morning" ||
      profile.scheduleType === "evening_shift"
    ) {
      const windowAdvice = aqiCtx.cleanestDaytimeSlot
        ? `Target errands near ${aqiCtx.cleanestDaytimeSlot.hour} (lowest modeled daytime US AQI: ${Math.round(aqiCtx.cleanestDaytimeSlot.usAqi)}).`
        : "Shift non-fixed errands into mid-afternoon (1–4 PM) when winter ground-level inversion weakens.";

      recs.push(
        createRecommendation({
          id: "outdoor-shift-schedule-window",
          category: RECOMMENDATION_CATEGORIES.OUTDOOR_ROUTINE,
          title: "Shift flexible outdoor tasks away from cold inversion hours",
          action: windowAdvice,
          relevance: `Your "${profile.scheduleType.replace("_", " ")}" schedule overlaps with colder morning/evening hours when winter smog traps pollutants near street level.`,
          priority: "high",
          trigger: formatTriggerSummary(locationLabel, aqiCtx, [
            `Schedule: ${profile.scheduleType}`,
            aqiCtx.cleanestDaytimeSlot
              ? `Forecast minimum: ${aqiCtx.cleanestDaytimeSlot.hour}`
              : null,
          ]),
          expectedBenefit:
            "Avoids peak ground-level pollutant accumulation during morning and late-evening thermal inversions.",
          benefitType: "qualitative",
          alternative:
            "Combine essential morning/evening trips into a single direct route and wear a fitted particulate mask.",
        })
      );
    }
  } else if (aqiCtx.severityTier === "sensitive_caution") {
    recs.push(
      createRecommendation({
        id: "outdoor-caution-pace",
        category: RECOMMENDATION_CATEGORIES.OUTDOOR_ROUTINE,
        title:
          hasSensitive || isVigorousOutdoor
            ? "Shorten intense outdoor workouts and add rest breaks"
            : "Prefer midday hours for longer outdoor errands",
        action:
          hasSensitive || isVigorousOutdoor
            ? "Scale back prolonged outdoor sports or heavy labor, especially for sensitive household members, and prefer moderate indoor exercise."
            : aqiCtx.cleanestDaytimeSlot
              ? `Schedule longer walks or errands around ${aqiCtx.cleanestDaytimeSlot.hour} (forecast US AQI ~${Math.round(aqiCtx.cleanestDaytimeSlot.usAqi)}).`
              : "Group outdoor errands between 1 PM and 4 PM when dispersion is typically stronger.",
        relevance: `Modeled air quality in ${locationLabel} is in a caution range for sensitive groups and sustained outdoor exertion.`,
        priority: hasSensitive || isVigorousOutdoor ? "high" : "medium",
        trigger: formatTriggerSummary(locationLabel, aqiCtx, [
          hasSensitive
            ? `Sensitive groups: ${profile.sensitiveGroups.join(", ")}`
            : `Activity: ${profile.outdoorActivity}`,
        ]),
        expectedBenefit:
          "Limits cumulative particulate dose while preserving manageable daily routines.",
        benefitType: "qualitative",
        alternative:
          "Split one long outdoor session into shorter, lower-intensity intervals away from busy roads.",
      })
    );
  } else if (aqiCtx.severityTier === "moderate_or_good") {
    const eveningSpikeExpected =
      aqiCtx.forecastPeakUsAqi !== null && aqiCtx.forecastPeakUsAqi >= 151;
    recs.push(
      createRecommendation({
        id: "outdoor-moderate-window",
        category: RECOMMENDATION_CATEGORIES.OUTDOOR_ROUTINE,
        title: eveningSpikeExpected
          ? "Complete outdoor activities now before forecasted smog rises"
          : "Maintain normal outdoor routines with traffic-corridor awareness",
        action: eveningSpikeExpected
          ? `Current conditions are manageable, but the 24-hour forecast peaks around US AQI ${Math.round(aqiCtx.forecastPeakUsAqi)}. Finish outdoor errands before evening cooling.`
          : `Conditions in ${locationLabel} currently support normal outdoor activity for your household. Stick to quieter side streets away from heavy diesel traffic.`,
        relevance: `Tailored to your ${profile.outdoorActivity.replace("_", " ")} routine and current favorable conditions in ${locationLabel}.`,
        priority: eveningSpikeExpected ? "medium" : "low",
        trigger: formatTriggerSummary(locationLabel, aqiCtx, [
          eveningSpikeExpected
            ? `Forecast peak US AQI ${Math.round(aqiCtx.forecastPeakUsAqi)}`
            : null,
        ]),
        expectedBenefit:
          "Supports safe outdoor activity while avoiding roadside exhaust hotspots or upcoming evening haze.",
        benefitType: "qualitative",
        alternative:
          "If walking near heavy traffic junctions or experiencing throat irritation, shift indoors.",
      })
    );
  } else {
    recs.push(
      createRecommendation({
        id: "outdoor-unverified-caution",
        category: RECOMMENDATION_CATEGORIES.OUTDOOR_ROUTINE,
        title: "Check local air conditions before vigorous outdoor exercise",
        action:
          "Live air quality readings are currently unavailable. Avoid assuming air is clean for intense outdoor workouts—prefer midday light errands and verify conditions once reconnected.",
        relevance: `Protects your household (${hasSensitive ? "including sensitive members" : `${profile.householdSize} members`}) when live Open-Meteo data is offline or unresolved.`,
        priority: hasSensitive || isVigorousOutdoor ? "high" : "medium",
        trigger: formatTriggerSummary(locationLabel, aqiCtx, [
          "Fallback precaution rule",
        ]),
        expectedBenefit:
          "Prevents unintended high exposure during unmonitored winter smog episodes.",
        benefitType: "qualitative",
        alternative:
          "Choose indoor bodyweight or stretching routines until live local air quality readings load.",
      })
    );
  }

  return recs;
}

function buildIndoorRecommendations(profile, aqiCtx, locationLabel) {
  const recs = [];
  const hasSensitive = profile.sensitiveGroups.length > 0;
  const isPolluted =
    aqiCtx.severityTier === "severe_or_very_unhealthy" ||
    aqiCtx.severityTier === "unhealthy" ||
    aqiCtx.severityTier === "sensitive_caution";

  if (profile.indoorFiltration === "none") {
    recs.push(
      createRecommendation({
        id: "indoor-diy-clean-zone",
        category: RECOMMENDATION_CATEGORIES.INDOOR_AIR,
        title: "Create a low-cost clean-air sleeping room",
        action:
          "Designate one bedroom with sealed window/door gaps and consider building a DIY MERV-13 / HEPA box-fan filter if affordable.",
        relevance: `Your home currently has no mechanical air purifier, and your household spends ~8 hours nightly breathing indoor air in ${locationLabel}.`,
        priority: isPolluted && hasSensitive ? "critical" : isPolluted ? "high" : "medium",
        trigger: formatTriggerSummary(locationLabel, aqiCtx, [
          "Indoor filtration: none",
        ]),
        expectedBenefit:
          "Helps reduce fine particulate buildup in the primary sleeping space compared to unsealed rooms.",
        benefitType: "qualitative",
        alternative:
          "Use rolled damp towels along exterior door/window gaps and keep bedroom doors closed during peak outdoor smog.",
      })
    );
  } else {
    recs.push(
      createRecommendation({
        id: "indoor-purifier-optimization",
        category: RECOMMENDATION_CATEGORIES.INDOOR_AIR,
        title: "Keep filtration running steadily in closed sleeping rooms",
        action:
          "Run your purifier continuously on auto/medium with doors and windows shut, and vacuum the outer pre-filter weekly during winter smog.",
        relevance: `Maximizes the effectiveness of your ${profile.indoorFiltration === "hepa_purifier" ? "True HEPA purifier" : "DIY box-fan filter"} without wasting energy.`,
        priority: isPolluted ? "high" : "medium",
        trigger: formatTriggerSummary(locationLabel, aqiCtx, [
          `Filtration: ${profile.indoorFiltration}`,
        ]),
        expectedBenefit:
          "Maintains steadier indoor particulate capture and prevents clogged filters from losing airflow.",
        benefitType: "qualitative",
        alternative:
          "If covering multiple rooms with one unit, move it into the children's or elders' bedroom overnight.",
      })
    );
  }

  if (profile.ventilationOption === "sealed_ac" || profile.ventilationOption === "limited") {
    recs.push(
      createRecommendation({
        id: "indoor-sealed-ventilation",
        category: RECOMMENDATION_CATEGORIES.INDOOR_AIR,
        title: "Use brief midday ventilation only to refresh stale indoor air",
        action:
          "Keep AC/ventilation on indoor recirculation during smog hours; open a door or window for 10–15 minutes mid-afternoon only when outdoor haze eases.",
        relevance: `Your home relies on "${profile.ventilationOption.replace("_", " ")}", which traps indoor CO2 and cooking fumes if never refreshed.`,
        priority: "medium",
        trigger: formatTriggerSummary(locationLabel, aqiCtx, [
          `Ventilation: ${profile.ventilationOption}`,
        ]),
        expectedBenefit:
          "Balances indoor air freshness while minimizing outdoor particulate entry.",
        benefitType: "qualitative",
        alternative:
          "Run kitchen or bathroom exhaust briefly after cooking/bathing while keeping street-facing windows closed.",
      })
    );
  } else {
    recs.push(
      createRecommendation({
        id: "indoor-timed-cross-ventilation",
        category: RECOMMENDATION_CATEGORIES.INDOOR_AIR,
        title: isPolluted
          ? "Seal windows during morning/night smog; cross-ventilate briefly midday"
          : "Cross-ventilate rooms to flush indoor CO2 and kitchen aerosols",
        action: isPolluted
          ? aqiCtx.cleanestDaytimeSlot
            ? `Keep exterior windows shut during cold morning/evening hours and open opposite windows for 15–20 minutes near ${aqiCtx.cleanestDaytimeSlot.hour}.`
            : "Keep exterior windows shut during cold morning/evening inversion hours and open briefly between 1 PM and 4 PM."
          : "Open opposite windows for 20–30 minutes during midday to circulate fresh outdoor air.",
        relevance: `Matches your "${profile.ventilationOption.replace("_", " ")}" setup to outdoor hourly dispersion patterns in ${locationLabel}.`,
        priority: isPolluted ? "high" : "low",
        trigger: formatTriggerSummary(locationLabel, aqiCtx, [
          `Ventilation: ${profile.ventilationOption}`,
        ]),
        expectedBenefit:
          "Prevents outdoor winter smog peaks from pooling indoors while still clearing indoor buildup.",
        benefitType: "qualitative",
        alternative:
          "Use damp mopping instead of dry sweeping so settled dust is removed without opening windows during heavy haze.",
      })
    );
  }

  if (aqiCtx.pm10 !== null && aqiCtx.pm10 >= 100) {
    recs.push(
      createRecommendation({
        id: "indoor-damp-mopping-dust",
        category: RECOMMENDATION_CATEGORIES.INDOOR_AIR,
        title: "Replace dry sweeping with damp mopping and wipe entry mats",
        action:
          "Use a damp microfiber mop on floors and wipe window sills with a wet cloth; leave outdoor footwear near the entrance.",
        relevance: `Coarse dust (PM10) is elevated at ${aqiCtx.pm10.toFixed(1)} μg/m³ in ${locationLabel} and settles indoors quickly.`,
        priority: "medium",
        trigger: formatTriggerSummary(locationLabel, aqiCtx, [
          `Elevated PM10 (${aqiCtx.pm10.toFixed(1)} μg/m³)`,
        ]),
        expectedBenefit:
          "Captures settled dust instead of kicking coarse particulates back into breathing height.",
        benefitType: "qualitative",
        alternative:
          "Vacuum with a sealed-filter vacuum cleaner if damp mopping isn't practical on carpeted areas.",
      })
    );
  }

  return recs;
}

function buildCommuteRecommendations(profile, aqiCtx, locationLabel) {
  const recs = [];
  const no2Elevated = aqiCtx.no2 !== null && aqiCtx.no2 >= 60;
  const isSmoggy =
    aqiCtx.severityTier === "severe_or_very_unhealthy" ||
    aqiCtx.severityTier === "unhealthy" ||
    aqiCtx.severityTier === "sensitive_caution";

  if (profile.commuteMode === "car") {
    recs.push(
      createRecommendation({
        id: "commute-car-to-transit",
        category: RECOMMENDATION_CATEGORIES.COMMUTE,
        title: "Replace 2 solo car commute days per week with Metro or electric bus",
        action:
          "Shift at least two weekly office or market trips onto rapid public transit, or carpool with neighbors along the same corridor.",
        relevance: `You currently commute primarily by private car in ${locationLabel}${no2Elevated ? " where roadside NO2 is elevated" : ""}.`,
        priority: isSmoggy || no2Elevated ? "high" : "medium",
        trigger: formatTriggerSummary(locationLabel, aqiCtx, [
          "Commute: private car",
          no2Elevated ? `NO2 ${aqiCtx.no2.toFixed(1)} μg/m³` : null,
        ]),
        expectedBenefit:
          "Estimated ~4.2 kg CO2/week avoided while cutting local tailpipe NO2 and cold-start emissions.",
        benefitType: "quantitative_estimate",
        calculationNote:
          "Assumes 2 replaced solo petrol car round-trips/week × 16 km/trip (32 km/week) × 170 g CO2/km baseline (5.44 kg) minus ~40 g CO2/passenger-km urban rail factor (1.28 kg) = ~4.16 kg CO2/week net reduction.",
        alternative:
          "If transit doesn't serve your route, combine errands into one warm-engine loop and avoid idling over 30 seconds.",
      })
    );
  } else if (profile.commuteMode === "two_wheeler") {
    recs.push(
      createRecommendation({
        id: "commute-twowheeler-protection",
        category: RECOMMENDATION_CATEGORIES.COMMUTE,
        title: isSmoggy
          ? "Swap exposed two-wheeler rides for closed transit or add N95 protection"
          : "Maintain steady speeds and avoid tailpipe-dense junctions",
        action: isSmoggy
          ? "Use Metro or bus on heavy-smog corridors; when riding, wear a snug N95 respirator under your helmet and keep visor closed."
          : "Batch short two-wheeler trips into one midday run and switch off the engine at red lights over 30 seconds.",
        relevance:
          "Two-wheeler riders breathe directly behind vehicle exhaust pipes without cabin filtration.",
        priority: isSmoggy ? "high" : "medium",
        trigger: formatTriggerSummary(locationLabel, aqiCtx, [
          "Commute: two-wheeler",
        ]),
        expectedBenefit:
          "Significantly lowers direct inhalation of roadside black carbon, NO2, and PM2.5 during commutes.",
        benefitType: "qualitative",
        alternative:
          "Take parallel residential lanes instead of congested arterial corridors whenever safe.",
      })
    );
  } else if (profile.commuteMode === "walk_cycle") {
    recs.push(
      createRecommendation({
        id: "commute-active-route",
        category: RECOMMENDATION_CATEGORIES.COMMUTE,
        title: isSmoggy
          ? "Reroute walking/cycling off main roads and wear a fitted N95 mask"
          : "Keep zero-tailpipe walking and cycling along low-traffic lanes",
        action: isSmoggy
          ? "Move 1–2 blocks away from main traffic corridors, slow your pace to avoid deep mouth-breathing, and switch to transit if AQI reaches Very Poor/Hazardous."
          : "Continue zero-emission active commuting on tree-lined or residential streets.",
        relevance:
          "Active commuters inhale more air per minute, making route distance from diesel traffic critical during smog.",
        priority: isSmoggy ? "high" : "low",
        trigger: formatTriggerSummary(locationLabel, aqiCtx, [
          "Commute: walk/cycle",
        ]),
        expectedBenefit:
          "Maintains zero tailpipe emissions while reducing acute roadside pollutant exposure.",
        benefitType: "qualitative",
        alternative:
          "Take a feeder electric rickshaw or bus during morning/evening rush hours.",
      })
    );
  } else {
    recs.push(
      createRecommendation({
        id: "commute-maintain-low-emission",
        category: RECOMMENDATION_CATEGORIES.COMMUTE,
        title: "Keep low-emission transit/remote routines and batch essential trips",
        action:
          "Continue prioritizing Metro, bus, or remote workdays and consolidate grocery/school errands into single midday trips.",
        relevance: `Your primary mode (${profile.commuteMode.replace("_", " ")}) already avoids solo tailpipe congestion in ${locationLabel}.`,
        priority: "medium",
        trigger: formatTriggerSummary(locationLabel, aqiCtx, [
          `Commute: ${profile.commuteMode}`,
        ]),
        expectedBenefit:
          "Estimated ~1.7 kg CO2 avoided per 10 km solo car trip replaced, plus zero cold-start roadside emissions.",
        benefitType: "quantitative_estimate",
        calculationNote:
          "Conservative passenger-car tailpipe baseline: 170 g CO2/km × 10 km avoided solo trip = 1.70 kg CO2 avoided (excludes transit share if using Metro/bus).",
        alternative:
          "When booking cabs or autos for family trips, prefer shared rides or electric/CNG options.",
      })
    );
  }

  return recs;
}

function buildHouseholdReductionRecommendations(profile, aqiCtx, locationLabel) {
  const recs = [];

  if (profile.cookingFuel === "solid_fuel") {
    recs.push(
      createRecommendation({
        id: "household-clean-cooking",
        category: RECOMMENDATION_CATEGORIES.HOUSEHOLD_REDUCTION,
        title: "Shift away from wood, coal, or biomass cooking indoors",
        action:
          "Prioritize LPG or electric induction cooking for daily meals; if solid fuel must be used, cook in a well-vented semi-open space away from sleeping areas.",
        relevance:
          "Indoor solid-fuel burning produces concentrated PM2.5 and carbon monoxide, compounding winter smog indoors.",
        priority: "critical",
        trigger: formatTriggerSummary(locationLabel, aqiCtx, [
          "Cooking fuel: solid_fuel",
        ]),
        expectedBenefit:
          "Substantially lowers household indoor smoke, soot, and carbon monoxide accumulation.",
        benefitType: "qualitative",
        alternative:
          "Use an electric kettle, rice cooker, or single-burner induction plate for boiling water and quick dishes.",
      })
    );
  } else {
    recs.push(
      createRecommendation({
        id: "household-kitchen-capture",
        category: RECOMMENDATION_CATEGORIES.HOUSEHOLD_REDUCTION,
        title: "Vent cooking steam and frying aerosols directly outdoors",
        action:
          "Switch on the kitchen exhaust fan before heating oil, cover pots while simmering, and keep the kitchen door closed from bedrooms.",
        relevance: `Even clean fuels (${profile.cookingFuel.toUpperCase()}) generate fine cooking oil aerosols when preparing meals for ${profile.householdSize} ${profile.householdSize === 1 ? "person" : "people"}.`,
        priority: profile.smokeHabits.includes("frequent_frying") ? "high" : "medium",
        trigger: formatTriggerSummary(locationLabel, aqiCtx, [
          `Cooking fuel: ${profile.cookingFuel}`,
          profile.smokeHabits.includes("frequent_frying")
            ? "Habit: frequent frying"
            : null,
        ]),
        expectedBenefit:
          "Prevents cooking-generated PM2.5 spikes from lingering across living and sleeping rooms.",
        benefitType: "qualitative",
        alternative:
          "Crack the nearest kitchen window slightly while running a standing fan angled toward the window.",
      })
    );
  }

  const avoidableSmokeHabits = profile.smokeHabits.filter(
    (h) => h !== "frequent_frying"
  );
  if (avoidableSmokeHabits.length > 0) {
    recs.push(
      createRecommendation({
        id: "household-pause-smoke-habits",
        category: RECOMMENDATION_CATEGORIES.HOUSEHOLD_REDUCTION,
        title: "Pause indoor combustion sources on high-smog days",
        action:
          "Skip incense sticks, dhoop, scented candles, indoor open heating, or indoor smoking while winter rooms remain closed.",
        relevance: `Your profile noted indoor smoke habits (${avoidableSmokeHabits.join(", ")}), which release concentrated particulates in enclosed rooms.`,
        priority: "high",
        trigger: formatTriggerSummary(locationLabel, aqiCtx, [
          `Smoke habits: ${avoidableSmokeHabits.join(", ")}`,
        ]),
        expectedBenefit:
          "Eliminates an immediate, controllable source of indoor fine particulates and odor irritation.",
        benefitType: "qualitative",
        alternative:
          "Use flameless electric diffusers or keep ceremonial lighting strictly outdoors on a balcony away from open windows.",
      })
    );
  }

  if (
    profile.sustainabilityGoals.includes("energy_efficiency") ||
    profile.commuteMode === "car" ||
    profile.commuteMode === "two_wheeler"
  ) {
    recs.push(
      createRecommendation({
        id: "household-no-idling-and-power",
        category: RECOMMENDATION_CATEGORIES.HOUSEHOLD_REDUCTION,
        title: "Cut engine idling and unnecessary backup generator/appliance load",
        action:
          "Turn off vehicle engines at signals or school gates longer than 30 seconds, and unplug standby electronics or space heaters when rooms are empty.",
        relevance:
          "Reduces local fuel combustion and diesel generator demand during winter peak hours.",
        priority: "medium",
        trigger: formatTriggerSummary(locationLabel, aqiCtx, [
          "Goal/mode: fuel & power reduction",
        ]),
        expectedBenefit:
          "Lowers localized NO2/CO exhaust near homes and reduces household energy waste.",
        benefitType: "qualitative",
        alternative:
          "Pre-plan departures by 5 minutes so cold vehicles aren't left idling in driveways.",
      })
    );
  }

  return recs;
}

function buildCommunityRecommendations(profile, aqiCtx, locationLabel) {
  const recs = [];
  const wantsZeroBurning =
    profile.sustainabilityGoals.includes("zero_waste_burning") ||
    aqiCtx.severityTier === "severe_or_very_unhealthy" ||
    aqiCtx.severityTier === "unhealthy";

  if (wantsZeroBurning) {
    recs.push(
      createRecommendation({
        id: "community-compost-no-burning",
        category: RECOMMENDATION_CATEGORIES.COMMUNITY,
        title: "Compost dry leaves and report open waste burning locally",
        action:
          "Propose leaf-composting pits or municipal green-waste pickup in your apartment/RWA group instead of evening leaf bonfires.",
        relevance: `Open biomass and garbage burning is a major hyperlocal PM2.5 spike driver across neighborhoods in ${locationLabel}.`,
        priority:
          aqiCtx.severityTier === "severe_or_very_unhealthy" ? "high" : "medium",
        trigger: formatTriggerSummary(locationLabel, aqiCtx, [
          profile.sustainabilityGoals.includes("zero_waste_burning")
            ? "Goal: zero waste burning"
            : "High local smog",
        ]),
        expectedBenefit:
          "Prevents sudden evening smoke plumes from entering nearby homes and schools.",
        benefitType: "qualitative",
        alternative:
          "Bag dry leaves for municipal mulch collection or shred them as garden cover.",
      })
    );
  }

  const canPoolTrips =
    profile.commuteMode === "car" ||
    profile.sensitiveGroups.includes("children") ||
    profile.sustainabilityGoals.includes("reduce_car_trips");

  if (canPoolTrips) {
    recs.push(
      createRecommendation({
        id: "community-school-carpool",
        category: RECOMMENDATION_CATEGORIES.COMMUNITY,
        title: "Coordinate a rotating school-run or office carpool with 2 nearby families",
        action:
          "Share morning and afternoon pickups among neighboring households following the same school or office corridor.",
        relevance: `Supports your ${profile.householdSize}-member household while reducing morning gate congestion around schools and residential blocks.`,
        priority: profile.commuteMode === "car" ? "high" : "medium",
        trigger: formatTriggerSummary(locationLabel, aqiCtx, [
          `Commute: ${profile.commuteMode}`,
        ]),
        expectedBenefit:
          "Estimated ~8.5 kg CO2/week avoided per pooled car removed from a 10 km/day weekday school run.",
        benefitType: "quantitative_estimate",
        calculationNote:
          "Assumes 1 pooled car eliminates 10 km/day × 5 weekdays (50 vehicle-km/week) × 170 g CO2/km average passenger vehicle factor = 8.5 kg CO2/week avoided.",
        alternative:
          "Use an organized school bus or walking-bus group supervised by rotating parents on cleaner days.",
      })
    );
  } else {
    recs.push(
      createRecommendation({
        id: "community-cleaner-window-sharing",
        category: RECOMMENDATION_CATEGORIES.COMMUNITY,
        title: "Share daily cleaner-air windows and dust-control steps with neighbors",
        action:
          "Post daily modeled cleaner afternoon hours in your building/ward group and encourage wet sweeping of shared driveways and courtyards.",
        relevance: `Helps neighboring families in ${locationLabel} coordinate lower-dust cleaning and safer outdoor errands.`,
        priority: "low",
        trigger: formatTriggerSummary(locationLabel, aqiCtx, [
          "Community resilience rule",
        ]),
        expectedBenefit:
          "Multiplies community awareness and cuts shared courtyard dust resuspension.",
        benefitType: "qualitative",
        alternative:
          "Share practical DIY ventilation and damp-mopping tips with household staff and building caretakers.",
      })
    );
  }

  return recs;
}

/**
 * Generates deterministic, explainable, context-aware recommendations across 5 categories.
 * Keeps all decision rules pure and independent of React components.
 */
export function generateRecommendations({
  profile = DEFAULT_PROFILE,
  airQualityData = null,
  selectedLocation = null,
} = {}) {
  const normalizedProfile = normalizeProfile(
    profile,
    selectedLocation || profile?.location || DEFAULT_PROFILE.location
  );
  const locationLabel =
    selectedLocation?.label ||
    normalizedProfile.location?.label ||
    DEFAULT_PROFILE.location.label;
  const aqiCtx = extractAirQualityContext(airQualityData);

  const all = [
    ...buildOutdoorRecommendations(normalizedProfile, aqiCtx, locationLabel),
    ...buildIndoorRecommendations(normalizedProfile, aqiCtx, locationLabel),
    ...buildCommuteRecommendations(normalizedProfile, aqiCtx, locationLabel),
    ...buildHouseholdReductionRecommendations(
      normalizedProfile,
      aqiCtx,
      locationLabel
    ),
    ...buildCommunityRecommendations(normalizedProfile, aqiCtx, locationLabel),
  ].sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]);

  const byCategory = {
    [RECOMMENDATION_CATEGORIES.OUTDOOR_ROUTINE]: all.filter(
      (r) => r.category === RECOMMENDATION_CATEGORIES.OUTDOOR_ROUTINE
    ),
    [RECOMMENDATION_CATEGORIES.INDOOR_AIR]: all.filter(
      (r) => r.category === RECOMMENDATION_CATEGORIES.INDOOR_AIR
    ),
    [RECOMMENDATION_CATEGORIES.COMMUTE]: all.filter(
      (r) => r.category === RECOMMENDATION_CATEGORIES.COMMUTE
    ),
    [RECOMMENDATION_CATEGORIES.HOUSEHOLD_REDUCTION]: all.filter(
      (r) => r.category === RECOMMENDATION_CATEGORIES.HOUSEHOLD_REDUCTION
    ),
    [RECOMMENDATION_CATEGORIES.COMMUNITY]: all.filter(
      (r) => r.category === RECOMMENDATION_CATEGORIES.COMMUNITY
    ),
  };

  return {
    context: {
      locationLabel,
      severityTier: aqiCtx.severityTier,
      usAqi: aqiCtx.usAqi,
      europeanAqi: aqiCtx.europeanAqi,
      pm25: aqiCtx.pm25,
      pm10: aqiCtx.pm10,
      cleanestDaytimeSlot: aqiCtx.cleanestDaytimeSlot,
    },
    recommendations: all,
    byCategory,
  };
}
