import { BookOpen, Pause, Play, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { type ProvinceStory as Story } from "@/data/province-stories";
import { paintProvinceStory } from "./province-story-art";

const SCENE_MS = 8_000;

export function ProvinceStory({ story }: { story: Story }) {
  const frame = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const progress = useRef<HTMLDivElement>(null);
  const elapsed = useRef(0);
  const [scene, setScene] = useState(0);
  const [visible, setVisible] = useState(false);
  const [finished, setFinished] = useState(false);
  const [playing, setPlaying] = useState(() => !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const duration = SCENE_MS * story.scenes.length;

  useEffect(() => {
    const panel = frame.current;
    if (!panel) return;
    const observer = new IntersectionObserver(([entry]) => setVisible((entry?.intersectionRatio ?? 0) >= 0.42), { threshold: 0.42 });
    observer.observe(panel);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const context = canvas.current?.getContext("2d");
    if (!context) return;
    let animationId = 0;
    let previous = 0;
    let currentScene = scene;
    function draw(now: number) {
      if (!context) return;
      if (playing && visible && previous) elapsed.current = Math.min(duration, elapsed.current + Math.min(100, now - previous));
      previous = now;
      const beat = Math.min(story.scenes.length - 1, Math.floor(elapsed.current / SCENE_MS));
      if (currentScene !== beat) {
        currentScene = beat;
        setScene(beat);
      }
      paintProvinceStory(context, story, beat, (elapsed.current - beat * SCENE_MS) / 1000);
      if (progress.current) progress.current.style.transform = `scaleX(${elapsed.current / duration})`;
      if (elapsed.current >= duration) {
        setPlaying(false);
        setFinished(true);
      } else if (playing && visible) {
        animationId = requestAnimationFrame(draw);
      }
    }
    draw(0);
    return () => cancelAnimationFrame(animationId);
  }, [duration, playing, scene, story, visible]);

  function showScene(index: number) {
    elapsed.current = index * SCENE_MS;
    const context = canvas.current?.getContext("2d");
    if (context) paintProvinceStory(context, story, index, 0);
    if (progress.current) progress.current.style.transform = `scaleX(${elapsed.current / duration})`;
    setScene(index);
    setFinished(false);
  }

  return (
    <section id="province-story" aria-label="Animated province story" className="mb-8 scroll-mt-24 overflow-hidden rounded-xl border border-primary/20 bg-[#211711] shadow-xl">
      <div className="grid lg:grid-cols-[minmax(0,1.55fr)_minmax(17rem,1fr)]">
        <div ref={frame} className="relative min-w-0 bg-[#4c6654]">
          <canvas ref={canvas} width={840} height={430} className="block h-full min-h-44 w-full object-cover" aria-hidden="true" />
          <span className="absolute left-3 top-3 rounded-full bg-black/75 px-3 py-1 text-xs font-medium text-white sm:left-5 sm:top-5">
            Illustrated short
          </span>
          <div className="absolute inset-x-0 bottom-0 h-1 bg-black/40" aria-hidden="true">
            <div ref={progress} className="h-full origin-left scale-x-0 bg-[#f1b76e]" />
          </div>
        </div>
        <div className="flex min-w-0 flex-col justify-center px-5 py-6 sm:px-7">
          <h2 className="font-serif text-2xl font-bold leading-tight text-[#fff0dc] sm:text-3xl">{story.title}</h2>
          <p className="mt-3 min-h-[4.5rem] text-sm leading-6 text-[#ebd4ba] sm:text-base">{story.scenes[scene]}</p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button type="button" onClick={() => {
              if (finished) showScene(0);
              setPlaying(!playing);
            }} className="inline-flex items-center gap-2 rounded-md bg-[#f1b76e] px-3 py-2 text-sm font-semibold text-[#24160e] hover:bg-[#ffd095] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
              {finished ? <RotateCcw className="h-4 w-4" /> : playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {finished ? "Replay" : playing ? "Pause" : "Play"}
            </button>
            <div aria-label="Story scenes" role="group" className="flex gap-1.5">
              {story.scenes.map((caption, index) => (
                <button key={caption} type="button" aria-label={`Scene ${index + 1}`} aria-pressed={scene === index}
                  onClick={() => { setPlaying(false); showScene(index); }}
                  className="h-8 min-w-8 rounded-full border border-[#806550] text-xs text-[#f2dcc4] hover:bg-white/10 aria-pressed:border-[#f1b76e] aria-pressed:bg-[#593c27]">
                  {index + 1}
                </button>
              ))}
            </div>
          </div>
          <details className="mt-4 text-xs leading-5 text-[#cfb59b]">
            <summary className="w-fit cursor-pointer font-medium"><BookOpen className="mr-1.5 inline h-3.5 w-3.5" />Read the story</summary>
            <ol className="mt-2 list-decimal space-y-1.5 pl-5">
              {story.scenes.map((caption) => <li key={caption}>{caption}</li>)}
            </ol>
          </details>
          <p className="mt-3 text-xs leading-5 text-[#bfa58b]">Original fiction with stylised clothing. Dress and customs vary by community.</p>
        </div>
      </div>
    </section>
  );
}
