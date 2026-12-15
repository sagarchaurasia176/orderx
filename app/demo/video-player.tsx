"use client";

import { Play } from "lucide-react";
import { useRef, useState } from "react";

const movie = "/media/orderx-walkthrough.mp4";

export function VideoPlayer() {
  const video = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);
  const [failed, setFailed] = useState(false);

  async function play() {
    const player = video.current;
    if (!player) return;
    setStarted(true);
    try {
      await player.play();
      player.focus({ preventScroll: true });
    } catch {
      // Keep native controls available if the browser interrupts playback.
      if (player.error) setFailed(true);
    }
  }

  return (
    <>
      <div className="walkthrough-player">
        <video
          ref={video}
          aria-label="OrderX bakery order walkthrough"
          width={1920}
          height={1080}
          controls={started}
          playsInline
          preload="none"
          poster="/media/orderx-poster.webp"
          src={movie}
          onPlay={() => setStarted(true)}
          onError={() => setFailed(true)}
        >
          <track kind="captions" src="/media/orderx-en.vtt" srcLang="en" label="English"/>
          <a href={movie}>Download the OrderX walkthrough</a>
        </video>
        {!started && !failed && (
          <button type="button" onClick={play} aria-label="Play OrderX walkthrough, 36 seconds">
            <span><Play fill="currentColor" size={20}/> Watch video <small>0:36</small></span>
          </button>
        )}
      </div>
      {failed && (
        <p role="alert">Playback unavailable. <a className="underline" href={movie} download>Download the video</a> or read the transcript below.</p>
      )}
    </>
  );
}
