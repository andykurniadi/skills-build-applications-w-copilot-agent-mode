import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

const endpoint = '/api/teams';
const load = () => getJson<unknown>(endpoint);

export default function Teams() {
  return (
    <CapabilityCard
      title="Teams"
      description="Manage teams and members."
      load={load}
      dataKey="teams"
      emptyText="No teams available."
      renderItem={(team) => (
        <>{String(team.name)}{team.mascot ? ` (${String(team.mascot)})` : ''}</>
      )}
    />
  );
}
