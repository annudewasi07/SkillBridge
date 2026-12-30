import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { ScaleLetterText } from '../components/ui/text-animation';

interface SplashPageProps {
  onExplore: () => void;
}

/**
 * SkillBridge Dark Cinematic AI Hero Landing Page
 * Features HLS streaming background video, Instrument Sans & Instrument Serif typography,
 * transparent navbar, SKILLBRIDGE main headline, LEARN • EXPLORE • GROW subtitle,
 * and single Explore button with exact navigation functionality.
 */
export function SplashPage({ onExplore }: SplashPageProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const videoSrc = "https://stream.mux.com/T6oQJQ02cQ6N01TR6iHwZkKFkbepS34dkkIc9iukgy400g.m3u8";

  // Cursor-following blue effect state
  const [mousePos, setMousePos] = useState<{ x: number; y: number }>({ x: -100, y: -100 });
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    let disposed = false;
    let hlsInstance: { destroy: () => void } | undefined;

    const enforceStartTime = () => {
      if (video && video.currentTime < 3) {
        video.currentTime = 3;
      }
    };
    const startNativePlayback = () => {
      enforceStartTime();
      video.play().catch((error) => console.log('Auto-play prevented:', error));
    };

    video.addEventListener("loadedmetadata", enforceStartTime);

    if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = videoSrc;
      video.addEventListener('loadedmetadata', startNativePlayback);
    } else {
      // HLS is sizeable, so load it after the splash page has rendered and only
      // for browsers that need the JavaScript playback fallback.
      void import('hls.js').then(({ default: Hls }) => {
        if (disposed || !Hls.isSupported()) return;
        const hls = new Hls();
        hlsInstance = hls;
        hls.loadSource(videoSrc);
        hls.attachMedia(video);
        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          if (disposed) return;
          enforceStartTime();
          video.play().catch((error) => console.log('Auto-play prevented:', error));
        });
      }).catch((error: unknown) => {
        console.warn('Background video could not be loaded:', error);
      });
    }

    return () => {
      disposed = true;
      video.removeEventListener('loadedmetadata', enforceStartTime);
      video.removeEventListener('loadedmetadata', startNativePlayback);
      hlsInstance?.destroy();
    };
  }, []);

  const handleTimeUpdate = () => {
    if (videoRef.current && videoRef.current.currentTime < 3) {
      videoRef.current.currentTime = 3;
    }
  };

  const handleLoadedMetadata = () => {
    if (videoRef.current && videoRef.current.currentTime < 3) {
      videoRef.current.currentTime = 3;
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!buttonRef.current) return;
    const rect = buttonRef.current.getBoundingClientRect();
    setMousePos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLButtonElement>) => {
    if (!buttonRef.current || !e.touches[0]) return;
    const rect = buttonRef.current.getBoundingClientRect();
    setMousePos({
      x: e.touches[0].clientX - rect.left,
      y: e.touches[0].clientY - rect.top,
    });
    setIsHovered(true);
  };

  return (
    <main className="relative min-h-screen w-full bg-[#060c24] text-white overflow-hidden select-none font-['Instrument_Sans',sans-serif]">
      
      {/* ===== TRANSPARENT NAVBAR ===== */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-transparent px-6 py-5 flex items-center justify-between">
        
        {/* Left: SkillBridge Logo */}
        <div className="flex items-center gap-3 cursor-pointer">
          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-blue-500 shadow-md shadow-blue-500/20">
            <svg viewBox="0 0 512 512" className="h-6 w-6 text-white" fill="currentColor" aria-hidden>
              <path d="M256 32L16 160l240 128 240-128L256 32zM112 245.3v112c0 35.3 64.5 64 144 64s144-28.7 144-64v-112L256 320 112 245.3z" />
              <path d="M448 192v192c0 17.7 14.3 32 32 32s32-14.3 32-32V192h-64z" />
            </svg>
          </div>
          <span className="text-xl font-extrabold tracking-tight text-white">
            SkillBridge
          </span>
        </div>

      </header>

      {/* ===== HERO CONTAINER ===== */}
      <section className="relative min-h-screen w-full flex flex-col items-center justify-center pt-24 pb-16 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-[#081236] via-[#091747] to-[#04081c]">
        
        {/* ── Background Video Layer with Immediate Deep Blue Fallback ── */}
        <div className="absolute inset-0 z-0 select-none overflow-hidden bg-[#070e2b]">
          <video
            ref={videoRef}
            muted
            loop
            playsInline
            onLoadedMetadata={handleLoadedMetadata}
            onTimeUpdate={handleTimeUpdate}
            className="h-full w-full object-cover opacity-60 pointer-events-none"
            poster="https://images.unsplash.com/photo-1647356191320-d7a1f80ca777?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxhYnN0cmFjdCUyMGRhcmslMjB0ZWNobm9sb2d5JTIwbmV1cmFsJTIwbmV0d29ya3xlbnwxfHx8fDE3Njg5NzIyNTV8MA&ixlib=rb-4.1.0&q=80&w=1080"
          />
        </div>

        {/* ── Video Overlay ── */}
        <div className="absolute inset-0 z-[1] bg-black/50 backdrop-blur-[2px] pointer-events-none" />

        {/* ── Decorative Ambient Blurred Gradients ── */}
        <div className="pointer-events-none absolute top-[-20%] left-[20%] w-[600px] h-[600px] bg-blue-900/30 rounded-full blur-[120px] mix-blend-screen" />
        <div className="pointer-events-none absolute bottom-[-10%] right-[20%] w-[500px] h-[500px] bg-indigo-900/30 rounded-full blur-[120px] mix-blend-screen" />

        {/* ── Hero Content ── */}
        <div className="relative z-10 max-w-5xl mx-auto flex flex-col items-center text-center space-y-8 my-auto">
          
          {/* Subtitle / Pre-headline */}
          <motion.p
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="font-['Instrument_Serif',serif] text-3xl sm:text-5xl lg:text-[44px] leading-[1.1] text-white/80 tracking-[0.25em] uppercase"
          >
            LEARN • EXPLORE • GROW
          </motion.p>

          {/* Main Headline with ScaleLetterText */}
          <motion.h1
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.05, duration: 0.35 }}
            className="w-full flex justify-center"
          >
            <ScaleLetterText
              text="SKILLBRIDGE"
              className="font-['Instrument_Sans',sans-serif] font-bold text-6xl sm:text-8xl lg:text-[136px] leading-[0.9] tracking-tighter bg-gradient-to-b from-white via-white to-[#b4c0ff] bg-clip-text text-transparent uppercase"
            />
          </motion.h1>

          {/* Single Explore Button CTA with Cursor-Following Blue Effect */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.35 }}
            className="flex items-center justify-center pt-4"
          >
            <motion.button
              ref={buttonRef}
              type="button"
              id="hero-explore-btn"
              onClick={onExplore}
              onMouseMove={handleMouseMove}
              onMouseEnter={() => setIsHovered(true)}
              onMouseLeave={() => setIsHovered(false)}
              onTouchMove={handleTouchMove}
              onTouchEnd={() => setIsHovered(false)}
              whileHover={{ scale: 1.05, boxShadow: "0 0 25px rgba(48,84,255,0.4)" }}
              whileTap={{ scale: 0.96 }}
              className="relative group inline-flex items-center gap-3 bg-white text-[#0a0400] pl-7 pr-2 py-2.5 rounded-full font-['Instrument_Sans',sans-serif] font-medium text-lg transition-all shadow-lg cursor-pointer overflow-hidden"
            >
              {/* Premium Cursor-Following Blue Spotlight Layer */}
              <div
                className="absolute inset-0 rounded-full pointer-events-none transition-opacity duration-300"
                style={{
                  opacity: isHovered ? 1 : 0,
                  background: `radial-gradient(circle 90px at ${mousePos.x}px ${mousePos.y}px, rgba(48, 84, 255, 0.28) 0%, rgba(96, 165, 250, 0.14) 40%, transparent 80%)`
                }}
              />

              <span className="relative z-10">Explore</span>
              <div className="relative z-10 w-10 h-10 rounded-full bg-[#3054ff] group-hover:bg-[#2040e0] flex items-center justify-center text-white transition-colors">
                <ArrowRight className="w-5 h-5 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </motion.button>
          </motion.div>

        </div>

      </section>
    </main>
  );
}
