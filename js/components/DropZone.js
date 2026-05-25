window.DropZone = function DropZone({ onFileLoaded }) {
  const [isDragActive, setIsDragActive] = useState(false);
  const [error, setError] = useState(null);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setIsDragActive(true);
    } else if (e.type === "dragleave") {
      setIsDragActive(false);
    }
  };

  const processFile = (file) => {
    if (!file) return;

    if (file.type !== "application/json" && !file.name.endsWith(".json")) {
      setError("Please upload a valid JSON file.");
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const json = JSON.parse(e.target.result);
        
        // Simple check to see if it looks like a Lottie JSON
        if (!json.v && !json.layers) {
          setError("This JSON does not appear to be a Lottie animation file (missing 'layers' or version 'v').");
          return;
        }

        setError(null);
        onFileLoaded(json, file.name);
      } catch (err) {
        setError("Error parsing JSON file: " + err.message);
      }
    };
    reader.onerror = () => {
      setError("Failed to read file.");
    };
    reader.readAsText(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInput = (e) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  return html`
    <div 
      className=${`dropzone-container ${isDragActive ? 'drag-active' : ''}`}
      onDragEnter=${handleDrag}
      onDragOver=${handleDrag}
      onDragLeave=${handleDrag}
      onDrop=${handleDrop}
    >
      <input 
        type="file" 
        id="lottie-file-input" 
        className="file-input-hidden" 
        accept=".json,application/json"
        onChange=${handleFileInput}
      />
      
      <label htmlFor="lottie-file-input" className="dropzone-label">
        <div className="upload-icon-wrapper">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
            <polyline points="17 8 12 3 7 8"></polyline>
            <line x1="12" y1="3" x2="12" y2="15"></line>
          </svg>
        </div>
        <h3 className="upload-title">Import your Lottie Animation</h3>
        <p className="upload-subtitle">Drag & drop your Lottie .json file here, or click to browse</p>
        <span className="file-hint">Supports standard Lottie JSON files</span>
      </label>

      ${error && html`
        <div className="upload-error-banner">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="8" x2="12" y2="12"></line>
            <line x1="12" y1="16" x2="12.01" y2="16"></line>
          </svg>
          <span>${error}</span>
        </div>
      `}
    </div>
  `;
}
