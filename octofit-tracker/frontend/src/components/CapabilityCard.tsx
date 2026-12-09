import { useEffect, useState, type ReactNode } from 'react';
import { getJson } from '../api/client.js';

type ApiRecord = Record<string, unknown>;

function isApiRecord(value: unknown): value is ApiRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

type Props = {
  title: string;
  description: string;
  endpoint: string;
  dataKey: string;
  emptyText: string;
  renderItem: (item: ApiRecord, index: number) => ReactNode;
};

export function CapabilityCard({
  title,
  description,
  endpoint,
  dataKey,
  emptyText,
  renderItem,
}: Props) {
  const [items, setItems] = useState<ApiRecord[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setItems(null);
    setError('');

    getJson<unknown>(endpoint)
      .then((data) => {
        if (!active) return;
        const records = isApiRecord(data) ? data[dataKey] : undefined;
        if (!Array.isArray(records) || !records.every(isApiRecord)) {
          throw new Error('Invalid response from server');
        }
        setItems(records);
      })
      .catch((reason: unknown) => {
        if (!active) return;
        const message = reason instanceof Error ? reason.message : 'Unknown error';
        setError(`Unable to load ${title.toLowerCase()}: ${message}`);
      });

    return () => {
      active = false;
    };
  }, [endpoint, dataKey, title]);

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">{title}</h2>
        <p>{description}</p>
        {error ? (
          <p role="alert" className="text-danger">{error}</p>
        ) : items === null ? (
          <p role="status">Loading {title.toLowerCase()}...</p>
        ) : items.length === 0 ? (
          <p>{emptyText}</p>
        ) : (
          <ul className="list-unstyled mb-0">
            {items.map((item, index) => (
              <li className="mb-2" key={String(item._id ?? item.name ?? item.title ?? item.teamName ?? index)}>
                {renderItem(item, index)}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
