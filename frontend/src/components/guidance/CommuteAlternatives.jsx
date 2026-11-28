import Card from "../common/Card.jsx";
import { BikeIcon } from "../common/Icons.jsx";
import { COMMUTE_MODES } from "../../services/profileService.js";
import RecommendationCard from "./RecommendationCard.jsx";

export default function CommuteAlternatives({
  profile,
  recommendations,
  completedActionIds = [],
  onToggleAction,
}) {
  const currentModeLabel =
    COMMUTE_MODES.find((m) => m.value === profile.commuteMode)?.label ||
    "Public Transit";

  return (
    <Card
      id="commute-heading"
      title="Low-Emission Commute Alternatives"
      subtitle={`Tailored around your primary mode (${currentModeLabel}) and current pollutant levels`}
      icon={BikeIcon}
    >
      <div className="space-y-3">
        {recommendations.map((item) => (
          <RecommendationCard
            key={item.id}
            recommendation={item}
            checkable={Boolean(onToggleAction)}
            checked={completedActionIds.includes(item.id)}
            onToggle={onToggleAction}
          />
        ))}
      </div>
    </Card>
  );
}
