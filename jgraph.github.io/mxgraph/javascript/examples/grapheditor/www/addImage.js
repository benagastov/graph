window.addImageToSelectedCell = function() {
  try {
    const editorUi = window.editorUi;
    const graph = editorUi?.editor?.graph;

    if (graph && graph.model) {
      // Get selected cells
      const selectedCells = graph.getSelectionCells();

      if (selectedCells && selectedCells.length > 0) {
        // Open modal for image input instead of using localStorage directly
        openImageModal(selectedCells, graph);
      } else {
        alert('Please select a cell first.');
        console.log("No cell selected.");
      }
    } else {
      console.error("Graph not initialized via EditorUi");
    }
  } catch (error) {
    console.error("Adding image to cell failed:", error);
  }
};

window.openImageModal = function(selectedCells, graph) {
    function toMxStyleSafeImageValue(imageUrl) {
        if (!imageUrl || typeof imageUrl !== 'string') {
            return imageUrl;
        }

        // mxGraph style strings use ';' as a separator, so base64 data URLs like
        // data:image/png;base64,... must be rewritten to a semicolon-free data URL.
        var match = imageUrl.match(/^data:([^;,]+);base64,(.*)$/i);
        if (!match) {
            return imageUrl;
        }

        var mime = match[1];
        var base64 = match[2];

        try {
            var binary = atob(base64);
            var encoded = '';

            for (var i = 0; i < binary.length; i++) {
                var hex = binary.charCodeAt(i).toString(16).toUpperCase();
                if (hex.length < 2) hex = '0' + hex;
                encoded += '%' + hex;
            }

            return 'data:' + mime + ',' + encoded;
        } catch (e) {
            console.error('Failed to convert data URL for mxGraph style:', e);
            return imageUrl;
        }
    }

    // Create modal container
    const modal = document.createElement('div');
    modal.id = 'imageModal';
    modal.style.cssText = `
        position: fixed;
        left: 50%;
        top: 50%;
        transform: translate(-50%, -50%);
        background: white;
        padding: 20px;
        border-radius: 8px;
        box-shadow: 0 4px 8px rgba(0,0,0,0.2);
        z-index: 1000;
        width: 500px;
        max-width: 90%;
        font-family: Arial, sans-serif;
    `;

    modal.innerHTML = `
        <div style="padding: 20px;">
            <h2 style="margin-top: 0; color: #333;">Add Image to Selected Cell(s)</h2>
            <p style="color: #666; margin-bottom: 15px;">Paste an image below (Ctrl+V) or enter a URL.</p>
            
            <div id="imagePreviewContainer" style="margin-bottom: 15px;">
                <div id="imageDropZone" contenteditable="true" style="
                    border: 2px dashed #ccc;
                    border-radius: 4px;
                    padding: 20px;
                    min-height: 150px;
                    text-align: center;
                    color: #999;
                    outline: none;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    flex-direction: column;
                ">
                    <div>📷 Paste image here (Ctrl+V)</div>
                </div>
            </div>
            
            <div style="margin-bottom: 15px;">
                <label style="display: block; margin-bottom: 5px;">Image URL:</label>
                <input type="text" id="imageUrlInput" placeholder="https://example.com/image.jpg" style="width: 100%; padding: 8px; box-sizing: border-box;">
            </div>

            <div style="margin-bottom: 15px;">
                <label style="display: block; margin-bottom: 5px; font-weight: bold;">Image Dimensions:</label>
                <div style="display: flex; gap: 10px; align-items: center;">
                    <label>Width: <input type="number" id="imageWidth" value="50" min="10" max="500" style="width: 60px; padding: 4px;"></label>
                    <label>Height: <input type="number" id="imageHeight" value="60" min="10" max="500" style="width: 60px; padding: 4px;"></label>
                </div>
            </div>

            <div id="imageStatus" style="margin: 10px 0; min-height: 20px; font-size: 14px;"></div>
            
            <div style="margin-top: 20px; display: flex; gap: 10px; justify-content: flex-end;">
                <button id="cancelImageBtn" style="padding: 8px 16px; background: #6c757d; color: white; border: none; border-radius: 4px; cursor: pointer;">
                    Cancel
                </button>
                <button id="applyImageBtn" style="padding: 8px 16px; background: #007bff; color: white; border: none; border-radius: 4px; cursor: pointer;" disabled>
                    Apply Image
                </button>
            </div>
            
            <button id="closeImageModalBtn" style="position: absolute; top: 10px; right: 10px; background: none; border: none; font-size: 20px; cursor: pointer; color: #aaa;">
                &times;
            </button>
        </div>
    `;

    document.body.appendChild(modal);

    // Get references to modal elements
    const imageDropZone = document.getElementById('imageDropZone');
    const imageUrlInput = document.getElementById('imageUrlInput');
    const imageStatus = document.getElementById('imageStatus');
    const applyImageBtn = document.getElementById('applyImageBtn');
    const cancelImageBtn = document.getElementById('cancelImageBtn');
    const closeImageModalBtn = document.getElementById('closeImageModalBtn');
    const imageWidthInput = document.getElementById('imageWidth');
    const imageHeightInput = document.getElementById('imageHeight');

    let currentImageData = null;
    let currentImageStyleValue = null;

    // Function to process the image file (used by both paste and drop)
    function processImageFile(file) {
        if (file) {
            // Clear existing content
            imageDropZone.innerHTML = '';
            
            // Show loading status
            imageStatus.textContent = 'Processing image...';
            imageStatus.style.color = '#007bff';
            
            const reader = new FileReader();
            reader.onload = function(event) {
                const result = event.target.result;

                if (result && result.startsWith('data:image/') && result.includes(';base64,')) {
                    currentImageData = result;
                    currentImageStyleValue = toMxStyleSafeImageValue(result);

                    const img = document.createElement('img');
                    img.src = currentImageData;
                    img.style.cssText = `
                        max-width: 100%;
                        max-height: 150px;
                        border-radius: 4px;
                        box-shadow: 0 2px 4px rgba(0,0,0,0.1);
                    `;

                    img.onload = function() {
                        imageDropZone.appendChild(img);
                        imageDropZone.style.border = '2px solid #28a745';

                        imageStatus.textContent = 'Image ready to apply';
                        imageStatus.style.color = '#28a745';

                        applyImageBtn.disabled = false;
                        applyImageBtn.style.background = '#28a745';

                        imageUrlInput.value = '';
                    };

                    img.onerror = function() {
                        imageStatus.textContent = 'Error: Invalid image data';
                        imageStatus.style.color = '#dc3545';
                        currentImageData = null;
                        currentImageStyleValue = null;
                        resetDropZone();
                    };
                } else {
                    imageStatus.textContent = 'Error: Invalid image format';
                    imageStatus.style.color = '#dc3545';
                    currentImageData = null;
                    currentImageStyleValue = null;
                    resetDropZone();
                }
            };

            reader.onerror = function() {
                imageStatus.textContent = 'Error: Failed to read image';
                imageStatus.style.color = '#dc3545';
                currentImageData = null;
                currentImageStyleValue = null;
                resetDropZone();
            };

            reader.readAsDataURL(file);
            return true; // Image found and processing started
        }
        return false; // No file processed
    }

    // Close modal function
    const closeModal = () => {
        if (document.body.contains(modal)) {
            document.body.removeChild(modal);
        }
    };

    // Handle paste events
    imageDropZone.addEventListener('paste', function(e) {
        e.preventDefault();
        
        const items = e.clipboardData.items;
        let imageFound = false;

        for (let i = 0; i < items.length; i++) {
            if (items[i].type.indexOf('image') !== -1) {
                const file = items[i].getAsFile();
                if (processImageFile(file)) {
                    imageFound = true;
                    break;
                }
            }
        }
        if (!imageFound) {
            imageStatus.textContent = 'No image found in clipboard.';
            imageStatus.style.color = '#dc3545'; // Red for error
        }
    });

    // Handle Drag and Drop events
    imageDropZone.addEventListener('dragover', function(e) {
        e.preventDefault(); // Necessary to allow drop
        e.stopPropagation();
        imageDropZone.style.border = '2px dashed #007bff'; // Blue border when dragging over
        imageDropZone.style.backgroundColor = '#f0f8ff'; // Light blue background
    });

    imageDropZone.addEventListener('dragleave', function(e) {
        e.preventDefault();
        e.stopPropagation();
        resetDropZoneBorder(); // Reset to default border
    });

    imageDropZone.addEventListener('drop', function(e) {
        e.preventDefault();
        e.stopPropagation();
        resetDropZoneBorder(); // Reset to default border

        const files = e.dataTransfer.files;
        let imageFound = false;

        if (files && files.length > 0) {
            for (let i = 0; i < files.length; i++) {
                if (files[i].type.indexOf('image') !== -1) {
                    if (processImageFile(files[i])) {
                        imageFound = true;
                        break;
                    }
                }
            }
        }
        
        if (!imageFound) {
            imageStatus.textContent = 'No image file dropped or file type not supported.';
            imageStatus.style.color = '#dc3545'; // Red for error
        }
    });

    // Handle image URL input
    imageUrlInput.addEventListener('input', function() {
        const url = imageUrlInput.value.trim();
        
        if (url) {
            // Show loading status
            imageStatus.textContent = 'Loading image...';
            imageStatus.style.color = '#007bff';
            
            // Create a temporary image element to validate the URL
            const img = new Image();
            img.src = url;
            
            img.onload = function() {
                currentImageData = url;
                currentImageStyleValue = url;
                
                // Create preview image
                const previewImg = document.createElement('img');
                previewImg.src = currentImageData;
                previewImg.style.cssText = `
                    max-width: 100%;
                    max-height: 150px;
                    border-radius: 4px;
                    box-shadow: 0 2px 4px rgba(0,0,0,0.1);
                `;
                
                // Clear existing content
                imageDropZone.innerHTML = '';
                
                // Append preview image
                imageDropZone.appendChild(previewImg);
                imageDropZone.style.border = '2px solid #28a745';
                
                imageStatus.textContent = 'Image ready to apply';
                imageStatus.style.color = '#28a745';
                
                applyImageBtn.disabled = false;
                applyImageBtn.style.background = '#28a745';
            };
            
            img.onerror = function() {
                imageStatus.textContent = 'Error: Invalid image URL';
                imageStatus.style.color = '#dc3545';
                currentImageData = null;
                currentImageStyleValue = null;
                resetDropZone();
            };
        } else {
            // Clear image data if URL input is empty
            currentImageData = null;
            currentImageStyleValue = null;
            resetDropZone();
        }
    });

    // Reset drop zone and status
    function resetDropZone() {
        imageDropZone.innerHTML = '<div>📷 Paste or Drag & Drop image here (Ctrl+V)</div>'; // Updated placeholder
        resetDropZoneBorder();
        imageStatus.textContent = '';
        currentImageStyleValue = null;
        applyImageBtn.disabled = true;
        applyImageBtn.style.background = '#007bff'; // Reset button to default disabled
    }

    function resetDropZoneBorder() {
        imageDropZone.style.border = '2px dashed #ccc'; // Default dashed border
        imageDropZone.style.backgroundColor = 'transparent'; // Default background
    }

    // Handle cancel button click
    cancelImageBtn.addEventListener('click', closeModal);

    // Handle close button click
    closeImageModalBtn.addEventListener('click', closeModal);

    // Handle apply button click
    applyImageBtn.addEventListener('click', function() {
        const width = imageWidthInput.value;
        const height = imageHeightInput.value;

        if (currentImageData) {
            const styleImageValue = currentImageStyleValue || toMxStyleSafeImageValue(currentImageData);

            graph.getModel().beginUpdate();
            try {
                selectedCells.forEach(cell => {
                    if (graph.getModel().isVertex(cell)) {
                        let styleString = graph.model.getStyle(cell) || '';
                        styleString = mxUtils.setStyle(styleString, mxConstants.STYLE_IMAGE, styleImageValue);
                        styleString = mxUtils.setStyle(styleString, mxConstants.STYLE_IMAGE_WIDTH, width);
                        styleString = mxUtils.setStyle(styleString, mxConstants.STYLE_IMAGE_HEIGHT, height);
                        styleString = mxUtils.setStyle(styleString, mxConstants.STYLE_IMAGE_ASPECT, '0');

                        // Ensure the selected vertex uses an image-capable shape.
                        const currentStyle = graph.getCurrentCellStyle(cell);
                        const shape = currentStyle ? currentStyle[mxConstants.STYLE_SHAPE] : null;

                        if (shape !== 'image' && shape !== 'label') {
                            styleString = mxUtils.setStyle(styleString, mxConstants.STYLE_SHAPE, 'image');
                        }

                        graph.getModel().setStyle(cell, styleString);
                    }
                });
            } finally {
                graph.getModel().endUpdate();
            }
            graph.refresh();
            console.log(`Image applied to ${selectedCells.length} cell(s).`);
            closeModal();
        } else {
            imageStatus.textContent = 'Please paste an image or enter a valid image URL.';
            imageStatus.style.color = '#dc3545';
        }
    });
};
