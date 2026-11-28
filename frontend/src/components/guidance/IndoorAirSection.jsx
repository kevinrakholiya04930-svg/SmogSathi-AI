import Card from "../common/Card.jsx";
import { HomeIcon } from "../common/Icons.jsx";
import RecommendationCard from "./RecommendationCard.jsx";

export default function IndoorAirSection({
  recommendations,
  completedActionIds = [],
  onToggleAction,
}) {
  return (
    <Card
      id="indoor-air-heading"
      title="Indoor Air Quality Improvements"
      subtitle="Filtration, timed ventilation, and dust-control steps triggered by your home setup & outdoor air"
      icon={HomeIcon}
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
