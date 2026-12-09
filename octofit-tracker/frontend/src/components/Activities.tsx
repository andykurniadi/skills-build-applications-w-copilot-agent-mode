import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

const endpoint = '/api/activities';
const load = () => getJson<unknown>(endpoint);

export default function Activities() {
  return (
    <CapabilityCard
      title="Activities"
      description="Track student activity minutes and points."
      load={load}
      dataKey="activities"
      emptyText="No activities yet."
      renderItem={(activity) => (
        <>{String(activity.type)} - {String(activity.minutes)} minutes ({String(activity.points)} points)</>
      )}
    />
  );
}
