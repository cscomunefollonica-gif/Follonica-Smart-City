import { Personnel, Role, User } from '../types';

export interface UnifiedOperatorEntry {
  id: string;
  name: string;
  subtitle: string;
  aliasIds: string[];
}

interface BuildOperatorRosterOptions {
  userSubtitle?: string;
  workerSubtitleFallback?: string;
}

const normalizeEntityName = (value: string) => value.trim().toLowerCase().replace(/\s+/g, ' ');

type OperatorSource = 'USER' | 'WORKER';
type OperatorBucket = {
  id: string;
  name: string;
  subtitle: string;
  aliasIds: Set<string>;
  sources: Set<OperatorSource>;
};

export const buildUnifiedOperatorRoster = (
  users: User[] = [],
  municipalWorkers: Personnel[] = [],
  options: BuildOperatorRosterOptions = {}
): UnifiedOperatorEntry[] => {
  const {
    userSubtitle = 'Operatore comunale',
    workerSubtitleFallback = 'Operatore comunale'
  } = options;

  const buckets: OperatorBucket[] = [];

  const addCandidate = (candidate: { id?: string; name?: string; subtitle: string; source: OperatorSource }) => {
    const id = candidate.id?.trim();
    const name = candidate.name?.trim();
    if (!id || !name) return;

    const byId = buckets.find(bucket => bucket.aliasIds.has(id));
    if (byId) {
      byId.aliasIds.add(id);
      byId.sources.add(candidate.source);
      return;
    }

    const normalizedName = normalizeEntityName(name);
    const byNameFromOtherSource = buckets.find(
      bucket =>
        normalizeEntityName(bucket.name) === normalizedName &&
        !bucket.sources.has(candidate.source)
    );

    if (byNameFromOtherSource) {
      byNameFromOtherSource.aliasIds.add(id);
      byNameFromOtherSource.sources.add(candidate.source);

      // Prefer user IDs as canonical when both app user and worker row exist.
      if (candidate.source === 'USER') {
        byNameFromOtherSource.id = id;
        byNameFromOtherSource.name = name;
        byNameFromOtherSource.subtitle = candidate.subtitle;
      }
      return;
    }

    buckets.push({
      id,
      name,
      subtitle: candidate.subtitle,
      aliasIds: new Set([id]),
      sources: new Set([candidate.source])
    });
  };

  municipalWorkers.forEach(worker => {
    addCandidate({
      id: worker.id,
      name: worker.name,
      subtitle: worker.role || workerSubtitleFallback,
      source: 'WORKER'
    });
  });

  users
    .filter(user => user.role === Role.OPERATOR)
    .forEach(operator => {
      addCandidate({
        id: operator.id,
        name: operator.name,
        subtitle: userSubtitle,
        source: 'USER'
      });
    });

  return buckets.map(bucket => ({
    id: bucket.id,
    name: bucket.name,
    subtitle: bucket.subtitle,
    aliasIds: Array.from(bucket.aliasIds)
  }));
};
