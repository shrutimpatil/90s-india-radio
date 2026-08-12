import { MusicPlayer } from "./components/music-player";
import { TopChrome } from "./components/top-chrome";

export default function HomePage() {
  return (
    <main className="relative isolate flex min-h-dvh flex-1 flex-col items-center justify-between overflow-hidden">
      <div className="hero-bg fixed inset-0 -z-20 bg-cover bg-center" aria-hidden="true" />
      <div
        className="fixed inset-0 -z-20 bg-gradient-to-b from-black/35 via-transparent to-black/80"
        aria-hidden="true"
      />
      <div
        className="grain-overlay pointer-events-none fixed inset-0 -z-10 opacity-30 mix-blend-overlay"
        aria-hidden="true"
      />

      <TopChrome />

      <div aria-hidden="true" className="h-20" />

      <div className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-[max(1rem,env(safe-area-inset-left))] right-[max(1rem,env(safe-area-inset-right))] z-20 flex justify-center">
        <MusicPlayer />
      </div>
    </main>
  );
}
