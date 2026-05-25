/**
 * Helper to deep clone a JSON object.
 */
function cloneJson(obj) {
  return JSON.parse(JSON.stringify(obj));
}

/**
 * Traverses a Lottie JSON to find all gradient fills and strokes.
 * Returns a flat array of gradient objects with metadata and paths.
 */
function findGradients(lottieJson) {
  if (!lottieJson) return [];
  const gradients = [];

  // Helper to traverse shapes array recursively
  function traverseShapes(shapes, path, layerName) {
    if (!Array.isArray(shapes)) return;

    shapes.forEach((shape, index) => {
      const currentPath = [...path, index];
      const shapeName = shape.nm || `Shape ${index}`;

      if (shape.ty === 'gf' || shape.ty === 'gs') {
        gradients.push({
          id: `${shape.ty}-${currentPath.join('-')}`,
          type: shape.ty === 'gf' ? 'Fill' : 'Stroke',
          name: shape.nm || (shape.ty === 'gf' ? 'Gradient Fill' : 'Gradient Stroke'),
          layerName,
          shape, // Direct reference to shape in this tree
          path: currentPath
        });
      } else if (shape.ty === 'gr' && shape.it) {
        // Group shape - its children are in the 'it' array
        traverseShapes(shape.it, [...currentPath, 'it'], layerName);
      }
    });
  }

  // Helper to traverse layers array
  function traverseLayers(layers, pathPrefix) {
    if (!Array.isArray(layers)) return;

    layers.forEach((layer, index) => {
      const currentPath = [...pathPrefix, 'layers', index];
      const layerName = layer.nm || `Layer ${index} (Type: ${layer.ty})`;

      if (layer.shapes) {
        traverseShapes(layer.shapes, [...currentPath, 'shapes'], layerName);
      }
    });
  }

  // 1. Traverse main layers
  if (lottieJson.layers) {
    traverseLayers(lottieJson.layers, []);
  }

  // 2. Traverse assets (precomps)
  if (lottieJson.assets) {
    lottieJson.assets.forEach((asset, assetIndex) => {
      if (asset.layers) {
        traverseLayers(asset.layers, ['assets', assetIndex]);
      }
    });
  }

  return gradients;
}

/**
 * Extracts the gradient flat array, stop count, and animation details from a shape object.
 */
function getGradientArray(shape, keyframeIndex = 0) {
  if (!shape.g) return null;
  
  // Get p (number of color stops)
  let p = 0;
  if (shape.g.p !== undefined) {
    p = typeof shape.g.p === 'object' ? shape.g.p.k : shape.g.p;
  }
  
  // Handle different Lottie variations of g.k
  if (Array.isArray(shape.g.k)) {
    return { kArray: shape.g.k, p, isAnimated: false, keyframes: null };
  }
  
  if (shape.g.k && typeof shape.g.k === 'object') {
    const isAnimated = shape.g.k.a === 1;
    if (!isAnimated) {
      return { kArray: shape.g.k.k || [], p, isAnimated: false, keyframes: null };
    } else {
      const keyframes = shape.g.k.k || [];
      const firstKeyframe = keyframes[keyframeIndex] || keyframes[0] || {};
      // Lottie keyframe value can be in .s (start value) or .e (end value)
      const kArray = firstKeyframe.s || firstKeyframe.e || [];
      return { kArray, p, isAnimated: true, keyframes, activeKeyframeIndex: keyframeIndex };
    }
  }
  
  return null;
}

/**
 * Updates the flat gradient array inside a shape object, taking care of keyframe structures.
 */
function setGradientArray(shape, newKArray, newP, keyframeIndex = 0) {
  if (!shape.g) return;

  // Set p
  if (shape.g.p !== undefined) {
    if (typeof shape.g.p === 'object') {
      shape.g.p.k = newP;
    } else {
      shape.g.p = newP;
    }
  }

  // Set k
  if (Array.isArray(shape.g.k)) {
    shape.g.k = newKArray;
  } else if (shape.g.k && typeof shape.g.k === 'object') {
    const isAnimated = shape.g.k.a === 1;
    if (!isAnimated) {
      shape.g.k.k = newKArray;
    } else {
      const keyframes = shape.g.k.k || [];
      const kf = keyframes[keyframeIndex];
      if (kf) {
        // Update current keyframe start/end
        if (kf.s) kf.s = [...newKArray];
        if (kf.e) kf.e = [...newKArray];
        
        // Keep keyframes continuous: previous keyframe's end value must match this keyframe's start value,
        // and next keyframe's start value must match this keyframe's end value.
        if (keyframeIndex > 0 && keyframes[keyframeIndex - 1]) {
          keyframes[keyframeIndex - 1].e = [...newKArray];
        }
        if (keyframeIndex < keyframes.length - 1 && keyframes[keyframeIndex + 1]) {
          keyframes[keyframeIndex + 1].s = [...newKArray];
        }
      }
    }
  }
}

/**
 * Parses Lottie's flat gradient array into structured JS objects for editing.
 * Color stops: offset (0-1), r, g, b (0-1)
 * Opacity stops: offset (0-1), alpha (0-1)
 */
function parseGradientArray(kArray, p) {
  const colorStops = [];
  const opacityStops = [];

  if (!Array.isArray(kArray) || kArray.length === 0) {
    return { colorStops, opacityStops };
  }

  // 1. Parse Color Stops: first p stops, each has 4 numbers [offset, r, g, b]
  const colorCount = Math.min(p, Math.floor(kArray.length / 4));
  for (let i = 0; i < colorCount; i++) {
    const base = i * 4;
    colorStops.push({
      id: `color-${i}`,
      offset: kArray[base],
      r: kArray[base + 1],
      g: kArray[base + 2],
      b: kArray[base + 3]
    });
  }

  // 2. Parse Opacity Stops: remaining numbers, each has 2 numbers [offset, alpha]
  const colorStopsLength = colorCount * 4;
  const opacityStopsCount = Math.floor((kArray.length - colorStopsLength) / 2);
  
  for (let i = 0; i < opacityStopsCount; i++) {
    const base = colorStopsLength + i * 2;
    opacityStops.push({
      id: `opacity-${i}`,
      offset: kArray[base],
      alpha: kArray[base + 1]
    });
  }

  // Fallback: If no opacity stops exist, create default full opacity at start and end
  if (opacityStops.length === 0) {
    opacityStops.push({
      id: `opacity-def-0`,
      offset: 0,
      alpha: 1
    });
    opacityStops.push({
      id: `opacity-def-1`,
      offset: 1,
      alpha: 1
    });
  }

  // Sort stops by offset to display properly on the ramp
  colorStops.sort((a, b) => a.offset - b.offset);
  opacityStops.sort((a, b) => a.offset - b.offset);

  return { colorStops, opacityStops };
}

/**
 * Assembles color stops and opacity stops back into Lottie's flat gradient array.
 */
function buildGradientArray(colorStops, opacityStops) {
  const sortedColors = [...colorStops].sort((a, b) => a.offset - b.offset);
  const sortedOpacities = [...opacityStops].sort((a, b) => a.offset - b.offset);

  const kArray = [];

  // Write color stops (4 values per stop)
  sortedColors.forEach(stop => {
    kArray.push(stop.offset, stop.r, stop.g, stop.b);
  });

  // Write opacity stops (2 values per stop)
  sortedOpacities.forEach(stop => {
    kArray.push(stop.offset, stop.alpha);
  });

  return {
    p: sortedColors.length,
    kArray
  };
}

/**
 * Deep clones the Lottie JSON, finds the shape at the specified path, 
 * modifies it, and returns the newly updated Lottie JSON object.
 */
function updateLottieGradient(lottieJson, path, newStops, gradientProps = {}, keyframeIndex = 0) {
  const updatedJson = cloneJson(lottieJson);
  
  // Navigate to the shape object in the cloned JSON
  let shape = updatedJson;
  for (let i = 0; i < path.length; i++) {
    if (shape === undefined || shape === null) return lottieJson; // Path failed
    shape = shape[path[i]];
  }

  if (!shape) return lottieJson;

  // Build the flat array from colors and opacities
  const { colorStops, opacityStops } = newStops;
  const { p, kArray } = buildGradientArray(colorStops, opacityStops);

  // Write back to the shape
  setGradientArray(shape, kArray, p, keyframeIndex);

  // Update other properties like start point, end point, and gradient type if provided
  if (gradientProps.type !== undefined && shape.t !== undefined) {
    shape.t = parseInt(gradientProps.type, 10);
  }
  
  if (gradientProps.startPoint !== undefined && shape.s) {
    if (Array.isArray(shape.s.k)) {
      shape.s.k = [...gradientProps.startPoint];
    } else if (shape.s.k && typeof shape.s.k === 'object' && shape.s.k.k) {
      shape.s.k.k = [...gradientProps.startPoint];
    }
  }

  if (gradientProps.endPoint !== undefined && shape.e) {
    if (Array.isArray(shape.e.k)) {
      shape.e.k = [...gradientProps.endPoint];
    } else if (shape.e.k && typeof shape.e.k === 'object' && shape.e.k.k) {
      shape.e.k.k = [...gradientProps.endPoint];
    }
  }

  return updatedJson;
}

/**
 * Converts color stops and opacity stops to a CSS gradient string.
 */
function stopsToCss(colorStops, opacityStops, angle = '90deg') {
  if (!colorStops || colorStops.length === 0) return 'transparent';

  // Find all unique offsets to interpolate color & alpha at each boundary
  const offsets = Array.from(new Set([
    ...colorStops.map(s => s.offset),
    ...opacityStops.map(s => s.offset)
  ])).sort((a, b) => a - b);

  if (offsets.length === 0) {
    return 'transparent';
  }

  const getInterpolatedColor = (offset) => {
    // Find closest bounding stops
    let prev = colorStops[0];
    let next = colorStops[colorStops.length - 1];
    
    for (let i = 0; i < colorStops.length; i++) {
      if (colorStops[i].offset === offset) {
        return { r: colorStops[i].r, g: colorStops[i].g, b: colorStops[i].b };
      }
      if (colorStops[i].offset < offset && colorStops[i].offset > prev.offset) {
        prev = colorStops[i];
      }
      if (colorStops[i].offset > offset && colorStops[i].offset < next.offset) {
        next = colorStops[i];
      }
    }
    
    if (prev.offset === next.offset) {
      return { r: prev.r, g: prev.g, b: prev.b };
    }
    
    const ratio = (offset - prev.offset) / (next.offset - prev.offset);
    return {
      r: prev.r + (next.r - prev.r) * ratio,
      g: prev.g + (next.g - prev.g) * ratio,
      b: prev.b + (next.b - prev.b) * ratio
    };
  };

  const getInterpolatedAlpha = (offset) => {
    let prev = opacityStops[0];
    let next = opacityStops[opacityStops.length - 1];

    for (let i = 0; i < opacityStops.length; i++) {
      if (opacityStops[i].offset === offset) {
        return opacityStops[i].alpha;
      }
      if (opacityStops[i].offset < offset && opacityStops[i].offset > prev.offset) {
        prev = opacityStops[i];
      }
      if (opacityStops[i].offset > offset && opacityStops[i].offset < next.offset) {
        next = opacityStops[i];
      }
    }

    if (prev.offset === next.offset) {
      return prev.alpha;
    }

    const ratio = (offset - prev.offset) / (next.offset - prev.offset);
    return prev.alpha + (next.alpha - prev.alpha) * ratio;
  };

  const cssStops = offsets.map(offset => {
    const color = getInterpolatedColor(offset);
    const alpha = getInterpolatedAlpha(offset);
    const r = Math.round(color.r * 255);
    const g = Math.round(color.g * 255);
    const b = Math.round(color.b * 255);
    return `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(4)}) ${Math.round(offset * 100)}%`;
  });

  return `linear-gradient(${angle}, ${cssStops.join(', ')})`;
}

// Attach functions explicitly to window just in case
window.cloneJson = cloneJson;
window.findGradients = findGradients;
window.getGradientArray = getGradientArray;
window.setGradientArray = setGradientArray;
window.parseGradientArray = parseGradientArray;
window.buildGradientArray = buildGradientArray;
window.updateLottieGradient = updateLottieGradient;
window.stopsToCss = stopsToCss;
