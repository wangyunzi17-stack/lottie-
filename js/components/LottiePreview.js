window.LottiePreview = function LottiePreview({ lottieData, fileId, playerKey }) {
  const containerRef1 = useRef(null);
  const containerRef2 = useRef(null);
  const [activeContainer, setActiveContainer] = useState(1);

  const animRef = useRef(null);
  const pendingAnimRef = useRef(null);
  
  const [isPlaying, setIsPlaying] = useState(true);
  const [currentFrame, setCurrentFrame] = useState(0);
  const [totalFrames, setTotalFrames] = useState(0);
  const [fps, setFps] = useState(30);
  const [loop, setLoop] = useState(true);
  const [bgType, setBgType] = useState('dark-grid'); // light-grid, dark-grid, black, white, transparent
  const [scale, setScale] = useState(1);
  const [speed, setSpeed] = useState(1);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (animRef.current) {
        animRef.current.destroy();
      }
      if (pendingAnimRef.current) {
        pendingAnimRef.current.destroy();
      }
    };
  }, []);

  // Load and reload the animation with double-buffering whenever fileId, playerKey, or lottieData changes
  useEffect(() => {
    if (!containerRef1.current || !containerRef2.current || !lottieData || !fileId) return;

    // Use double buffering: target container is the hidden one
    const targetContainerNum = activeContainer === 1 ? 2 : 1;
    const targetContainer = targetContainerNum === 1 ? containerRef1.current : containerRef2.current;

    // Get current playback state to restore
    let savedFrame = 0;
    let savedIsPaused = !isPlaying;
    if (animRef.current) {
      savedFrame = animRef.current.currentFrame;
      savedIsPaused = animRef.current.isPaused;
    }

    try {
      // Use the global lottie object loaded from CDN
      const anim = window.lottie.loadAnimation({
        container: targetContainer,
        renderer: 'svg',
        loop: loop,
        autoplay: !savedIsPaused,
        animationData: JSON.parse(JSON.stringify(lottieData)) // Deep copy
      });

      // Keep track of the pending animation
      if (pendingAnimRef.current) {
        pendingAnimRef.current.destroy();
      }
      pendingAnimRef.current = anim;

      // Handle frame changes
      const handleEnterFrame = (e) => {
        setCurrentFrame(Math.floor(e.currentTime));
      };

      anim.addEventListener('DOMLoaded', () => {
        // Swap active container only if this is still the pending animation
        if (pendingAnimRef.current === anim) {
          setTotalFrames(Math.floor(anim.totalFrames));
          setFps(anim.frameRate);
          anim.setSpeed(speed);
          
          // Restore playhead
          if (savedFrame > 0) {
            anim.goToAndPlay(savedFrame, true);
            if (savedIsPaused) {
              anim.goToAndStop(savedFrame, true);
            }
          }

          anim.addEventListener('enterFrame', handleEnterFrame);

          // Swap containers
          setActiveContainer(targetContainerNum);

          // Destroy the old active animation
          if (animRef.current) {
            animRef.current.destroy();
          }
          animRef.current = anim;
          pendingAnimRef.current = null;
        } else {
          anim.destroy();
        }
      });

    } catch (err) {
      console.error("Failed to load Lottie animation in double buffer", err);
    }
  }, [fileId, playerKey, lottieData]);

  // Handle Play/Pause
  const togglePlay = () => {
    if (!animRef.current) return;
    if (isPlaying) {
      animRef.current.pause();
      setIsPlaying(false);
    } else {
      animRef.current.play();
      setIsPlaying(true);
    }
  };

  // Handle Loop Change
  const toggleLoop = () => {
    const nextLoop = !loop;
    setLoop(nextLoop);
    if (animRef.current) {
      animRef.current.loop = nextLoop;
    }
  };

  // Handle Scrubbing
  const handleScrub = (e) => {
    const frame = parseInt(e.target.value, 10);
    setCurrentFrame(frame);
    if (animRef.current) {
      animRef.current.goToAndStop(frame, true);
      setIsPlaying(false);
    }
  };

  // Handle Speed Change
  const handleSpeedChange = (e) => {
    const nextSpeed = parseFloat(e.target.value);
    setSpeed(nextSpeed);
    if (animRef.current) {
      animRef.current.setSpeed(nextSpeed);
    }
  };

  // Zoom helpers
  const zoomIn = () => setScale(s => Math.min(s + 0.1, 2.5));
  const zoomOut = () => setScale(s => Math.max(s - 0.1, 0.4));
  const resetZoom = () => setScale(1);

  // Time format helper (MM:SS.CC)
  const formatTime = (frameIndex, frameRate) => {
    const totalSec = frameIndex / frameRate;
    const minutes = Math.floor(totalSec / 60);
    const seconds = Math.floor(totalSec % 60);
    const centiseconds = Math.floor((totalSec % 1) * 100);
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}.${centiseconds.toString().padStart(2, '0')}`;
  };

  return html`
    <div className="preview-panel card">
      <div className="preview-header">
        <div className="panel-title-wrapper">
          <svg className="panel-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polygon points="23 7 16 12 23 17 23 7"></polygon>
            <rect x="1" y="5" width="15" height="14" rx="2" ry="2"></rect>
          </svg>
          <span className="panel-title">Live Animation Preview</span>
        </div>
        
        <div className="preview-actions">
          <!-- Background Selector -->
          <div className="bg-selector-group">
            <button 
              className=${`bg-sel-btn dark-grid-bg ${bgType === 'dark-grid' ? 'active' : ''}`}
              title="Dark Checkerboard"
              onClick=${() => setBgType('dark-grid')}
            ></button>
            <button 
              className=${`bg-sel-btn light-grid-bg ${bgType === 'light-grid' ? 'active' : ''}`}
              title="Light Checkerboard"
              onClick=${() => setBgType('light-grid')}
            ></button>
            <button 
              className=${`bg-sel-btn black-bg ${bgType === 'black' ? 'active' : ''}`}
              title="Black Background"
              onClick=${() => setBgType('black')}
            ></button>
            <button 
              className=${`bg-sel-btn white-bg ${bgType === 'white' ? 'active' : ''}`}
              title="White Background"
              onClick=${() => setBgType('white')}
            ></button>
          </div>

          <!-- Zoom Controls -->
          <div className="zoom-controls">
            <button className="zoom-btn" onClick=${zoomOut} title="Zoom Out">−</button>
            <span className="zoom-indicator" onClick=${resetZoom} title="Reset Zoom">${Math.round(scale * 100)}%</span>
            <button className="zoom-btn" onClick=${zoomIn} title="Zoom In">+</button>
          </div>
        </div>
      </div>

      <!-- Canvas viewport with double buffered elements -->
      <div className=${`preview-viewport bg-${bgType}`}>
        <div 
          ref=${containerRef1} 
          className=${`lottie-canvas-container ${activeContainer === 1 ? 'active' : ''}`}
          style=${{ 
            transform: `scale(${scale})`,
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            visibility: activeContainer === 1 ? 'visible' : 'hidden',
            pointerEvents: activeContainer === 1 ? 'auto' : 'none'
          }}
        ></div>
        <div 
          ref=${containerRef2} 
          className=${`lottie-canvas-container ${activeContainer === 2 ? 'active' : ''}`}
          style=${{ 
            transform: `scale(${scale})`,
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            visibility: activeContainer === 2 ? 'visible' : 'hidden',
            pointerEvents: activeContainer === 2 ? 'auto' : 'none'
          }}
        ></div>
      </div>

      <!-- Controls Area -->
      <div className="preview-controls-bar">
        <div className="timeline-scrubber-wrapper">
          <input 
            type="range" 
            min="0" 
            max=${totalFrames - 1 || 0} 
            value=${currentFrame} 
            onChange=${handleScrub}
            onInput=${handleScrub}
            className="timeline-slider"
          />
          <div className="time-indicators">
            <span className="current-time">${formatTime(currentFrame, fps)}</span>
            <span className="frame-counter">Frame ${currentFrame} / ${totalFrames}</span>
            <span className="total-time">${formatTime(totalFrames, fps)}</span>
          </div>
        </div>

        <div className="controls-row">
          <div className="controls-left">
            <button 
              className=${`control-action-btn play-pause-btn ${isPlaying ? 'playing' : ''}`}
              onClick=${togglePlay}
              title=${isPlaying ? 'Pause' : 'Play'}
            >
              ${isPlaying ? html`
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                  <rect x="6" y="4" width="4" height="16" rx="1"></rect>
                  <rect x="14" y="4" width="4" height="16" rx="1"></rect>
                </svg>
              ` : html`
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M8 5v14l11-7z"></path>
                </svg>
              `}
            </button>

            <button 
              className=${`control-action-btn loop-btn ${loop ? 'active' : ''}`}
              onClick=${toggleLoop}
              title="Toggle Loop"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="17 1 21 5 17 9"></polyline>
                <path d="M3 11V9a4 4 0 0 1 4-4h14"></path>
                <polyline points="7 23 3 19 7 15"></polyline>
                <path d="M21 13v2a4 4 0 0 1-4 4H3"></path>
              </svg>
            </button>
          </div>

          <div className="controls-right">
            <!-- Speed Control -->
            <div className="speed-selector-wrapper">
              <span className="control-label">Speed</span>
              <select className="control-select" value=${speed} onChange=${handleSpeedChange}>
                <option value="0.25">0.25x</option>
                <option value="0.5">0.5x</option>
                <option value="1">1.0x</option>
                <option value="1.5">1.5x</option>
                <option value="2">2.0x</option>
              </select>
            </div>
            <div className="fps-indicator">
              <span>${fps} FPS</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}
