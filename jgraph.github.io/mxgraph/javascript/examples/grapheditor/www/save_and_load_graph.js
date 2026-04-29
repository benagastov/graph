//   window.downloadDiagram = function(filename) {
//     try {
//         const editorUi = window.editorUi;
//         const graph = editorUi?.editor?.graph;

//         if (graph && graph.model) {
//             // Get the XML content of the diagram
//             const encoder = new mxCodec();
//             const node = encoder.encode(graph.getModel());
//             const qochartString = mxUtils.getXml(node);

//             // Create a Blob with the XML content
//             const blob = new Blob([qochartString], { type: 'application/qochart' });
            
//             // Use provided filename or generate one with timestamp
//             let finalFilename = filename || `diagram_${new Date().toISOString().replace(/[:.]/g, '-')}.qochart`;
//             if (!finalFilename.endsWith('.qochart')) {
//                 finalFilename += '.qochart';
//             }

//             // Create download link
//             const downloadLink = document.createElement('a');
//             downloadLink.href = URL.createObjectURL(blob);
//             downloadLink.download = finalFilename;

//             // Append link to body, click it, and remove it
//             document.body.appendChild(downloadLink);
//             downloadLink.click();
//             document.body.removeChild(downloadLink);

//             // Clean up the URL object
//             URL.revokeObjectURL(downloadLink.href);

//             console.log("Diagram downloaded successfully");
//         } else {
//             console.error("Graph not initialized");
//         }
//     } catch (error) {
//         console.error("Download failed:", error);
//     }
// };

function getUrlAddressBase() {
    var candidates = [];
    try {
        if (window.location && /^https?:$/i.test(window.location.protocol)) candidates.push(window.location.origin);
    } catch (e) {}
    try {
        if (window.parent && window.parent !== window && /^https?:$/i.test(window.parent.location.protocol)) {
            candidates.push(window.parent.location.origin);
        }
    } catch (e) {}
    try {
        var stored = (localStorage.getItem('urladdress') || '').trim();
        if (stored) candidates.push(stored);
    } catch (e) {}
    for (var i = 0; i < candidates.length; i++) {
        try {
            var url = new URL(candidates[i], window.location.href);
            if (!/^https?:$/i.test(url.protocol)) continue;
            var normalized = url.origin.replace(/\/+$/, '');
            try { localStorage.setItem('urladdress', normalized); } catch (e) {}
            return normalized;
        } catch (e) {}
    }
    return '';
}

window.downloadDiagram = function(filename) {
    try {
        const editorUi = window.editorUi;
        const graph = editorUi?.editor?.graph;

        if (graph && graph.model) {
            // Get the XML content of the diagram
            const encoder = new mxCodec();
            const node = encoder.encode(graph.getModel());
            const qochartString = mxUtils.getXml(node);

            // Create a Blob with the XML content
            const blob = new Blob([qochartString], { type: 'application/qochart' });
            const reader = new FileReader();
            
            // Handle FileReader completion
            reader.onload = function() {
                // Use provided filename or generate one with timestamp
                let finalFilename = filename || `diagram_${new Date().toISOString().replace(/[:.]/g, '-')}.qochart`;
                if (!finalFilename.endsWith('.qochart')) {
                    finalFilename += '.qochart';
                }

                // Extract base64 content (remove data URL prefix)
                const base64Content = reader.result.split(',')[1];

                const xhr = new XMLHttpRequest();
                xhr.open('POST', `${getUrlAddressBase()}/save_file`, true);
                xhr.setRequestHeader('Content-Type', 'application/json');

                xhr.onload = function() {
                    if (xhr.status === 200) {
                        console.log('File saved successfully');
                        let savedPath = finalFilename;
                        try {
                            const res = JSON.parse(xhr.responseText || '{}');
                            if (res && res.path) savedPath = res.path;
                        } catch (_) {}

                        const fullDirEl = document.getElementById('full_dir_container');
                        const fullDirPath = fullDirEl ? (fullDirEl.getAttribute('full_dir') || '.') : '.';
                        const visiblePath = savedPath.includes('/') ? savedPath : `${fullDirPath}/${savedPath}`;
                        alert(`File saved to: ${visiblePath}`);
                    } else {
                        const details = xhr.responseText || xhr.statusText || `HTTP ${xhr.status}`;
                        console.error('Error saving file:', xhr.status, details);
                        alert(`Error saving file: ${details}`);
                    }
                };

                xhr.onerror = function() {
                    const details = xhr.responseText || xhr.statusText || 'Network error';
                    console.error('Error saving file:', details);
                    alert(`Error saving file: ${details}`);
                };

                const data = JSON.stringify({
                    filename: finalFilename,
                    content: base64Content
                });

                xhr.send(data);
            };

            // Handle FileReader errors
            reader.onerror = function() {
                console.error('Error reading file:', reader.error);
            };

            // Start reading the blob
            reader.readAsDataURL(blob);

            console.log("Diagram download initiated");
        } else {
            console.error("Graph not initialized");
        }
    } catch (error) {
        console.error("Download failed:", error);
    }
};

window.uploadDiagram = function() {
    try {
        const editorUi = window.editorUi;
        const graph = editorUi?.editor?.graph;

        if (!graph || !graph.model) {
            console.error("Graph not initialized");
            return;
        }

        // Create file input element
        const fileInput = document.createElement('input');
        fileInput.type = 'file';
        fileInput.accept = '.qochart';
        fileInput.style.display = 'none';

        fileInput.addEventListener('change', function(event) {
            const file = event.target.files[0];
            if (!file) return;

            const reader = new FileReader();
            reader.onload = function(e) {
                try {
                    // Parse the XML content
                    const qochartDoc = mxUtils.parseXml(e.target.result);
                    const decoder = new mxCodec(qochartDoc);
                    const model = graph.getModel();

                    // Begin update
                    model.beginUpdate();
                    try {
                        // Clear existing graph
                        graph.removeCells(graph.getChildCells(graph.getDefaultParent()));

                        // Decode and set the new model
                        decoder.decode(qochartDoc.documentElement, model);
                        
                        // Refresh the graph
                        graph.refresh();
                        
                        // Reattach click event listeners to bookmarkgraph-btn elements
                        setTimeout(() => {
                            const buttons = document.getElementsByClassName('bookmarkgraph-btn');
                            Array.from(buttons).forEach(btn => {
                                // Remove existing listeners first
                                const newBtn = btn.cloneNode(true);
                                btn.parentNode.replaceChild(newBtn, btn);
                                
                                // Add new click listener
                                newBtn.addEventListener('click', (event) => {
                                    event.stopPropagation();
                                    const url = event.target.classList[event.target.classList.length - 1];
                                    // Send message to parent window
                                    window.parent.postMessage({
                                        type: 'updateUrl',
                                        url: url
                                    }, '*');
                                });
                            });
                        }, 0);
                        
                        console.log("Diagram uploaded and loaded successfully");
                    } finally {
                        model.endUpdate();
                    }
                } catch (parseError) {
                    console.error("Error parsing diagram:", parseError);
                    alert('Error loading diagram. Please ensure this is a valid mxGraph XML file.');
                }
            };

            reader.onerror = function() {
                console.error("Error reading file");
                alert('Error reading file');
            };

            reader.readAsText(file);
        });

        // Clean up old input if exists
        const oldInput = document.getElementById('diagramUploader');
        if (oldInput) {
            oldInput.remove();
        }

        // Add to document and trigger click
        fileInput.id = 'diagramUploader';
        document.body.appendChild(fileInput);
        fileInput.click();

        fileInput.addEventListener('change', function() {
          // alert(document.getElementById('full_dir_container').getAttribute('full_dir'));
          fileInput.remove();
        });

    } catch (error) {
        console.error("Upload failed:", error);
        alert('Upload failed: ' + error.message);
    }
};

// Function to load mxGraph diagram from a Blob
window.loadDiagramFromBlob = function(blob, callbacks = {}) {
  const reader = new FileReader();

  // Track progress of reading the Blob
  reader.onprogress = function(e) {
      if (e.lengthComputable && callbacks.onProgress) {
          const percent = (e.loaded / e.total) * 100;
          callbacks.onProgress(percent);
      }
  };

  reader.onload = function(e) {
      try {
          const editorUi = window.editorUi;
          const graph = editorUi?.editor?.graph;

          if (!graph || !graph.model) {
              console.error("Graph not initialized");
              if (callbacks.onError) callbacks.onError("Graph not initialized");
              return;
          }

          // Parse XML and extract custom <cscripts> before mxGraph decoding
          const qochartDoc = mxUtils.parseXml(e.target.result);

          (function extractCscripts(doc) {
              try {
                  const root = doc && doc.documentElement;
                  if (!root) return;

                  const cscriptsNodes = root.getElementsByTagName('cscripts');
                  if (!cscriptsNodes || cscriptsNodes.length === 0) return;

                  const cscriptsEl = cscriptsNodes[0];
                  const scriptNodes = Array.from(cscriptsEl.getElementsByTagName('script'));

                  scriptNodes.forEach((scriptNode) => {
                      const scriptId = scriptNode.getAttribute('id');
                      if (!scriptId) return;

                      let store = document.getElementById(scriptId);
                      if (!store) {
                          store = document.createElement('span');
                          store.id = scriptId;
                          store.style.display = 'none';
                          store.setAttribute('data-cscript-store', 'true');
                          document.body.appendChild(store);
                      }

                      store.textContent = scriptNode.textContent || '';
                  });

                  if (cscriptsEl.parentNode) {
                      cscriptsEl.parentNode.removeChild(cscriptsEl);
                  }
              } catch (csErr) {
                  console.error('Error extracting <cscripts>:', csErr);
              }
          })(qochartDoc);

          const decoder = new mxCodec(qochartDoc);
          const model = graph.getModel();

          model.beginUpdate();
          try {
              // Clear existing diagram
              graph.removeCells(graph.getChildCells(graph.getDefaultParent()));
              
              // Load new diagram
              decoder.decode(qochartDoc.documentElement, model);
              graph.refresh();

              // Reattach navigation button listeners after short delay
              setTimeout(() => {
                  const buttons = document.getElementsByClassName('bookmarkgraph-btn');
                  Array.from(buttons).forEach(btn => {
                      const newBtn = btn.cloneNode(true);
                      btn.parentNode.replaceChild(newBtn, btn);
                      
                      newBtn.addEventListener('click', (event) => {
                        event.stopPropagation();
                        const url = event.target.classList[event.target.classList.length - 1];
                        localStorage.setItem('graphbookmark_address', url);
                        open_BookmarkModal();
                      });
                  });
              }, 0);

              if (callbacks.onComplete) callbacks.onComplete();
          } finally {
              model.endUpdate();
          }
      } catch (error) {
          console.error("Error loading diagram:", error);
          if (callbacks.onError) callbacks.onError(error);
      }
  };

  reader.onerror = function(error) {
      console.error("Error reading blob:", error);
      if (callbacks.onError) callbacks.onError(error);
  };

  reader.readAsText(blob);
};

window.syncBookmarkWithNotes = function(callbacks = {}) {
  try {
    const bookmarkAddress = localStorage.getItem('graphbookmark_address');
    if (!bookmarkAddress) {
      console.error("No bookmark address found");
      if (callbacks.onError) callbacks.onError("No bookmark address found");
      return;
    }

    // Get the sync ID from the selected cell's button
    const selectedCells = window.editorUi?.editor?.graph?.getSelectionCells() || [];
    let syncId = null;
    
    // Find the sync ID from the selected cell's content
    for (const cell of selectedCells) {
      const cellValue = cell.value?.toString() || '';
      const match = cellValue.match(/sync_(\d+)/);
      if (match) {
        syncId = match[1];
        break;
      }
    }

    if (!syncId) {
      console.error("No sync ID found in selected cells");
      if (callbacks.onError) callbacks.onError("No sync ID found");
      return;
    }

    // Show sync status
    const syncStatus = document.getElementById('syncStatus');
    if (syncStatus) {
      syncStatus.textContent = 'Syncing...';
    }

    const xhr = new XMLHttpRequest();
    xhr.open('GET', `${getUrlAddressBase()}/get_qnote?filename=${encodeURIComponent(bookmarkAddress)}&sync_id=${syncId}`);
    xhr.setRequestHeader('Content-Type', 'application/json');
    
    xhr.onload = function() {
      if (xhr.status === 200) {
        try {
          const response = JSON.parse(xhr.responseText);
          
          const editorUi = window.editorUi;
          const graph = editorUi?.editor?.graph;
          
          if (!graph || !graph.model) {
            throw new Error("Graph not initialized");
          }

          graph.getModel().beginUpdate();
          try {
            const selectedCells = graph.getSelectionCells();
            if (!selectedCells || selectedCells.length === 0) {
              throw new Error("No cells selected");
            }

            const formattedUrl = encodeURIComponent(bookmarkAddress);
            
            // Create navigation button HTML
            const buttonHtml = `
              <div">
                <button class="bookmarkgraph-btn sync_${syncId} ${formattedUrl}">
                  Go to Qnote Ref.
                </button>
              </div>
            `;

            // Process synced elements from response
            const syncedElements = response.synced_elements || [];
            const elements = syncedElements.map(element => {
              // Reconstruct the HTML element with its attributes
              const attributes = Object.entries(element.attributes)
                .filter(([key]) => key !== 'sync_id') // Exclude sync_id from attributes
                .map(([key, value]) => `${key}="${value}"`)
                .join(' ');
              
              return `<${element.tag_name} ${attributes}>${element.html}</${element.tag_name}>`;
            }).join('');

            // Update selected cells
            selectedCells.forEach(cell => {
              if (cell === graph.model.getRoot()) return;
              
              // Set cell style with HTML enabled and formatting
              const cellStyle = 'html=1;whiteSpace=wrap;overflow=hidden;' +
                              'spacingLeft=2;spacingRight=2;' +
                              'width=490;autosize=1;' +
                              (cell.getStyle() || '');
              
              graph.setCellStyle(cellStyle, [cell]);
              
              // Replace content with button and synced elements
              const newValue = `${buttonHtml}<div style="max-width: 490px;">${elements}</div>`;
              graph.cellLabelChanged(cell, newValue);
              graph.updateCellSize(cell);
            });

            // Reattach click handlers
            setTimeout(() => {
              const buttons = document.getElementsByClassName('bookmarkgraph-btn');
              Array.from(buttons).forEach(btn => {
                const newBtn = btn.cloneNode(true);
                btn.parentNode.replaceChild(newBtn, btn);
                
                newBtn.addEventListener('click', (event) => {
                  event.stopPropagation();
                  const url = event.target.classList[event.target.classList.length - 1];
                  localStorage.setItem('graphbookmark_address', decodeURIComponent(url));
                  open_BookmarkModal();
                });
              });
            }, 0);

            if (syncStatus) {
              syncStatus.textContent = 'Sync completed successfully';
              setTimeout(() => { syncStatus.textContent = ''; }, 3000);
            }

            if (callbacks.onComplete) callbacks.onComplete();
          } finally {
            graph.getModel().endUpdate();
          }
        } catch (error) {
          console.error("Error processing response:", error);
          if (syncStatus) {
            syncStatus.textContent = 'Sync failed: ' + error.message;
          }
          if (callbacks.onError) callbacks.onError(error);
        }
      } else {
        console.error('Error fetching qnote:', xhr.statusText);
        if (syncStatus) {
          syncStatus.textContent = 'Sync failed: ' + xhr.statusText;
        }
        if (callbacks.onError) callbacks.onError(xhr.statusText);
      }
    };

    xhr.onerror = function() {
      console.error('Network error during sync');
      if (syncStatus) {
        syncStatus.textContent = 'Sync failed: Network error';
      }
      if (callbacks.onError) callbacks.onError('Network error');
    };

    xhr.send();

  } catch (error) {
    console.error('Sync error:', error);
    if (callbacks.onError) callbacks.onError(error);
  }
};  

// Function to fetch diagram from server and load it
window.handleClick_forDiagram = function(fullPath, callbacks = {}) {
  const xhr = new XMLHttpRequest();
  xhr.open('GET', `${getUrlAddressBase()}/get_file_content?filename=${encodeURIComponent(fullPath)}`);
  xhr.responseType = 'blob';

  xhr.onload = function() {
      if (xhr.status === 200) {
          const blob = xhr.response;
          // Wrap callbacks to set editor.filename after successful load
          const wrappedCallbacks = Object.assign({}, callbacks, {
              onComplete: function() {
                  // Set the editor filename so Save reuses the full path (no dialog)
                  try {
                      const editorUi = window.editorUi;
                      if (editorUi && editorUi.editor) {
                          editorUi.editor.setFilename(fullPath);
                      }
                      // Also update full_dir_container with the full path so SaveAs dialog
                      // pre-populates with the correct path including filename
                      const fullDirEl = document.getElementById('full_dir_container');
                      if (fullDirEl) fullDirEl.setAttribute('full_dir', fullPath);
                  } catch (e) {
                      console.warn('[handleClick_forDiagram] Could not set filename:', e);
                  }
                  if (callbacks.onComplete) callbacks.onComplete();
              }
          });
          loadDiagramFromBlob(blob, wrappedCallbacks);
      } else {
          console.error('Error fetching diagram:', xhr.statusText);
          if (callbacks.onError) callbacks.onError(xhr.statusText);
          if (callbacks.onComplete) callbacks.onComplete();
      }
  };

  xhr.onerror = function() {
      console.error('Network error:', xhr.statusText);
      if (callbacks.onError) callbacks.onError(xhr.statusText);
      if (callbacks.onComplete) callbacks.onComplete();
  };

  xhr.send();
};

// Add keyboard shortcut (Ctrl+O or Cmd+O)
document.addEventListener('keydown', function(event) {
    if ((event.ctrlKey || event.metaKey) && event.key === 'o') {
        event.preventDefault(); // Prevent browser's open dialog
        window.uploadDiagram();
    }
});