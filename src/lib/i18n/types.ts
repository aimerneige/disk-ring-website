import type enMessages from './locales/en';

export type Messages = typeof enMessages.messages;
export type MessageKey = keyof Messages;

export interface LocaleMeta {
  code: string;
  name: string;
  shortName: string;
  match: string[];
  order: number;
}

export interface LocaleModule {
  meta: LocaleMeta;
  messages: Partial<Messages>;
}
