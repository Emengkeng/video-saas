import axios from 'axios';
import api from '../../api/client';

export type RefItem = {
  actor?: string;
  world?: World;
  look?: import('./looks').Look;
  role?: 'main' | 'supporting' | 'recurring' | 'extra' | 'crowd';
  name?: string;
  id: string;
  description: string;
  voice?: string;
};
export type Series = {
  world?: World;
  relationships?: Relationship[];
  pieces?: Piece[];
  notes?: string;
  bibleVersion?: number;
  id: string;
  title: string;
  cast: RefItem[];
  settings: RefItem[];
};
export type Shot = {
  day?: number;
  events?: { person: string; kind: 'learn' | 'use'; fact: string }[];
  transfers?: { item: string; from: string }[];
  placements?: Placement[];
  setting: string;
  cast: string[];
  speaker: string;
  line: string;
  action: string;
  framing: string;
  seconds: number;
};
export type Draft = { script: string; shots: Shot[] };
export type Board = {
  id: string;
  revision: string;
  approved?: boolean;
  status: string;
  story: Draft & { series: Series };
  board?: {
    shots: (Shot & { start: number; revision: string })[];
    seconds: number;
  };
};
export type Take = {
  _id: string;
  state: string;
  request: {
    video?: string;
    audio?: string;
    kind: string;
    shot: number;
    series?: string;
    board?: string;
  };
  selected?: { model: string };
  charged: number;
  released: number;
  ceiling: number;
  output?: string;
};
export type Index = {
  voices?: string[];
  environment: 'live' | 'simulate' | 'off';
  available?: number;
  takes: Take[];
  jobs: {
    _id: string;
    story?: { series: { title: string; _id: string } };
    status: string;
    approved?: boolean;
    mode: string;
    updated: string;
    board?: { seconds: number };
  }[];
  series: { _id: string; title: string; created: string }[];
};
export type Quote = {
  id: string;
  environment: string;
  reservationCredits: number;
  expiresAt: string;
  status: string;
  routes: {
    id: string;
    model: string;
    credits: number;
    provider: string;
    quality: number;
  }[];
};
export const waiting = (s: string) =>
  ['running', 'queued', 'reserved', 'polling', 'submitting'].includes(s);
export const locked = (t: Take) => waiting(t.state) || t.state === 'review';
export const stamp = (n: number) =>
  Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
export function message(e: unknown) {
  if (!axios.isAxiosError(e))
    return 'Could not complete this action. Check the saved version before retrying.';
  switch (e.response?.status) {
    case 400:
      return 'Check the names and shorten any long descriptions or lines.';
    case 507:
      return 'Export storage is full. Delete an old export or wait for cleanup.';
    case 402:
      return 'Insufficient credits. Check your balance before trying again.';
    case 403:
      return 'You no longer have access to this action.';
    case 404:
      return 'We couldn’t find this item in your workspace.';
    case 409:
      return e.response.data === 'no eligible route within limits\n'
        ? 'No option is available at this price and usage setting. Check your spending limit or try again later.'
        : 'This version or price is no longer available. Refresh before continuing.';
    default:
      return 'Connection interrupted. Check the last saved status before retrying.';
  }
}
export function client(tenant: string) {
  const headers = { 'X-Tenant-ID': tenant };
  return {
    remove: (path: string) => api.delete(path, { headers }),
    get: <T>(path: string, signal?: AbortSignal) =>
      api.get<T>(path, { headers, signal }).then((r) => r.data),
    post: <T>(path: string, data: unknown, key?: string) =>
      api
        .post<T>(path, data, {
          headers: { ...headers, ...(key ? { 'Idempotency-Key': key } : {}) },
        })
        .then((r) => r.data),
    blob: (path: string, signal?: AbortSignal) =>
      api
        .get<Blob>(path, { headers, signal, responseType: 'blob' })
        .then((r) => r.data),
  };
}
export type Studio = {
  http: ReturnType<typeof client>;
  index: Index;
  refresh: () => Promise<unknown>;
  scope: string;
  stale: boolean;
  owner: boolean;
};
export const blankShot = (setting: string): Shot => ({
  setting,
  cast: [],
  speaker: '',
  line: '',
  action: '',
  framing: 'Wide',
  seconds: 4,
});
export const sample: Series = {
  id: '',
  title: 'Borrowed Light',
  cast: [
    {
      id: 'Mira',
      description: 'A courier in a blue wool coat, carrying a brass lantern.',
      voice: 'voice1',
    },
    {
      id: 'Eli',
      description: 'A young watchman wearing a hooded cloak.',
      voice: 'voice2',
    },
  ],
  settings: [
    {
      id: 'Pass',
      description:
        'A moonlit mountain pass lined with fir trees. Deep indigo shadows and a warm pool of lantern light.',
    },
  ],
};
export const example: Draft = {
  script:
    'At the mountain pass, Mira gives Eli the last lantern. “Keep it burning.” He watches her walk into the dark.',
  shots: [
    {
      ...blankShot('Pass'),
      action: 'Mira and Eli meet beneath the firs.',
      cast: ['Mira', 'Eli'],
    },
    {
      ...blankShot('Pass'),
      action: 'Mira hands Eli the lantern.',
      cast: ['Mira', 'Eli'],
      speaker: 'Mira',
      line: 'Keep it burning.',
      framing: 'Medium',
      seconds: 6,
    },
    {
      ...blankShot('Pass'),
      action: 'Eli watches her disappear into the dark.',
      cast: ['Eli'],
      framing: 'Close-up',
    },
  ],
};

export const mediaName = (kind: string) =>
  ({
    image: 'Picture',
    voice: 'Voice',
    plan: 'Scene plan',
    video: 'Video',
    lipsync: 'Matched speech',
  })[kind] ?? 'Media';
export const statusName = (state: string) =>
  ({
    settled: 'Ready',
    completed: 'Ready',
    review: 'Needs review',
    failed: 'Couldn’t finish',
    released: 'Credits returned',
    deleting: 'Deleting',
    reserved: 'Starting',
    queued: 'Waiting',
    rendering: 'Making movie',
  })[state] ?? 'In progress';
export type World = Partial<
  Record<'place' | 'period' | 'culture' | 'style' | 'language', string>
>;
export type Relationship = { from: string; kind: string; to: string };
export type Piece = {
  id: string;
  kind: 'prop' | 'variant' | 'outfit';
  name: string;
  description?: string;
  character?: string;
  age?: string;
};
export type Placement = { item: string; actor?: string };
