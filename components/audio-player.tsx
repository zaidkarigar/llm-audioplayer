'use client';

import {
  IconLoader2,
  IconPlayerPauseFilled,
  IconPlayerPlayFilled,
  IconRotate
} from '@tabler/icons-react';
import React, { useRef, useState, useEffect } from 'react';
import { AnimatePresence, motion, scale } from 'motion/react';

interface AudioPlayerProps {
  src: string | null;
}

export default function AudioPlayer({ src }: AudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const progressRef = useRef<HTMLDivElement | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0); // 0–100
  const [hasEnded, setHasEnded] = useState(false);

  const [isDragging, setIsDragging] = useState(false);
  const wasPlayingBeforeDrag = useRef(false);

  // --------------------------------------------------------------------------
  // Sync progress bar while playing
  // --------------------------------------------------------------------------
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const updateProgress = () => {
      if (!isDragging && audio.duration) {
        setProgress((audio.currentTime / audio.duration) * 100);
      }
    };

    const handleEnded = () => {
      setIsPlaying(false);
      setHasEnded(true);
      setProgress(100);
    };

    audio.addEventListener('timeupdate', updateProgress);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.removeEventListener('timeupdate', updateProgress);
      audio.removeEventListener('ended', handleEnded);
    };
  }, [isDragging, src]);

  // --------------------------------------------------------------------------
  // Play / Pause / Restart
  // --------------------------------------------------------------------------
  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (hasEnded) {
      audio.currentTime = 0;
      setHasEnded(false);
      audio.play();
      setIsPlaying(true);
      return;
    }

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      audio.play();
      setIsPlaying(true);
    }
  };

  // --------------------------------------------------------------------------
  // DRAG-TO-SEEK LOGIC
  // --------------------------------------------------------------------------

  const startDrag = (e: React.MouseEvent) => {
    const audio = audioRef.current;
    if (!audio) return;

    setIsDragging(true);
    wasPlayingBeforeDrag.current = isPlaying;

    // Pause audio while dragging
    audio.pause();
    setIsPlaying(false);

    updateDrag(e);
  };

  const updateDrag = (e: MouseEvent | React.MouseEvent) => {
    const audio = audioRef.current;
    const bar = progressRef.current;
    if (!audio || !bar) return;

    const rect = bar.getBoundingClientRect();
    let x = e.clientX - rect.left;

    // Clamp between 0 and width
    x = Math.max(0, Math.min(x, rect.width));

    const newProgress = (x / rect.width) * 100;
    setProgress(newProgress);
  };

  const endDrag = () => {
    const audio = audioRef.current;
    const bar = progressRef.current;
    if (!audio || !bar) return;

    setIsDragging(false);

    // Calculate where to seek
    const newTime = (progress / 100) * audio.duration;
    audio.currentTime = newTime;

    // Resume if it was playing before
    if (wasPlayingBeforeDrag.current) {
      audio.play();
      setIsPlaying(true);
    }
  };

  // Register global mousemove/mouseup while dragging
  useEffect(() => {
    if (!isDragging) return;

    const handleMove = (e: MouseEvent) => updateDrag(e);
    const handleUp = () => endDrag();

    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);

    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
    };
  }, [isDragging, progress]);

  // --------------------------------------------------------------------------

  return (
  <>
    {src === null && (
      <motion.div
        layoutId="audio"
        className="absolute top-3 w-15 h-15 rounded-full bg-[#EFEFEF] flex items-center justify-center shadow-sm"
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        transition={{ ease: "easeOut" }}
      >
        <motion.div layoutId="audio.s1">
          <IconLoader2 size={20} strokeWidth={3} color='black' className="animate-spin" />
        </motion.div>
      </motion.div>
    )}

    {src && (
      <motion.div
        layoutId="audio"
        className="absolute top-3 w-full max-w-xs px-4 py-3 rounded-full shadow-sm bg-[#EFEFEF] flex items-center gap-5"
        exit={{
          y: -10,
          opacity: 0,
          transition: {
            duration: 0.1,
            ease: "easeIn",
          },
        }}
        transition={{ type: "spring", stiffness: 90, damping: 15, mass: 1 }}
      >
        <audio ref={audioRef} src={src} />

        <motion.button
          onClick={togglePlay}
          className="p-2 rounded-full bg-[#D9D9D9] text-black cursor-pointer hover:opacity-20 transition"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{
            opacity: { delay: 0.3, duration: 0.3 },
            default: { duration: 0 },
          }}
          whileTap={{
            scale: 0.8,
            transition: { duration: 0.02, ease: "easeIn" },
          }}
        >
          <div className="w-5 h-5 flex items-center justify-center">
            {hasEnded ? (
              <ReplayIcon />
            ) : isPlaying ? (
              <IconPlayerPauseFilled size={20} />
            ) : (
              <IconPlayerPlayFilled size={20} />
            )}
          </div>
        </motion.button>

        <motion.div
          ref={progressRef}
          className="w-full h-1.5 bg-[#D9D9D9] rounded-full relative"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          {/* FILLED BAR */}
          <div
            className="h-full bg-black rounded-full pointer-events-none"
            style={{ width: `${progress}%` }}
          />

          {/* DRAGGABLE THUMB */}
          <motion.div
            onMouseDown={startDrag}
            className="absolute top-1/2 -translate-y-1/2 w-3 h-3 bg-black rounded-full cursor-pointer"
            style={{ left: `calc(${progress}% - 10px)` }}
            whileHover={{ scale: 1.2 }}
          />
        </motion.div>

        <Visualizer active={isPlaying && !hasEnded && !isDragging} />
      </motion.div>
    )}
  </>
)}


interface VisualizerProps {
  active: boolean;
}

function Visualizer({ active }: VisualizerProps) {
  const makeBar = (delay: number, idle: number) => (
    <motion.div
      key={delay}
      className="w-1.25 h-full flex-1 bg-black rounded-full"
      style={{ transformOrigin: 'center' }}
      initial={ false }
      animate={
        active
          ? { scaleY: [0.3, 1, 0.3] } // keyframes
          : { scaleY: idle } // idle state
      }
      transition={
        active
          ? {
              duration: 0.8,
              repeat: Infinity,
              repeatType: 'loop',
              ease: 'easeInOut',
              delay,
            }
          : {
              duration: 0.2,
            }
      }
    />
  );

  return (
    <motion.div layoutId='audio.s1' className='bg-[#D9D9D9] rounded-full p-2' transition={{ type:"spring", stiffness: 90, damping: 15, mass: 1 }} >
      <div className="flex items-center justify-center gap-0.5 w-5 h-5">
        {makeBar(0.15, 0.3)}
        {makeBar(0, 0.8)}
        {makeBar(0.12, 0.6)}
        {makeBar(0.25, 0.4)}
      </div>
    </motion.div>
  );
};

function ReplayIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" x="0px" y="0px" width="20" height="20" viewBox="0 0 72 72">
      <path d="M 34.099609 7.0019531 C 33.029594 6.94575 32 7.7786875 32 8.9921875 L 32 12.339844 C 20.664873 14.250415 12 24.129249 12 36 C 12 49.234 22.767 60 36 60 C 49.233 60 60 49.234 60 36 C 60 30.33 57.985125 24.827859 54.328125 20.505859 C 52.898125 18.818859 50.374406 18.606156 48.691406 20.035156 C 47.004406 21.462156 46.793703 23.986828 48.220703 25.673828 C 50.657703 28.552828 52 32.22 52 36 C 52 44.822 44.822 52 36 52 C 27.178 52 20 44.822 20 36 C 20 28.561394 25.110881 22.310779 32 20.527344 L 32 23.005859 C 32 24.624859 33.829484 25.566 35.146484 24.625 L 44.951172 17.617188 C 46.061172 16.824188 46.061172 15.173859 44.951172 14.380859 L 35.146484 7.3730469 C 34.817234 7.1377969 34.456281 7.0206875 34.099609 7.0019531 z"></path>
    </svg>
  )
}