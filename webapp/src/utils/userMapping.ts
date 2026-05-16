import { DiscordAuthor } from '../types/discord';

export interface UserIdentity {
  canonicalId: string;
  displayName: string;
  color: string;
}

// Map Discord account ID → canonical identity.
// Covers all known accounts; Brendan's deleted accounts are caught by the
// fallback below since "Deleted User" is the only unknown in this server.
const ID_MAP: Record<string, UserIdentity> = {
  '156927551766265856': { canonicalId: 'will',    displayName: 'Will',    color: '#3498DB' }, // cue99
  '156933061240553473': { canonicalId: 'murray',  displayName: 'Murray',  color: '#E67E22' }, // haskol
  '156929947678670848': { canonicalId: 'spencer', displayName: 'Spencer', color: '#E74C3C' }, // killdey
  '156956701780738049': { canonicalId: 'greg',    displayName: 'Greg',    color: '#1ABC9C' }, // gloppygamer
  '156934377010495488': { canonicalId: 'joey',    displayName: 'Joey',    color: '#C920DD' }, // northyew
  '456226577798135808': { canonicalId: 'brendan', displayName: 'Brendan', color: '#F1C40F' }, // deleted (2016 ban)
};

const BOTS: UserIdentity    = { canonicalId: 'bots',    displayName: 'Bots',    color: '#95A5A6' };
const BRENDAN: UserIdentity = { canonicalId: 'brendan', displayName: 'Brendan', color: '#F1C40F' };

export function resolveIdentity(author: DiscordAuthor): UserIdentity {
  if (author.isBot) return BOTS;
  const known = ID_MAP[author.id];
  if (known) return known;
  // Catch any additional banned/deleted Brendan accounts
  if (author.name.startsWith('Deleted User')) return BRENDAN;
  // Fallback: unknown account, show as-is
  return { canonicalId: author.id, displayName: author.nickname || author.name, color: author.color || '#7289da' };
}
