export interface DiscordRole {
  id: string;
  name: string;
  color: string | null;
  position: number;
}

export interface DiscordAuthor {
  id: string;
  name: string;
  discriminator: string;
  nickname: string;
  color: string;
  isBot: boolean;
  roles: DiscordRole[];
  avatarUrl: string;
}

export interface DiscordReaction {
  emoji: { id: string | null; name: string; imageUrl: string };
  count: number;
}

export interface DiscordMessage {
  id: string;
  type: string;
  timestamp: string;
  timestampEdited: string | null;
  content: string;
  author: DiscordAuthor;
  attachments: unknown[];
  embeds: unknown[];
  reactions: DiscordReaction[];
  mentions: { id: string }[];
}

export interface DiscordExport {
  guild: { id: string; name: string };
  channel: { id: string; name: string };
  messages: DiscordMessage[];
}
