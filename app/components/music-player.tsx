"use client";

import { track as trackAnalytics } from "@vercel/analytics";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { playlists, type PlaylistKey, type Track } from "../lib/playlists";

type YTStateEvent = { data: number; target: YTPlayer };
type YTErrorEvent = { data: number; target: YTPlayer };
type YTReadyEvent = { target: YTPlayer };

type YTPlayer = {
  playVideo: () => void;
  pauseVideo: () => void;
  cueVideoById: (videoId: string) => void;
  loadVideoById: (videoId: string) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  destroy: () => void;
};

type YTConstructor = new (
  elementId: string,
  config: {
    videoId: string;
    playerVars: Record<string, string | number>;
    events: {
      onReady: (event: YTReadyEvent) => void;
      onStateChange: (event: YTStateEvent) => void;
      onError: (event: YTErrorEvent) => void;
    };
  },
) => YTPlayer;

declare global {
  interface Window {
    YT?: {
      Player: YTConstructor;
      PlayerState: {
        ENDED: number;
        PLAYING: number;
        PAUSED: number;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

const PLAYING = 1;
const PAUSED = 2;
const ENDED = 0;

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const rounded = Math.floor(seconds);
  const minutes = Math.floor(rounded / 60);
  const remainder = rounded % 60;
  return `${minutes}:${remainder.toString().padStart(2, "0")}`;
}

function PlayIcon({ paused }: { paused: boolean }) {
  if (!paused) {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5 fill-current">
        <path d="M7 5.8v12.4c0 .8.9 1.3 1.6.8l9.1-6.2a1 1 0 0 0 0-1.6L8.6 5C7.9 4.5 7 5 7 5.8Z" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5 fill-current">
      <path d="M6.5 5.5h4v13h-4zM13.5 5.5h4v13h-4z" />
    </svg>
  );
}

function SkipIcon({ direction }: { direction: "prev" | "next" }) {
  const flip = direction === "prev" ? "rotate-180" : "";
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={`h-[18px] w-[18px] fill-current ${flip}`}>
      <path d="M5 6.6v10.8c0 .8.9 1.3 1.6.8l7.7-5.4a1 1 0 0 0 0-1.6L6.6 5.8C5.9 5.3 5 5.8 5 6.6ZM16.5 5.5h2v13h-2z" />
    </svg>
  );
}

function Vinyl({ size, playing }: { size: 64 | 80; playing: boolean }) {
  const sizeClass = size === 80 ? "h-20 w-20" : "h-16 w-16";

  return (
    <div
      aria-hidden="true"
      className={`vinyl-spin relative shrink-0 rounded-full border border-white/15 shadow-[0_8px_24px_rgba(0,0,0,0.36)] ${sizeClass} ${
        playing ? "[animation-play-state:running]" : "[animation-play-state:paused]"
      }`}
    >
      <div className="absolute inset-[7%] rounded-full border border-white/5" />
      <div className="absolute inset-[22%] rounded-full bg-gradient-to-br from-accent/85 to-accent-deep/85 ring-1 ring-white/15" />
      <div className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-black/70 ring-2 ring-white/40" />
    </div>
  );
}

function SeekBar({
  elapsed,
  duration,
  onSeek,
}: {
  elapsed: number;
  duration: number;
  onSeek: (seconds: number) => void;
}) {
  const dragging = useRef(false);
  const progress = duration > 0 ? Math.min(1, Math.max(0, elapsed / duration)) : 0;

  const seekFromPointer = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (duration <= 0) return;
      const rect = event.currentTarget.getBoundingClientRect();
      const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
      onSeek(ratio * duration);
    },
    [duration, onSeek],
  );

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    dragging.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    seekFromPointer(event);
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (dragging.current) seekFromPointer(event);
  };

  const stopDragging = (event: ReactPointerEvent<HTMLDivElement>) => {
    dragging.current = false;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  return (
    <div
      role="slider"
      aria-label="Seek"
      aria-valuemin={0}
      aria-valuemax={Math.max(duration, 0)}
      aria-valuenow={Math.min(elapsed, duration || elapsed)}
      tabIndex={0}
      className="group relative flex h-6 w-full touch-none cursor-pointer items-center outline-none"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={stopDragging}
      onPointerCancel={stopDragging}
      onKeyDown={(event) => {
        if (duration <= 0) return;
        if (event.key === "ArrowRight") onSeek(Math.min(duration, elapsed + 5));
        if (event.key === "ArrowLeft") onSeek(Math.max(0, elapsed - 5));
      }}
    >
      <div className="relative h-[3px] w-full overflow-visible rounded-full bg-white/15">
        <div
          className="absolute inset-y-0 left-0 origin-left rounded-full bg-accent shadow-[0_0_12px_var(--color-accent)]"
          style={{ width: `${progress * 100}%` }}
        />
        <div
          className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white opacity-0 shadow-[0_0_12px_var(--color-accent)] transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
          style={{ left: `${progress * 100}%` }}
        />
      </div>
    </div>
  );
}

function TimeReadout({ elapsed, duration }: { elapsed: number; duration: number }) {
  return (
    <div className="flex items-center gap-1 text-[10.5px] font-medium tabular-nums text-white/55">
      <span>{formatTime(elapsed)}</span>
      <span className="text-white/25">/</span>
      <span>{formatTime(duration)}</span>
    </div>
  );
}

function Transport({
  playing,
  disabled,
  onPrevious,
  onToggle,
  onNext,
  mobile = false,
}: {
  playing: boolean;
  disabled: boolean;
  onPrevious: () => void;
  onToggle: () => void;
  onNext: () => void;
  mobile?: boolean;
}) {
  const targetClass = mobile ? "h-11 w-11" : "h-10 w-10";

  return (
    <div className="flex shrink-0 items-center justify-center gap-1.5">
      <button
        type="button"
        aria-label="Previous track"
        disabled={disabled}
        onClick={onPrevious}
        className={`${targetClass} grid place-items-center rounded-full text-white/75 transition hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-25`}
      >
        <SkipIcon direction="prev" />
      </button>
      <button
        type="button"
        aria-label={playing ? "Pause" : "Play"}
        disabled={disabled}
        onClick={onToggle}
        className="grid h-[52px] w-[52px] place-items-center rounded-full bg-gradient-to-b from-accent to-accent-deep text-black ring-1 ring-white/25 shadow-[0_8px_24px_-8px_var(--color-accent)] transition hover:scale-[1.03] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-30"
      >
        <PlayIcon paused={playing} />
      </button>
      <button
        type="button"
        aria-label="Next track"
        disabled={disabled}
        onClick={onNext}
        className={`${targetClass} grid place-items-center rounded-full text-white/75 transition hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-25`}
      >
        <SkipIcon direction="next" />
      </button>
    </div>
  );
}

function PlaylistTabs({
  active,
  onChange,
}: {
  active: PlaylistKey;
  onChange: (key: PlaylistKey) => void;
}) {
  return (
    <div className="mb-2 flex max-w-full gap-1 overflow-x-auto rounded-full border border-white/10 bg-black/20 p-1 backdrop-blur-2xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {(Object.keys(playlists) as PlaylistKey[]).map((key) => (
        <button
          key={key}
          type="button"
          onClick={() => onChange(key)}
          className={`shrink-0 rounded-full px-3 py-1.5 text-[9px] font-semibold uppercase tracking-[0.11em] transition ${
            active === key ? "bg-white/14 text-white" : "text-white/45 hover:text-white/80"
          }`}
        >
          {playlists[key].label}
        </button>
      ))}
    </div>
  );
}

function VisibleYoutubeArtwork({ hasTrack }: { hasTrack: boolean }) {
  return (
    <div className="relative mb-2 aspect-video w-full overflow-hidden rounded-[22px] border border-white/10 bg-black/55 shadow-[0_18px_55px_-18px_rgba(0,0,0,0.95)] sm:rounded-[28px]">
      {hasTrack ? (
        <div id="youtube-player" className="absolute inset-0 h-full w-full [&>iframe]:h-full [&>iframe]:w-full" />
      ) : (
        <div className="absolute inset-0 grid place-items-center p-6 text-center">
          <div>
            <div className="mx-auto mb-3 h-10 w-10 rounded-full border border-white/10 bg-white/5 p-2.5">
              <svg viewBox="0 0 24 24" aria-hidden="true" className="h-full w-full fill-white/60">
                <path d="M8.2 6.1v11.8c0 .7.8 1.2 1.4.8l8.7-5.9a1 1 0 0 0 0-1.6L9.6 5.3c-.6-.4-1.4 0-1.4.8Z" />
              </svg>
            </div>
            <p className="text-xs font-medium text-white/70">Add an authorized YouTube video ID to a playlist.</p>
            <p className="mt-1 text-[10px] leading-relaxed text-white/35">The embedded player will stay fully visible here.</p>
          </div>
        </div>
      )}
    </div>
  );
}

function DesktopPlayer({
  currentTrack,
  playing,
  elapsed,
  duration,
  onSeek,
  onPrevious,
  onToggle,
  onNext,
}: {
  currentTrack: Track | null;
  playing: boolean;
  elapsed: number;
  duration: number;
  onSeek: (seconds: number) => void;
  onPrevious: () => void;
  onToggle: () => void;
  onNext: () => void;
}) {
  const disabled = !currentTrack;

  return (
    <div className="hidden items-center gap-3 rounded-full border border-white/10 bg-gradient-to-b from-white/[0.15] to-white/[0.055] p-3 pr-5 shadow-[0_16px_48px_-12px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(255,255,255,0.2)] backdrop-blur-3xl backdrop-saturate-[1.7] sm:flex">
      <Vinyl size={80} playing={playing} />
      <div className="min-w-0 flex-1">
        <div className="flex items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="truncate text-[15px] font-semibold tracking-[-0.02em] text-white">
              {currentTrack?.title ?? "Your authorized track"}
            </p>
            <p className="truncate text-[12.5px] text-white/70">
              {currentTrack ? `${currentTrack.artist} · ${currentTrack.film} · ${currentTrack.year}` : "Add a track in app/lib/playlists.ts"}
            </p>
          </div>
          <TimeReadout elapsed={elapsed} duration={duration} />
        </div>
        <SeekBar elapsed={elapsed} duration={duration} onSeek={onSeek} />
      </div>
      <Transport
        playing={playing}
        disabled={disabled}
        onPrevious={onPrevious}
        onToggle={onToggle}
        onNext={onNext}
      />
    </div>
  );
}

function MobilePlayer({
  currentTrack,
  playing,
  elapsed,
  duration,
  onSeek,
  onPrevious,
  onToggle,
  onNext,
}: {
  currentTrack: Track | null;
  playing: boolean;
  elapsed: number;
  duration: number;
  onSeek: (seconds: number) => void;
  onPrevious: () => void;
  onToggle: () => void;
  onNext: () => void;
}) {
  const disabled = !currentTrack;

  return (
    <div className="rounded-[26px] border border-white/10 bg-gradient-to-b from-white/[0.15] to-white/[0.055] p-3.5 shadow-[0_16px_48px_-12px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(255,255,255,0.2)] backdrop-blur-3xl backdrop-saturate-[1.7] sm:hidden">
      <div className="flex min-w-0 items-center gap-3">
        <Vinyl size={64} playing={playing} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-semibold tracking-[-0.02em] text-white">
            {currentTrack?.title ?? "Your authorized track"}
          </p>
          <p className="mt-0.5 truncate text-[12.5px] text-white/70">
            {currentTrack ? currentTrack.artist : "Add a track in app/lib/playlists.ts"}
          </p>
        </div>
      </div>
      <div className="mt-2.5">
        <SeekBar elapsed={elapsed} duration={duration} onSeek={onSeek} />
      </div>
      <div className="relative mt-0.5 min-h-11">
        <div className="absolute left-0 top-1/2 -translate-y-1/2">
          <TimeReadout elapsed={elapsed} duration={duration} />
        </div>
        <div className="flex justify-center">
          <Transport
            mobile
            playing={playing}
            disabled={disabled}
            onPrevious={onPrevious}
            onToggle={onToggle}
            onNext={onNext}
          />
        </div>
      </div>
    </div>
  );
}

export function MusicPlayer() {
  const [playlistKey, setPlaylistKey] = useState<PlaylistKey>("monsoon");
  const [trackIndex, setTrackIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [playerDuration, setPlayerDuration] = useState(0);
  const [playerReady, setPlayerReady] = useState(false);
  const playerRef = useRef<YTPlayer | null>(null);
  const failedIdsRef = useRef(new Set<string>());
  const changeTrackRef = useRef<(direction: 1 | -1) => void>(() => undefined);
  const currentTrackRef = useRef<Track | null>(null);

  const activeTracks = playlists[playlistKey].tracks;
  const currentTrack = activeTracks[trackIndex] ?? null;
  currentTrackRef.current = currentTrack;

  const effectiveDuration = useMemo(
    () => playerDuration || currentTrack?.duration || 0,
    [currentTrack?.duration, playerDuration],
  );

  const findNextPlayableIndex = useCallback(
    (startIndex: number, direction: 1 | -1) => {
      if (activeTracks.length === 0) return -1;
      for (let step = 1; step <= activeTracks.length; step += 1) {
        const candidate = (startIndex + direction * step + activeTracks.length) % activeTracks.length;
        const videoId = activeTracks[candidate]?.videoId;
        if (videoId && !failedIdsRef.current.has(videoId)) return candidate;
      }
      return -1;
    },
    [activeTracks],
  );

  const changeTrack = useCallback(
    (direction: 1 | -1) => {
      const nextIndex = findNextPlayableIndex(trackIndex, direction);
      if (nextIndex < 0) {
        setPlaying(false);
        return;
      }
      setTrackIndex(nextIndex);
      setElapsed(0);
      setPlayerDuration(0);
    },
    [findNextPlayableIndex, trackIndex],
  );

  changeTrackRef.current = changeTrack;

  useEffect(() => {
    if (!currentTrack?.videoId) return;

    let cancelled = false;
    const previousReady = window.onYouTubeIframeAPIReady;

    const createPlayer = () => {
      if (cancelled || playerRef.current || !window.YT?.Player || !currentTrackRef.current?.videoId) return;
      const initialTrack = currentTrackRef.current;

      playerRef.current = new window.YT.Player("youtube-player", {
        videoId: initialTrack.videoId,
        playerVars: {
          playsinline: 1,
          controls: 1,
          rel: 0,
          origin: window.location.origin,
        },
        events: {
          onReady: (event) => {
            playerRef.current = event.target;
            setPlayerReady(true);
            setPlayerDuration(event.target.getDuration() || initialTrack.duration);
          },
          onStateChange: (event) => {
            if (event.data === (window.YT?.PlayerState.PLAYING ?? PLAYING)) setPlaying(true);
            if (event.data === (window.YT?.PlayerState.PAUSED ?? PAUSED)) setPlaying(false);
            if (event.data === (window.YT?.PlayerState.ENDED ?? ENDED)) {
              setPlaying(false);
              changeTrackRef.current(1);
            }
          },
          onError: (event) => {
            const failedTrack = currentTrackRef.current;
            if (!failedTrack) return;
            failedIdsRef.current.add(failedTrack.videoId);
            trackAnalytics("youtube_player_error", {
              code: event.data,
              videoId: failedTrack.videoId,
            });
            changeTrackRef.current(1);
          },
        },
      });
    };

    window.onYouTubeIframeAPIReady = () => {
      previousReady?.();
      createPlayer();
    };

    if (window.YT?.Player) {
      createPlayer();
    } else if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      document.head.appendChild(script);
    }

    return () => {
      cancelled = true;
      window.onYouTubeIframeAPIReady = previousReady;
      playerRef.current?.destroy();
      playerRef.current = null;
      setPlayerReady(false);
    };
    // Player should be constructed once for the first available authorized track.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [Boolean(currentTrack?.videoId)]);

  useEffect(() => {
    if (!playerReady || !playerRef.current || !currentTrack?.videoId) return;
    const player = playerRef.current;
    const shouldAutoplay = playing;
    setElapsed(0);
    setPlayerDuration(currentTrack.duration);
    if (shouldAutoplay) player.loadVideoById(currentTrack.videoId);
    else player.cueVideoById(currentTrack.videoId);
  }, [currentTrack?.id, playerReady]);

  useEffect(() => {
    if (!playerReady) return;
    const timer = window.setInterval(() => {
      const player = playerRef.current;
      if (!player) return;
      setElapsed(player.getCurrentTime() || 0);
      const liveDuration = player.getDuration();
      if (liveDuration > 0) setPlayerDuration(liveDuration);
    }, 400);
    return () => window.clearInterval(timer);
  }, [playerReady]);

  const handlePlaylistChange = (key: PlaylistKey) => {
    if (key === playlistKey) return;
    failedIdsRef.current.clear();
    setPlaylistKey(key);
    setTrackIndex(0);
    setElapsed(0);
    setPlayerDuration(0);
    setPlaying(false);
  };

  const togglePlayback = () => {
    const player = playerRef.current;
    if (!player || !currentTrack) return;
    if (playing) player.pauseVideo();
    else player.playVideo();
  };

  const handleSeek = (seconds: number) => {
    const player = playerRef.current;
    if (!player || !currentTrack) return;
    player.seekTo(seconds, true);
    setElapsed(seconds);
  };

  return (
    <section aria-label="Nostalgia music player" className="w-full max-w-xl">
      <PlaylistTabs active={playlistKey} onChange={handlePlaylistChange} />
      <VisibleYoutubeArtwork hasTrack={Boolean(currentTrack?.videoId)} />
      <DesktopPlayer
        currentTrack={currentTrack}
        playing={playing}
        elapsed={elapsed}
        duration={effectiveDuration}
        onSeek={handleSeek}
        onPrevious={() => changeTrack(-1)}
        onToggle={togglePlayback}
        onNext={() => changeTrack(1)}
      />
      <MobilePlayer
        currentTrack={currentTrack}
        playing={playing}
        elapsed={elapsed}
        duration={effectiveDuration}
        onSeek={handleSeek}
        onPrevious={() => changeTrack(-1)}
        onToggle={togglePlayback}
        onNext={() => changeTrack(1)}
      />
    </section>
  );
}
