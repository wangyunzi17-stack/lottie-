window.GradientInspector = function GradientInspector({ gradients, selectedGradientId, onSelectGradient }) {
  
  const renderGradientItem = (grad) => {
    const { shape, type, name, layerName, id } = grad;
    
    // Parse current values for CSS preview
    // Using global functions from lottieParser.js
    const data = window.getGradientArray(shape);
    let swatchStyle = { background: 'transparent' };
    let isAnimated = false;
    let stopCountStr = '0 stops';

    if (data) {
      const { colorStops, opacityStops } = window.parseGradientArray(data.kArray, data.p);
      swatchStyle = { background: window.stopsToCss(colorStops, opacityStops) };
      isAnimated = data.isAnimated;
      stopCountStr = `${colorStops.length} colors / ${opacityStops.length} opacities`;
    }

    const isSelected = id === selectedGradientId;
    const isRadial = shape.t === 2;

    return html`
      <div 
        key=${id}
        className=${`inspector-item ${isSelected ? 'active' : ''}`}
        onClick=${() => onSelectGradient(grad)}
      >
        <div className="swatch-container">
          <div className="gradient-swatch" style=${swatchStyle}></div>
          ${isRadial ? html`
            <span className="type-badge radial" title="Radial Gradient">R</span>
          ` : html`
            <span className="type-badge linear" title="Linear Gradient">L</span>
          `}
        </div>
        
        <div className="grad-info">
          <div className="grad-header-row">
            <span className="grad-name">${name}</span>
            <span className=${`grad-tag ${type.toLowerCase() === 'fill' ? 'tag-fill' : 'tag-stroke'}`}>
              ${type}
            </span>
          </div>
          <span className="layer-name">${layerName}</span>
          <div className="grad-meta">
            <span className="stops-count">${stopCountStr}</span>
            ${isAnimated && html`<span className="animated-badge">Animated</span>`}
          </div>
        </div>
      </div>
    `;
  };

  return html`
    <div className="inspector-panel card">
      <div className="panel-header">
        <div className="panel-title-wrapper">
          <svg className="panel-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
            <line x1="9" y1="3" x2="9" y2="21"></line>
          </svg>
          <span className="panel-title">Gradients List</span>
        </div>
        <span className="badge-count">${gradients.length} found</span>
      </div>

      <div className="inspector-list">
        ${gradients.length === 0 ? html`
          <div className="empty-inspector">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="8" x2="12" y2="12"></line>
              <line x1="12" y1="16" x2="12.01" y2="16"></line>
            </svg>
            <p className="empty-text">No gradients found in this Lottie animation</p>
            <span className="empty-subtext">The file should contain Gradient Fills (gf) or Gradient Strokes (gs).</span>
          </div>
        ` : gradients.map(renderGradientItem)}
      </div>
    </div>
  `;
}
