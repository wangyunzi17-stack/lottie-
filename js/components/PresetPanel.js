window.PresetPanel = function PresetPanel({ activeGradient, onApplyPreset }) {
  const [copiedColor, setCopiedColor] = useState(null);

  const copyToClipboard = (hex) => {
    navigator.clipboard.writeText(hex)
      .then(() => {
        setCopiedColor(hex);
        setTimeout(() => setCopiedColor(null), 1500);
      })
      .catch(err => {
        console.error('Failed to copy text: ', err);
      });
  };

  const handleApplyPreset = (preset) => {
    if (!activeGradient) return;
    
    // Convert preset colors and opacities to unique stops with ids
    const colorStops = preset.colors.map((c, i) => ({
      id: `color-preset-${i}-${Math.random().toString(36).substr(2, 4)}`,
      offset: c.offset,
      r: c.r,
      g: c.g,
      b: c.b
    }));

    const opacityStops = preset.opacities.map((o, i) => ({
      id: `opacity-preset-${i}-${Math.random().toString(36).substr(2, 4)}`,
      offset: o.offset,
      alpha: o.alpha
    }));

    onApplyPreset({ colorStops, opacityStops });
  };

  // Get presets and helper from window
  const presetsList = window.GRADIENT_PRESETS || [];
  const palettesList = window.COLOR_PALETTES || [];

  return html`
    <div className="preset-panel card">
      <div className="panel-header">
        <div className="panel-title-wrapper">
          <svg className="panel-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"></path>
          </svg>
          <span className="panel-title">Presets & Palettes</span>
        </div>
      </div>

      <div className="presets-content-scroll">
        <!-- Gradient Presets -->
        <div className="preset-section">
          <h4 className="preset-sec-title">Gradient Presets</h4>
          <p className="preset-sec-desc">
            ${activeGradient 
              ? 'Apply a curated gradient style directly to the selected element.' 
              : 'Select a gradient in the inspector to apply presets.'}
          </p>
          
          <div className="presets-grid">
            ${presetsList.map((preset, idx) => {
              const bgStyle = window.stopsToCss(preset.colors, preset.opacities);
              return html`
                <button
                  key=${idx}
                  className=${`preset-gradient-card ${!activeGradient ? 'disabled' : ''}`}
                  onClick=${() => handleApplyPreset(preset)}
                  disabled=${!activeGradient}
                  title=${`Apply ${preset.name}`}
                >
                  <div className="preset-gradient-preview" style=${{ background: bgStyle }}></div>
                  <span className="preset-gradient-name">${preset.name}</span>
                </button>
              `;
            })}
          </div>
        </div>

        <hr className="divider" />

        <!-- Color Swatch Palettes -->
        <div className="preset-section">
          <h4 className="preset-sec-title">Color Theme Palettes</h4>
          <p className="preset-sec-desc">Click any color block to copy its HEX value to clipboard.</p>

          <div className="palettes-list">
            ${palettesList.map((palette, pIdx) => html`
              <div key=${pIdx} className="palette-item">
                <span className="palette-name">${palette.name}</span>
                <div className="palette-swatches-row">
                  ${palette.colors.map((color, cIdx) => html`
                    <div 
                      key=${cIdx}
                      className="palette-swatch-block"
                      style=${{ backgroundColor: color }}
                      onClick=${() => copyToClipboard(color)}
                      title=${`Click to copy: ${color}`}
                    >
                      ${copiedColor === color && html`
                        <span className="copied-tooltip-inline">✓</span>
                      `}
                    </div>
                  `)}
                </div>
              </div>
            `)}
          </div>
        </div>
      </div>

      ${copiedColor && html`
        <div className="floating-toast-alert">
          <span>Copied color ${copiedColor} to clipboard!</span>
        </div>
      `}
    </div>
  `;
}
