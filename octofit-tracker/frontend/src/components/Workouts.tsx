import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

const endpoint = '/api/workouts/suggestions/mona%40example.com';
const load = () => getJson<unknown>(endpoint);

export default function Workouts() {
  return (
    <CapabilityCard
      title="Workout suggestions"
      description="Recommend workouts from activity patterns."
      load={load}
      dataKey="suggestions"
      emptyText="No workout suggestions available."
      renderItem={(suggestion) => (
        <>
          <strong>{String(suggestion.title)}</strong>
          {suggestion.reason ? <> - {String(suggestion.reason)}</> : null}
        </>
      )}
    />
  );
}