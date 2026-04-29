window.selectAllCells = function() {
    try {
      // Access the graph via EditorUi
      const editorUi = window.editorUi;
      const graph = editorUi?.editor?.graph;
  
      if (graph && graph.model) {
        const root = graph.model.getRoot();
        const allCells = graph.model.getDescendants(root);
        const selectableCells = allCells.filter(cell => cell !== root);
        
        graph.setSelectionCells(selectableCells);
        console.log("Selected cells:", selectableCells);
        console.log("Selected cells length:", selectableCells.length);
      } else {
        console.error("Graph not initialized via EditorUi");
      }
    } catch (error) {
      console.error("Selection failed:", error);
    }
  };

  window.appendHtmlToAllCells = function() {
    try {
      const editorUi = window.editorUi;
      const graph = editorUi?.editor?.graph;
  
      if (graph && graph.model) {
        graph.getModel().beginUpdate();
        try {
          const root = graph.model.getRoot();
          const allCells = graph.model.getDescendants(root);
          const htmlContent = `
            <div>
              <ul>
                <li>Test 1</li>
                <li>Test 2</li>
                <li>Test 3</li>
              </ul>
              <div>This is a test</div>
            </div>
          `;
  
          allCells.forEach(cell => {
            if (cell !== root) {
              // Enable HTML rendering for the cell if not already enabled
              let style = cell.getStyle() || '';
              if (!style.includes('html=1')) {
                const newStyle = style ? `${style};html=1` : 'html=1';
                graph.setCellStyle(newStyle, [cell]);
              }
  
              // Get current value and append HTML
              const currentValue = graph.convertValueToString(cell) || '';
              const newValue = `${currentValue}${htmlContent}`;
  
              // Update cell content using mxGraph's proper method
              graph.cellLabelChanged(cell, newValue);
              
              // Resize cell to fit new content
              graph.updateCellSize(cell);
            }
          });
  
          graph.refresh();
        } finally {
          graph.getModel().endUpdate();
        }
      } else {
        console.error("Graph not initialized");
      }
    } catch (error) {
      console.error("HTML append failed:", error);
    }
  };

  window.initializeBookmarkButtons = function() {
    // Use capture phase to ensure we catch the event before any SVG handlers
    document.body.addEventListener('click', function(event) {
        const button = event.target.closest('.bookmarkgraph-btn');
        
        if (button) {
            // Extra protection against SVG/foreignObject event propagation issues
            event.stopImmediatePropagation();
            event.preventDefault();

            // Add visual feedback since pointer-events might interfere
            button.style.boxShadow = '0 0 5px rgba(0,0,0,0.3)';
            setTimeout(() => button.style.boxShadow = '', 100);

            // Get URL from last class name
            const url = button.classList[button.classList.length - 1];
            localStorage.setItem('graphbookmark_address', decodeURIComponent(url));
            localStorage.setItem('the_selected_sync_id', button.classList[button.classList.length - 2]);
            open_BookmarkModal(button); // Pass the button element
            
            // Uncomment if you need to post messages
            // window.parent.postMessage({ type: 'updateUrl', url: url }, '*');
        }
    }, { capture: true }); // Use capture phase for SVG elements

    // Add hover effects through JavaScript to ensure they work
    document.body.addEventListener('mouseover', function(event) {
        const button = event.target.closest('.bookmarkgraph-btn');
        if (button) {
            button.style.transform = 'scale(1.05)';
            button.style.transition = 'transform 0.1s';
        }
    });

    document.body.addEventListener('mouseout', function(event) {
        const button = event.target.closest('.bookmarkgraph-btn');
        if (button) {
            button.style.transform = 'scale(1)';
        }
    });
};


  window.initializeBookmarkButtons();


  window.appendHtmlToSelectedCells = function() {
    try {
        const editorUi = window.editorUi;
        const graph = editorUi?.editor?.graph;

        if (graph && graph.model) {
            graph.getModel().beginUpdate();
            try {
                const selectedCells = graph.getSelectionCells();
                const highlights = JSON.parse(localStorage.getItem('highlights') || '[]');
                
                if (highlights.length === 0) {
                    console.error('No highlights found in localStorage');
                    return;
                }

                const latestHighlight = highlights[0].children.map(child => ({
                    tagName: child.tagName,
                    class: child.class,
                    innerHTML: child.innerHTML,
                    sync_id: child.sync_id,
                    full_dir: child.full_dir,
                    style: child.style || null,
                    attributes: child.attributes || [], // Ensure attributes exists
                    index: child.index
                }));

                // Add numberIndex to each item
                latestHighlight.forEach((item, index) => {
                    item.numberIndex = index + 1;
                });

                // Convert latestHighlight array to HTML content
                const htmlContent = latestHighlight
                    .sort((a, b) => a.numberIndex - b.numberIndex)
                    .map(item => {
                        // Handle all attributes including style
                        const attributesArray = Array.isArray(item.attributes) ? item.attributes : [];
                        const attributes = attributesArray
                            .filter(attr => attr && attr.name && attr.value) // Ensure valid attributes
                            .map(attr => `${attr.name}="${attr.value}"`)
                            .join(' ');

                        // Add style attribute if it exists and isn't already included
                        const styleAttr = item.style ? ` style="${item.style}"` : '';
                        const allAttributes = attributes + styleAttr;

                        if (item.tagName === 'IMG') {
                            // For IMG tags, use self-closing tag with all attributes
                            return `<${item.tagName} ${allAttributes}>`;
                        } else {
                            // For other tags, use opening and closing tags
                            return `<${item.tagName} ${allAttributes}>${item.innerHTML}</${item.tagName}>`;
                        }
                    }).join('\n');

                const fullDir = latestHighlight[0].full_dir;
                const timestamp = latestHighlight[0].sync_id;
                
                // Format the URL as relative path
                const formattedUrl = encodeURIComponent(fullDir);
                
                // Add navigation button with sync_id class
                const buttonHtml = `
                    <div style="margin-top: 2px;">
                        <button class="bookmarkgraph-btn sync_${timestamp} ${formattedUrl}">Go to Qnote Ref.</button>
                    </div>
                `;

                selectedCells.forEach(cell => {
                    if (cell === graph.model.getRoot()) return;
                    
                    const cellStyle = 'html=1;whiteSpace=wrap;overflow=hidden;' +
                                    'spacingLeft=2;spacingRight=2;' +
                                    'width=490;autosize=1;' +
                                    (cell.getStyle() || '');
                    
                    graph.setCellStyle(cellStyle, [cell]);
                    
                    const currentValue = graph.convertValueToString(cell) || '';
                    const newValue = `${currentValue}${buttonHtml}<div style="max-width: 490px;">${htmlContent}</div>`;
                    
                    graph.cellLabelChanged(cell, newValue);
                    graph.updateCellSize(cell);
                });

                graph.refresh();
            } finally {
                graph.getModel().endUpdate();
            }
        } else {
            console.error("Graph not initialized");
        }
    } catch (error) {
        console.error("HTML append failed:", error);
        console.log("Error details:", error.stack);
    }
};

window.open_BookmarkModal = function(button) {
    // Create modal container
    const modal = document.createElement('div');
    modal.id = 'bookmarkModal';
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
        width: 400px;
        max-width: 90%;
        font-family: Arial, sans-serif;
    `;

    // Extract sync_id and Note File from button classList
    const classList = Array.from(button.classList);
    const syncIdClass = classList.find(cls => cls.startsWith('sync_'));
    const noteFileClass = classList[classList.length - 1]; // Last class is the note file URL

    const sync_id = syncIdClass ? syncIdClass.replace('sync_', '') : 'N/A';
    const note_file = decodeURIComponent(noteFileClass || 'N/A');

    modal.innerHTML = `
        <div style="padding: 20px;">
            <h2 style="margin-top: 0; color: #333;">QOQORO Notes Bookmark</h2>
            <p style="color: #666;">Sync_id : ${sync_id}</p>
            <p style="color: #666;">Note File : ${note_file}</p>
            <div id="syncStatus" style="margin: 10px 0; min-height: 20px;"></div>
            <div style="margin-top: 20px; display: flex; gap: 10px; justify-content: flex-end;">
                <button style="padding: 8px 16px; background: #6c757d; color: white; border: none; border-radius: 4px; cursor: pointer;" onclick="updateUrl_andGoto_Bookmark('/index.html#fetchqnote=${encodeURIComponent(note_file)}')">
                    Go to Bookmark
                </button>
                <button style="padding: 8px 16px; background: #007bff; color: white; border: none; border-radius: 4px; cursor: pointer;" onclick="syncBookmarkWithNotes({
                          onComplete: () => {
                            // Optional: Add any post-sync actions
                          },
                          onError: (err) => {
                            console.error('Sync error:', err);
                          }
                        })">
                    Sync this with References in Notes
                </button>
            </div>
            <button style="position: absolute; top: 10px; right: 10px; background: none; border: none; font-size: 20px; cursor: pointer; color: #aaa;" onclick="document.body.removeChild(document.getElementById('bookmarkModal'));">
                &times;
            </button>
        </div>
    `;

    document.body.appendChild(modal);
};

// Placeholder for updateUrl_andGoto_Bookmark and syncBookmarkWithNotes
// These functions would typically be defined elsewhere in the application
window.updateUrl_andGoto_Bookmark = function(url) {
    console.log('Navigating to:', url);
    window.parent.postMessage({
                  type: 'updateUrl',
                  url: url
                }, '*');
    // window.location.href = url; // Uncomment to enable actual navigation
};

window.syncBookmarkWithNotes = function(options) {
    console.log('Syncing bookmark with notes...');
    // Simulate a sync operation
    const syncStatusDiv = document.getElementById('syncStatus');
    if (syncStatusDiv) {
        syncStatusDiv.innerText = 'Syncing...';
        syncStatusDiv.style.color = '#007bff';
    }

    setTimeout(() => {
        const success = Math.random() > 0.5; // Simulate success or failure
        if (success) {
            if (syncStatusDiv) {
                syncStatusDiv.innerText = 'Sync complete!';
                syncStatusDiv.style.color = 'green';
            }
            options.onComplete();
        } else {
            const error = new Error('Sync failed: Network error');
            if (syncStatusDiv) {
                syncStatusDiv.innerText = 'Sync failed!';
                syncStatusDiv.style.color = 'red';
            }
            options.onError(error);
        }
    }, 1500);
};
