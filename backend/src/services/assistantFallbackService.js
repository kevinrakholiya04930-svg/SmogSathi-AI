const TOPIC_KEYWORDS = {
  indoor: /indoor|home|room|purifier|filter|dust|ventilat|window|cook|kitchen|sleep/i,
  commute: /commut|travel|traffic|transport|bus|car|walk|cycl|bik|route/i,
  outdoor: /outside|outdoor|exercise|play|run|school|child|sport|smog|aqi|pollut|air quality/i,
  sustainable: /sustain|eco|emission|green|alternative|low.emission/i,
};

function recommendationMatchesTopic(recommendation, topic) {
  const searchable = [
    recommendation.category,
    recommendation.title,
    recommendation.action,
  ].join(" ");
  return TOPIC_KEYWORDS[topic].test(searchable);
}

function buildAirQualityNote(airQuality, location) {
  if (airQuality.dataStatus === "unavailable") {
    return `Live air-quality data is unavailable for ${location}; this answer does not assume a current reading.`;
  }
  if (airQuality.dataStatus === "stale") {
    return `The air-quality reading for ${location} is stale. Refresh the dashboard before using it to time outdoor activities.`;
  }

  const readings = [];
  if (Number.isFinite(airQuality.usAqi)) {
    readings.push(`US EPA AQI ${airQuality.usAqi}`);
  }
  if (Number.isFinite(airQuality.europeanAqi)) {
    readings.push(`European EAQI ${airQuality.europeanAqi}`);
  }
  if (Number.isFinite(airQuality.pollutants?.pm2_5)) {
    readings.push(`PM2.5 ${airQuality.pollutants.pm2_5}`);
  }

  return readings.length
    ? `Dashboard context for ${location}: ${readings.join(", ")}. These are model-derived Open-Meteo values, not CPCB readings.`
    : `Live pollution readings for ${location} are not available in the current dashboard context.`;
}

/** Provides useful, context-aware chat guidance when the Gemini service is unavailable. */
export function createLocalAssistantReply(validated, reason = "AI_UNAVAILABLE") {
  const question = validated.message;
  const topics = Object.entries(TOPIC_KEYWORDS)
    .filter(([, pattern]) => pattern.test(question))
    .map(([topic]) => topic);
  const recommendations = validated.context.engineRecommendations;
  const relevant = topics.length
    ? recommendations.filter((recommendation) =>
        topics.some((topic) => recommendationMatchesTopic(recommendation, topic))
      )
    : recommendations;
  const selected = (topics.length ? relevant : recommendations).slice(0, 3);
  const location = validated.context.selectedLocation.label;
  const lines = [
    "Gemini is unavailable, so this is SmogSathi's local guidance based on your dashboard context.",
    buildAirQualityNote(validated.context.airQuality, location),
  ];

  if (selected.length) {
    lines.push("Suggested actions:");
    for (const recommendation of selected) {
      const title = recommendation.title || recommendation.category || "Recommended action";
      const action = recommendation.action || "Follow this item in the Action Plan.";
      const impact = recommendation.expectedBenefit
        ? ` Direct impact: ${recommendation.expectedBenefit}`
        : "";
      lines.push(`• ${title}: ${action}${impact}`);
    }
  } else if (topics.includes("indoor")) {
    lines.push(
      "For low-cost indoor steps, damp-dust and mop instead of dry sweeping, reduce drafts around one clean-air room, and ventilate when outdoor air is better. Avoid indoor smoking and reduce cooking smoke where possible."
    );
  } else if (topics.includes("commute") || topics.includes("sustainable")) {
    lines.push(
      "Where practical, combine errands, avoid idling, and choose public transport, carpooling, walking, or cycling when the route and outdoor air conditions make them suitable. Fewer solo vehicle trips reduce tailpipe emissions; this app does not estimate a numeric reduction."
    );
  } else if (topics.includes("outdoor")) {
    lines.push(
      "Use the dashboard's current reading to time outdoor activity. Consider moving strenuous activity indoors when pollution is high, especially for household members marked as sensitive."
    );
  } else {
    lines.push(
      "Use the Action Plan and Indoor Air sections for the household-specific steps currently available. Refresh air-quality data before making time-sensitive outdoor plans."
    );
  }

  return {
    reply: lines.join("\n\n"),
    model: "SmogSathi Local Guidance",
    source: "local",
    providerIssue: reason,
    generatedAt: new Date().toISOString(),
    dataStatus: validated.context.airQuality.dataStatus,
  };
}