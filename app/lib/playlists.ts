export type Track = {
  id: string;
  title: string;
  artist: string;
  film: string;
  year: number;
  duration: number;
  videoId: string;
};

// Only add videos you have the right to use, or rights-holder uploads with embedding enabled.
// One track = one line. Example shape:
// { id: "rain-01", title: "Song title", artist: "Artist", film: "Film", year: 1994, duration: 248, videoId: "AUTHORIZED_VIDEO_ID" },

export const monsoonMemories: Track[] = [
];

export const chaiAndCassettes: Track[] = [
];

export const lateNightRadio: Track[] = [
];

export const playlists = {
  monsoon: {
    label: "Monsoon Memories",
    tracks: monsoonMemories,
  },
  chai: {
    label: "Chai & Cassettes",
    tracks: chaiAndCassettes,
  },
  radio: {
    label: "Late Night Radio",
    tracks: lateNightRadio,
  },
} as const;

export type PlaylistKey = keyof typeof playlists;
