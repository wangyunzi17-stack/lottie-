window.GradientEditor = function GradientEditor({ activeGradient, onUpdateGradient }) {
  if (!activeGradient) {
    return html`
      <div className="editor-empty card">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 20h9"></path>
          <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
        </svg>
        <h3>No Gradient Selected</h3>
        <p>Choose a gradient from the inspector list on the left to start editing its colors, transparency, and coordinates.</p>
      </div>
    `;
  }

  const { shape, path } = activeGradient;

  // Keyframe state for animated gradients
  const [activeKeyframeIndex, setActiveKeyframeIndex] = useState(0);

  // Parse gradient details using global functions from lottieParser.js
  const gradientData = window.getGradientArray(shape, activeKeyframeIndex);
  const { kArray, p, isAnimated, keyframes } = gradientData || { kArray: [], p: 0, isAnimated: false, keyframes: null };

  const { colorStops: initialColors, opacityStops: initialOpacities } = window.parseGradientArray(kArray, p);

  // Component local states for stops
  const [colorStops, setColorStops] = useState(initialColors);
  const [opacityStops, setOpacityStops] = useState(initialOpacities);
  const [selectedStopId, setSelectedStopId] = useState(null);
  const [selectedStopType, setSelectedStopType] = useState(null); // 'color' or 'opacity'

  // Coordinate and Type states
  const [gradType, setGradType] = useState(shape.t || 1); // 1 = linear, 2 = radial
  const [startX, setStartX] = useState(0);
  const [startY, setStartY] = useState(0);
  const [endX, setEndX] = useState(0);
  const [endY, setEndY] = useState(0);

  // Refs to avoid stale closures in window mouse listeners
  const isInternalUpdateRef = useRef(false);
  const colorStopsRef = useRef(colorStops);
  const opacityStopsRef = useRef(opacityStops);
  const startXRef = useRef(startX);
  const startYRef = useRef(startY);
  const endXRef = useRef(endX);
  const endYRef = useRef(endY);
  const gradTypeRef = useRef(gradType);

  // Update refs on every render
  colorStopsRef.current = colorStops;
  opacityStopsRef.current = opacityStops;
  startXRef.current = startX;
  startYRef.current = startY;
  endXRef.current = endX;
  endYRef.current = endY;
  gradTypeRef.current = gradType;

  // Sync state with activeGradient or keyframe changes
  useEffect(() => {
    // If this update was triggered by the editor itself, we skip reloading the stops from JSON
    // so we don't lose the selection or cause drag-jumps.
    if (isInternalUpdateRef.current) {
      isInternalUpdateRef.current = false;
      return;
    }

    const data = window.getGradientArray(shape, activeKeyframeIndex);
    if (data) {
      const { colorStops: cols, opacityStops: ops } = window.parseGradientArray(data.kArray, data.p);
      setColorStops(cols);
      setOpacityStops(ops);
      
      // Auto-select first color stop if nothing is selected or previous selected is lost
      if (cols.length > 0) {
        const exists = selectedStopId && (
          selectedStopType === 'color' 
            ? cols.some(s => s.id === selectedStopId)
            : ops.some(s => s.id === selectedStopId)
        );
        if (!exists) {
          setSelectedStopId(cols[0].id);
          setSelectedStopType('color');
        }
      }

      // Sync and update DOM SVG synchronously
      setTimeout(() => {
        const container = document.querySelector('.lottie-canvas-container.active');
        if (container) {
          const gradId = findSvgGradientId(container, shape);
          svgGradientIdRef.current = gradId;
          if (gradId) {
            updateLiveSvgDom(cols, ops, {
              startX: shape.s ? (Array.isArray(shape.s.k) ? shape.s.k[0] : (shape.s.k.k ? shape.s.k.k[0] : 0)) : 0,
              startY: shape.s ? (Array.isArray(shape.s.k) ? shape.s.k[1] : (shape.s.k.k ? shape.s.k.k[1] : 0)) : 0,
              endX: shape.e ? (Array.isArray(shape.e.k) ? shape.e.k[0] : (shape.e.k.k ? shape.e.k.k[0] : 0)) : 0,
              endY: shape.e ? (Array.isArray(shape.e.k) ? shape.e.k[1] : (shape.e.k.k ? shape.e.k.k[1] : 0)) : 0
            });
          }
        }
      }, 50);
    }

    // Load coordinates from shape
    if (shape.s) {
      const sVal = Array.isArray(shape.s.k) ? shape.s.k : (shape.s.k.k || [0, 0]);
      setStartX(sVal[0]);
      setStartY(sVal[1]);
    }
    if (shape.e) {
      const eVal = Array.isArray(shape.e.k) ? shape.e.k : (shape.e.k.k || [0, 0]);
      setEndX(eVal[0]);
      setEndY(eVal[1]);
    }
    setGradType(shape.t || 1);
  }, [activeGradient, activeKeyframeIndex]);

  const rampRef = useRef(null);

  // Helper: Convert R, G, B [0-1] to Hex string
  const rgbToHex = (r, g, b) => {
    const toHex = (c) => {
      const hex = Math.max(0, Math.min(255, Math.round(c * 255))).toString(16);
      return hex.length === 1 ? '0' + hex : hex;
    };
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
  };

  // Helper: Convert Hex string to R, G, B [0-1]
  const hexToRgb = (hex) => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? {
      r: parseInt(result[1], 16) / 255,
      g: parseInt(result[2], 16) / 255,
      b: parseInt(result[3], 16) / 255
    } : { r: 0, g: 0, b: 0 };
  };

  // Helper to find SVG gradient ID by comparing stop offsets
  // Helper to find SVG gradient ID by comparing tag type, stop offsets, colors, and opacities
  const findSvgGradientId = (container, shape) => {
    if (!container || !shape) return null;
    const svgGradients = container.querySelectorAll('linearGradient, radialGradient');
    if (svgGradients.length === 0) return null;

    if (svgGradients.length === 1) return svgGradients[0].id;

    const data = window.getGradientArray(shape, activeKeyframeIndex);
    if (!data) return null;
    const { colorStops, opacityStops } = window.parseGradientArray(data.kArray, data.p);
    if (colorStops.length === 0) return null;

    // Helper to parse rgb/rgba or hex to {r, g, b} [0-1]
    const parseSvgColor = (colorStr) => {
      if (!colorStr) return { r: 0, g: 0, b: 0 };
      colorStr = colorStr.trim().toLowerCase();
      if (colorStr.startsWith('rgb')) {
        const matches = colorStr.match(/\d+/g);
        if (matches && matches.length >= 3) {
          return {
            r: parseInt(matches[0]) / 255,
            g: parseInt(matches[1]) / 255,
            b: parseInt(matches[2]) / 255
          };
        }
      } else if (colorStr.startsWith('#')) {
        const hex = colorStr.substring(1);
        if (hex.length === 3) {
          return {
            r: parseInt(hex[0] + hex[0], 16) / 255,
            g: parseInt(hex[1] + hex[1], 16) / 255,
            b: parseInt(hex[2] + hex[2], 16) / 255
          };
        } else if (hex.length === 6) {
          return {
            r: parseInt(hex.substring(0, 2), 16) / 255,
            g: parseInt(hex.substring(2, 4), 16) / 255,
            b: parseInt(hex.substring(4, 6), 16) / 255
          };
        }
      }
      return { r: 0, g: 0, b: 0 };
    };

    let bestMatchId = null;
    let bestScore = -1;
    const expectedTag = (shape.t === 2) ? 'radialgradient' : 'lineargradient';
    const candidates = [];

    svgGradients.forEach(svgGrad => {
      if (svgGrad.tagName.toLowerCase() !== expectedTag) return;

      const stops = svgGrad.querySelectorAll('stop');
      const svgStops = Array.from(stops).map(s => {
        const offsetAttr = s.getAttribute('offset') || '0';
        const offset = offsetAttr.endsWith('%') ? parseFloat(offsetAttr) / 100 : parseFloat(offsetAttr);
        const stopColorAttr = s.getAttribute('stop-color') || '';
        const color = parseSvgColor(stopColorAttr);
        const stopOpacityAttr = s.getAttribute('stop-opacity') || '1';
        const opacity = parseFloat(stopOpacityAttr);
        return { offset, color, opacity };
      });

      let score = 0;

      // Check color stops matching
      colorStops.forEach(cs => {
        const match = svgStops.find(ss => 
          Math.abs(ss.offset - cs.offset) < 0.05 &&
          Math.abs(ss.color.r - cs.r) < 0.05 &&
          Math.abs(ss.color.g - cs.g) < 0.05 &&
          Math.abs(ss.color.b - cs.b) < 0.05
        );
        if (match) score += 2;
      });

      // Check opacity stops matching
      opacityStops.forEach(os => {
        const match = svgStops.find(ss => 
          Math.abs(ss.offset - os.offset) < 0.05 &&
          Math.abs(ss.opacity - os.alpha) < 0.05
        );
        if (match) score += 1;
      });

      candidates.push({ id: svgGrad.id, score });
    });

    if (candidates.length === 0) return null;
    candidates.sort((a, b) => b.score - a.score);
    return candidates[0].id;
  };

  const svgGradientIdRef = useRef(null);

  const syncSvgGradientId = () => {
    const container = document.querySelector('.lottie-canvas-container.active');
    if (!container) return;
    const gradId = findSvgGradientId(container, shape);
    svgGradientIdRef.current = gradId;
  };

  // Run sync when activeGradient changes or after a short timeout to let the player render
  useEffect(() => {
    const timer = setTimeout(syncSvgGradientId, 150);
    return () => clearTimeout(timer);
  }, [activeGradient, activeKeyframeIndex]);

  // Update the live SVG in the DOM for real-time visual feedback
  const updateLiveSvgDom = (updatedColors, updatedOpacities, updatedCoords = {}) => {
    if (!svgGradientIdRef.current) {
      syncSvgGradientId();
    }
    if (!svgGradientIdRef.current) return;

    const el = document.getElementById(svgGradientIdRef.current);
    if (!el) return;

    // 1. Update stops
    const offsets = Array.from(new Set([
      ...updatedColors.map(s => s.offset),
      ...updatedOpacities.map(s => s.offset)
    ])).sort((a, b) => a - b);

    // Clear existing stops
    el.innerHTML = '';

    offsets.forEach(offset => {
      const color = getInterpolatedColor(offset, updatedColors);
      const alpha = getInterpolatedAlpha(offset, updatedOpacities);
      
      const stop = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
      stop.setAttribute('offset', `${offset * 100}%`);
      
      const r = Math.round(color.r * 255);
      const g = Math.round(color.g * 255);
      const b = Math.round(color.b * 255);
      stop.setAttribute('stop-color', `rgb(${r},${g},${b})`);
      stop.setAttribute('stop-opacity', alpha.toFixed(4));
      
      el.appendChild(stop);
    });

    // 2. Update coordinates if provided
    const sx = updatedCoords.startX !== undefined ? updatedCoords.startX : startXRef.current;
    const sy = updatedCoords.startY !== undefined ? updatedCoords.startY : startYRef.current;
    const ex = updatedCoords.endX !== undefined ? updatedCoords.endX : endXRef.current;
    const ey = updatedCoords.endY !== undefined ? updatedCoords.endY : endYRef.current;

    if (el.tagName.toLowerCase() === 'lineargradient') {
      el.setAttribute('x1', sx);
      el.setAttribute('y1', sy);
      el.setAttribute('x2', ex);
      el.setAttribute('y2', ey);
    } else if (el.tagName.toLowerCase() === 'radialgradient') {
      el.setAttribute('cx', sx);
      el.setAttribute('cy', sy);
      const r = Math.sqrt(Math.pow(ex - sx, 2) + Math.pow(ey - sy, 2));
      el.setAttribute('r', r);
      el.setAttribute('fx', sx);
      el.setAttribute('fy', sy);
    }
  };

  // Apply stops changes back to Lottie (persisted JSON)
  const applyChanges = (updatedColors, updatedOpacities, updatedProps = {}) => {
    isInternalUpdateRef.current = true;
    setColorStops(updatedColors);
    setOpacityStops(updatedOpacities);

    const mergedProps = {
      type: gradTypeRef.current,
      startPoint: [startXRef.current, startYRef.current],
      endPoint: [endXRef.current, endYRef.current],
      ...updatedProps
    };

    onUpdateGradient(path, { colorStops: updatedColors, opacityStops: updatedOpacities }, mergedProps, activeKeyframeIndex);
  };

  // Apply changes locally to state and SVG DOM, but do NOT rebuild lottie instance (prevents lag/flicker)
  const applyLocalUpdate = (updatedColors, updatedOpacities, updatedCoords = {}) => {
    if (updatedColors) setColorStops(updatedColors);
    if (updatedOpacities) setOpacityStops(updatedOpacities);
    
    if (updatedCoords.startX !== undefined) setStartX(updatedCoords.startX);
    if (updatedCoords.startY !== undefined) setStartY(updatedCoords.startY);
    if (updatedCoords.endX !== undefined) setEndX(updatedCoords.endX);
    if (updatedCoords.endY !== undefined) setEndY(updatedCoords.endY);
    if (updatedCoords.type !== undefined) setGradType(updatedCoords.type);

    const colors = updatedColors || colorStops;
    const opacities = updatedOpacities || opacityStops;
    updateLiveSvgDom(colors, opacities, updatedCoords);
  };

  // Interpolate color at a specific offset
  const getInterpolatedColor = (offset, stops) => {
    if (stops.length === 0) return { r: 1, g: 1, b: 1 };
    if (stops.length === 1) return { r: stops[0].r, g: stops[0].g, b: stops[0].b };
    
    // Find neighbors
    let prev = stops[0];
    let next = stops[stops.length - 1];
    
    for (let i = 0; i < stops.length; i++) {
      if (stops[i].offset === offset) return { r: stops[i].r, g: stops[i].g, b: stops[i].b };
      if (stops[i].offset < offset && stops[i].offset > prev.offset) prev = stops[i];
      if (stops[i].offset > offset && stops[i].offset < next.offset) next = stops[i];
    }
    
    if (prev.offset === next.offset) return { r: prev.r, g: prev.g, b: prev.b };
    const ratio = (offset - prev.offset) / (next.offset - prev.offset);
    return {
      r: prev.r + (next.r - prev.r) * ratio,
      g: prev.g + (next.g - prev.g) * ratio,
      b: prev.b + (next.b - prev.b) * ratio
    };
  };

  // Interpolate opacity at a specific offset
  const getInterpolatedAlpha = (offset, stops) => {
    if (stops.length === 0) return 1;
    if (stops.length === 1) return stops[0].alpha;
    
    let prev = stops[0];
    let next = stops[stops.length - 1];
    
    for (let i = 0; i < stops.length; i++) {
      if (stops[i].offset === offset) return stops[i].alpha;
      if (stops[i].offset < offset && stops[i].offset > prev.offset) prev = stops[i];
      if (stops[i].offset > offset && stops[i].offset < next.offset) next = stops[i];
    }
    
    if (prev.offset === next.offset) return prev.alpha;
    const ratio = (offset - prev.offset) / (next.offset - prev.offset);
    return prev.alpha + (next.alpha - prev.alpha) * ratio;
  };

  // Add stop on click
  const handleRampClick = (e, type) => {
    if (!rampRef.current) return;
    
    // Prevent adding stops when clicking directly on a stop marker
    if (e.target.closest('.stop-marker')) return;

    const rect = rampRef.current.getBoundingClientRect();
    const offset = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const newId = `${type}-${Math.random().toString(36).substr(2, 4)}`;

    if (type === 'color') {
      const interpolated = getInterpolatedColor(offset, colorStops);
      const newStop = { id: newId, offset, ...interpolated };
      const nextColors = [...colorStops, newStop].sort((a, b) => a.offset - b.offset);
      setSelectedStopId(newId);
      setSelectedStopType('color');
      applyChanges(nextColors, opacityStops);
    } else {
      const alpha = getInterpolatedAlpha(offset, opacityStops);
      const newStop = { id: newId, offset, alpha };
      const nextOpacities = [...opacityStops, newStop].sort((a, b) => a.offset - b.offset);
      setSelectedStopId(newId);
      setSelectedStopType('opacity');
      applyChanges(colorStops, nextOpacities);
    }
  };

  // Handle Stop Dragging
  const startDrag = (e, stopId, type) => {
    e.preventDefault();
    e.stopPropagation();
    
    setSelectedStopId(stopId);
    setSelectedStopType(type);

    const handleMouseMove = (moveEvent) => {
      if (!rampRef.current) return;
      const rect = rampRef.current.getBoundingClientRect();
      const offset = Math.max(0, Math.min(1, (moveEvent.clientX - rect.left) / rect.width));

      if (type === 'color') {
        const nextColors = colorStopsRef.current.map(s => s.id === stopId ? { ...s, offset } : s);
        applyLocalUpdate(nextColors, opacityStopsRef.current);
      } else {
        const nextOpacities = opacityStopsRef.current.map(s => s.id === stopId ? { ...s, offset } : s);
        applyLocalUpdate(colorStopsRef.current, nextOpacities);
      }
    };

    const handleMouseUp = () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      
      // Commit final values on drag release
      applyChanges(colorStopsRef.current, opacityStopsRef.current);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  // Delete Selected Stop
  const deleteStop = () => {
    if (!selectedStopId) return;

    if (selectedStopType === 'color') {
      if (colorStops.length <= 1) return; // Prevent empty colors
      const nextColors = colorStops.filter(s => s.id !== selectedStopId);
      setSelectedStopId(nextColors[0].id);
      applyChanges(nextColors, opacityStops);
    } else {
      if (opacityStops.length <= 1) return; // Prevent empty opacities
      const nextOpacities = opacityStops.filter(s => s.id !== selectedStopId);
      setSelectedStopId(nextOpacities[0].id);
      applyChanges(colorStops, nextOpacities);
    }
  };

  // Get selected stop data
  const selectedStop = selectedStopType === 'color' 
    ? colorStops.find(s => s.id === selectedStopId)
    : opacityStops.find(s => s.id === selectedStopId);

  // Update selected stop value locally
  const handleStopValueLocalChange = (field, val) => {
    if (!selectedStop) return;

    if (selectedStopType === 'color') {
      let updatedStop = { ...selectedStop };
      if (field === 'hex') {
        const rgb = hexToRgb(val);
        updatedStop = { ...updatedStop, ...rgb };
      } else if (field === 'offset') {
        updatedStop.offset = Math.max(0, Math.min(100, parseFloat(val))) / 100;
      }
      
      const nextColors = colorStops.map(s => s.id === selectedStopId ? updatedStop : s)
        .sort((a, b) => a.offset - b.offset);
      applyLocalUpdate(nextColors, opacityStops);
    } else {
      const updatedStop = { ...selectedStop };
      if (field === 'alpha') {
        updatedStop.alpha = Math.max(0, Math.min(100, parseFloat(val))) / 100;
      } else if (field === 'offset') {
        updatedStop.offset = Math.max(0, Math.min(100, parseFloat(val))) / 100;
      }
      
      const nextOpacities = opacityStops.map(s => s.id === selectedStopId ? updatedStop : s)
        .sort((a, b) => a.offset - b.offset);
      applyLocalUpdate(colorStops, nextOpacities);
    }
  };

  // Commit selected stop value changes to JSON
  const handleStopValueCommit = () => {
    applyChanges(colorStopsRef.current, opacityStopsRef.current);
  };

  // Change Gradient Type
  const handleTypeChange = (typeVal) => {
    setGradType(typeVal);
    applyChanges(colorStops, opacityStops, { type: typeVal });
  };

  // Coordinate handlers (local update and commit)
  const handleCoordLocalChange = (coord, val) => {
    const num = parseFloat(val) || 0;
    const nextCoords = {};
    if (coord === 'startX') nextCoords.startX = num;
    else if (coord === 'startY') nextCoords.startY = num;
    else if (coord === 'endX') nextCoords.endX = num;
    else if (coord === 'endY') nextCoords.endY = num;

    applyLocalUpdate(null, null, nextCoords);
  };

  const handleCoordCommit = () => {
    applyChanges(colorStopsRef.current, opacityStopsRef.current);
  };

  // CSS for preview bar background using global function from lottieParser.js
  const previewBackground = window.stopsToCss(colorStops, opacityStops);

  return html`
    <div className="editor-panel card">
      <div className="panel-header">
        <div className="panel-title-wrapper">
          <svg className="panel-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"></path>
            <path d="M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z"></path>
            <line x1="4.93" y1="4.93" x2="19.07" y2="19.07"></line>
          </svg>
          <span className="panel-title">Visual Gradient Editor</span>
        </div>
        <span className="grad-editor-subtitle">${activeGradient.name}</span>
      </div>

      <!-- Keyframe Selector for Animated Gradients -->
      ${isAnimated && html`
        <div className="animated-keyframes-panel">
          <span className="anim-panel-title">Animated Gradient Keyframes:</span>
          <div className="keyframe-dots">
            ${keyframes.map((kf, idx) => html`
              <button 
                key=${idx}
                className=${`keyframe-dot-btn ${idx === activeKeyframeIndex ? 'active' : ''}`}
                onClick=${() => setActiveKeyframeIndex(idx)}
                title=${`Keyframe ${idx} (Time: ${kf.t})`}
              >
                ${idx + 1}
              </button>
            `)}
          </div>
        </div>
      `}

      <!-- Slider Area -->
      <div className="gradient-slider-container">
        <!-- Opacity Stops Track (above bar) -->
        <div className="opacity-slider-track" onClick=${(e) => handleRampClick(e, 'opacity')}>
          ${opacityStops.map(stop => html`
            <div 
              key=${stop.id}
              className=${`stop-marker opacity-marker ${selectedStopId === stop.id ? 'selected' : ''}`}
              style=${{ left: `${stop.offset * 100}%` }}
              onMouseDown=${(e) => startDrag(e, stop.id, 'opacity')}
              title=${`Opacity stop: ${Math.round(stop.alpha * 100)}% at ${Math.round(stop.offset * 100)}%`}
            >
              <div className="marker-head" style=${{ opacity: stop.alpha }}></div>
              <div className="marker-arrow"></div>
            </div>
          `)}
        </div>

        <!-- The actual Gradient Ramp Bar -->
        <div className="gradient-ramp-background-grid">
          <div 
            ref=${rampRef}
            className="gradient-ramp-bar" 
            style=${{ background: previewBackground }}
          ></div>
        </div>

        <!-- Color Stops Track (below bar) -->
        <div className="color-slider-track" onClick=${(e) => handleRampClick(e, 'color')}>
          ${colorStops.map(stop => html`
            <div 
              key=${stop.id}
              className=${`stop-marker color-marker ${selectedStopId === stop.id ? 'selected' : ''}`}
              style=${{ left: `${stop.offset * 100}%` }}
              onMouseDown=${(e) => startDrag(e, stop.id, 'color')}
              title=${`Color stop: ${rgbToHex(stop.r, stop.g, stop.b)} at ${Math.round(stop.offset * 100)}%`}
            >
              <div className="marker-arrow"></div>
              <div className="marker-head" style=${{ backgroundColor: rgbToHex(stop.r, stop.g, stop.b) }}></div>
            </div>
          `)}
        </div>
      </div>

      <!-- Editing Panel for Selected Stop -->
      <div className="stop-editor-controls">
        ${selectedStop ? html`
          <div className="stop-config-box">
            <h4 className="config-header">
              <span>Selected Stop: </span>
              <span className="stop-type-indicator">
                ${selectedStopType === 'color' ? 'Color Stop' : 'Transparency Stop'}
              </span>
            </h4>
            
            <div className="config-inputs-row">
              <!-- Stop Value (Color Picker or Opacity Slider) -->
              ${selectedStopType === 'color' ? html`
                <div className="config-input-group">
                  <span className="input-label">Color</span>
                  <div className="color-picker-wrapper">
                    <input 
                      type="color" 
                      className="color-picker-input"
                      value=${rgbToHex(selectedStop.r, selectedStop.g, selectedStop.b)}
                      onInput=${(e) => handleStopValueLocalChange('hex', e.target.value)}
                      onChange=${handleStopValueCommit}
                    />
                    <input 
                      type="text" 
                      className="color-hex-text"
                      value=${rgbToHex(selectedStop.r, selectedStop.g, selectedStop.b).toUpperCase()}
                      onInput=${(e) => handleStopValueLocalChange('hex', e.target.value)}
                      onChange=${handleStopValueCommit}
                      onBlur=${handleStopValueCommit}
                    />
                  </div>
                </div>
              ` : html`
                <div className="config-input-group full-width-slider">
                  <span className="input-label">Opacity (${Math.round(selectedStop.alpha * 100)}%)</span>
                  <div className="slider-input-wrapper">
                    <input 
                      type="range" 
                      min="0" 
                      max="100"
                      value=${Math.round(selectedStop.alpha * 100)}
                      onInput=${(e) => handleStopValueLocalChange('alpha', e.target.value)}
                      onChange=${handleStopValueCommit}
                      className="range-input-premium"
                    />
                  </div>
                </div>
              `}

              <!-- Stop Position (%) -->
              <div className="config-input-group size-small">
                <span className="input-label">Location</span>
                <div className="position-input-wrapper">
                  <input 
                    type="number" 
                    min="0" 
                    max="100" 
                    step="1"
                    value=${Math.round(selectedStop.offset * 100)}
                    onInput=${(e) => handleStopValueLocalChange('offset', e.target.value)}
                    onChange=${handleStopValueCommit}
                    onBlur=${handleStopValueCommit}
                    className="number-input-premium"
                  />
                  <span className="input-unit">%</span>
                </div>
              </div>

              <!-- Delete Button -->
              <div className="delete-btn-wrapper">
                <button 
                  className="delete-stop-btn" 
                  onClick=${deleteStop}
                  disabled=${selectedStopType === 'color' ? colorStops.length <= 1 : opacityStops.length <= 1}
                  title="Delete selected stop"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="3 6 5 6 21 6"></polyline>
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                  </svg>
                  <span>Remove Stop</span>
                </button>
              </div>
            </div>
          </div>
        ` : html`
          <div className="no-stop-selected-hint">
            <span>Select a control handle on the ramp above to edit its settings.</span>
          </div>
        `}
      </div>

      <hr className="divider" />

      <!-- Gradient Config & Coordinates -->
      <div className="gradient-type-coordinates-row">
        <!-- Type Selector -->
        <div className="type-toggle-group">
          <span className="input-label block-label">Gradient Type</span>
          <div className="btn-toggle-row">
            <button 
              className=${`toggle-option-btn ${gradType === 1 ? 'active' : ''}`}
              onClick=${() => handleTypeChange(1)}
            >
              Linear
            </button>
            <button 
              className=${`toggle-option-btn ${gradType === 2 ? 'active' : ''}`}
              onClick=${() => handleTypeChange(2)}
            >
              Radial
            </button>
          </div>
        </div>

        <!-- Coordinates Inputs -->
        <div className="coordinates-container">
          <span className="input-label block-label">Start Point (X, Y)</span>
          <div className="coordinate-inputs-pair">
            <input 
              type="number" 
              value=${startX} 
              onInput=${(e) => handleCoordLocalChange('startX', e.target.value)}
              onChange=${handleCoordCommit}
              onBlur=${handleCoordCommit}
              className="number-input-premium"
              placeholder="X"
            />
            <input 
              type="number" 
              value=${startY} 
              onInput=${(e) => handleCoordLocalChange('startY', e.target.value)}
              onChange=${handleCoordCommit}
              onBlur=${handleCoordCommit}
              className="number-input-premium"
              placeholder="Y"
            />
          </div>
        </div>

        <div className="coordinates-container">
          <span className="input-label block-label">End Point (X, Y)</span>
          <div className="coordinate-inputs-pair">
            <input 
              type="number" 
              value=${endX} 
              onInput=${(e) => handleCoordLocalChange('endX', e.target.value)}
              onChange=${handleCoordCommit}
              onBlur=${handleCoordCommit}
              className="number-input-premium"
              placeholder="X"
            />
            <input 
              type="number" 
              value=${endY} 
              onInput=${(e) => handleCoordLocalChange('endY', e.target.value)}
              onChange=${handleCoordCommit}
              onBlur=${handleCoordCommit}
              className="number-input-premium"
              placeholder="Y"
            />
          </div>
        </div>
      </div>
    </div>
  `;
}
