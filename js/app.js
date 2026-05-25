// Compare two array paths
const arePathsEqual = (p1, p2) => {
  if (!p1 || !p2) return false;
  return p1.length === p2.length && p1.every((v, i) => v === p2[i]);
};

function App() {
  const [lottieJson, setLottieJson] = useState(null);
  const [fileName, setFileName] = useState('');
  const [fileId, setFileId] = useState('');
  const [playerKey, setPlayerKey] = useState(0);
  const [gradients, setGradients] = useState([]);
  const [selectedGradient, setSelectedGradient] = useState(null);
  const [exportSuccess, setExportSuccess] = useState(false);

  // Parse gradients whenever a new Lottie JSON is loaded
  const handleFileLoaded = (json, name) => {
    setLottieJson(json);
    setFileName(name);
    setFileId(Math.random().toString(36).substring(2, 9));
    setPlayerKey(0);
    
    // Using global findGradients from lottieParser.js
    const found = window.findGradients(json);
    setGradients(found);
    
    if (found.length > 0) {
      setSelectedGradient(found[0]);
    } else {
      setSelectedGradient(null);
    }
  };

  // Clear workspace to upload another file
  const handleReset = () => {
    setLottieJson(null);
    setFileName('');
    setFileId('');
    setPlayerKey(0);
    setGradients([]);
    setSelectedGradient(null);
  };

  // Apply stop modifications and write back to JSON state
  const handleUpdateGradient = (path, newStops, gradientProps, keyframeIndex) => {
    if (!lottieJson) return;

    // Detect gradient type change to trigger player reload
    let typeChanged = false;
    if (selectedGradient && selectedGradient.shape && gradientProps.type !== undefined) {
      const oldType = selectedGradient.shape.t || 1;
      const newType = parseInt(gradientProps.type, 10);
      if (oldType !== newType) {
        typeChanged = true;
      }
    }

    // Using global updateLottieGradient from lottieParser.js
    const nextJson = window.updateLottieGradient(lottieJson, path, newStops, gradientProps, keyframeIndex);
    setLottieJson(nextJson);

    if (typeChanged) {
      setPlayerKey(k => k + 1);
    }

    // Refresh the gradients list to update preview swatches in real-time
    const nextGradients = window.findGradients(nextJson);
    setGradients(nextGradients);

    // Find and update active gradient reference
    const updatedSelected = nextGradients.find(g => arePathsEqual(g.path, path));
    if (updatedSelected) {
      setSelectedGradient(updatedSelected);
    }
  };

  // Apply preset gradient
  const handleApplyPreset = (newStops) => {
    if (!selectedGradient) return;
    
    // Maintain existing coordinate values
    const shape = selectedGradient.shape;
    const sVal = shape.s ? (Array.isArray(shape.s.k) ? shape.s.k : (shape.s.k.k || [0, 0])) : [0, 0];
    const eVal = shape.e ? (Array.isArray(shape.e.k) ? shape.e.k : (shape.e.k.k || [100, 100])) : [100, 100];
    const gradProps = {
      type: shape.t || 1,
      startPoint: sVal,
      endPoint: eVal
    };

    handleUpdateGradient(selectedGradient.path, newStops, gradProps, 0);
  };

  // Export Lottie JSON
  const handleExport = () => {
    if (!lottieJson) return;

    try {
      const jsonStr = JSON.stringify(lottieJson);
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName ? `edited_${fileName}` : 'edited_lottie.json';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setExportSuccess(true);
      setTimeout(() => setExportSuccess(false), 2000);
    } catch (err) {
      alert("Failed to export Lottie JSON: " + err.message);
    }
  };

  // Calculate file sizes for summary info
  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getJsonSize = () => {
    if (!lottieJson) return 0;
    return new Blob([JSON.stringify(lottieJson)]).size;
  };

  return html`
    <div className="app-container">
      <!-- Navbar / Top Bar -->
      <header className="navbar-container">
        <div className="navbar-branding">
          <div className="logo-icon-wrapper">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 2 12 2Z" stroke-dasharray="2 2"></path>
              <path d="M12 6V18M6 12H18" stroke-linecap="square"></path>
              <circle cx="12" cy="12" r="4" fill="currentColor" fill-opacity="0.25"></circle>
            </svg>
          </div>
          <div>
            <h1 className="nav-title">Lottie Gradient Editor</h1>
            <p className="nav-subtitle">Inspect & modify shape gradients, opacities, and angles</p>
          </div>
        </div>

        ${lottieJson && html`
          <div className="navbar-actions-active">
            <div className="file-meta-pill">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                <polyline points="14 2 14 8 20 8"></polyline>
              </svg>
              <span className="file-pill-name" title=${fileName}>${fileName}</span>
              <span className="file-pill-size">${formatBytes(getJsonSize())}</span>
              <button className="reset-file-btn" onClick=${handleReset} title="Upload a different file">×</button>
            </div>

            <button className="export-premium-btn" onClick=${handleExport}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                <polyline points="7 10 12 15 17 10"></polyline>
                <line x1="12" y1="15" x2="12" y2="3"></line>
              </svg>
              <span>Export Lottie</span>
            </button>
          </div>
        `}
      </header>

      <!-- Main Shell Content -->
      <main className="main-content-layout">
        ${!lottieJson ? html`
          <!-- Dashboard Dropzone when no file is loaded -->
          <div className="empty-state-welcome">
            <div className="welcome-hero-card">
              <h2>Lottie Vector Gradient Customizer</h2>
              <p>Upload any Bodymovin/Lottie exported JSON file. The editor will automatically identify layered vector gradients, allowing you to recolor stops, adjust transparencies, and tweak gradient directions with real-time feedback.</p>
            </div>
            <${window.DropZone} onFileLoaded=${handleFileLoaded} />
          </div>
        ` : html`
          <!-- Two Column Workspace Layout -->
          <div className="workspace-columns">
            
            <!-- Left Panel: Inspector List & Presets -->
            <div className="workspace-sidebar">
              <${window.GradientInspector} 
                gradients=${gradients} 
                selectedGradientId=${selectedGradient ? selectedGradient.id : null}
                onSelectGradient=${setSelectedGradient}
              />
              <${window.PresetPanel} 
                activeGradient=${selectedGradient}
                onApplyPreset=${handleApplyPreset}
              />
            </div>

            <!-- Right Panel: Live Preview & Editor -->
            <div className="workspace-editor-viewport">
              <${window.LottiePreview} lottieData=${lottieJson} fileId=${fileId} playerKey=${playerKey} />
              
              <${window.GradientEditor} 
                activeGradient=${selectedGradient}
                onUpdateGradient=${handleUpdateGradient}
              />
            </div>

          </div>
        `}
      </main>

      <!-- Export Success Toast -->
      ${exportSuccess && html`
        <div className="floating-toast-alert export-success">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="20 6 9 17 4 12"></polyline>
          </svg>
          <span>Animation exported successfully! Check your downloads folder.</span>
        </div>
      `}
    </div>
  `;
}

// Render the application using the global preact renderer
window.preact.render(html`<${App} />`, document.getElementById('root'));
