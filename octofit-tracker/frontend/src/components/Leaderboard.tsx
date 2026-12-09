import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

const endpoint = '/api/leaderboard';
const load = () => getJson<unknown>(endpoint);

export default function Leaderboard() {
  return (
    <CapabilityCard
      title="Leaderboard"
      description="Compare team point totals."
      load={load}
      dataKey="leaderboard"
      emptyText="No leaderboard scores yet."
      renderItem={(entry) => (
        <>#{String(entry.rank)} {String(entry.teamName)} - {String(entry.totalPoints)} points</>
      )}
    />
  );
}
