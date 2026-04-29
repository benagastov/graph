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
            open_BookmarkModal();
            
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
  
          const latestHighlight = highlights[highlights.length - 1];
          const fullDir = latestHighlight.full_dir;
          const timestamp = latestHighlight.timestamp; // Get the timestamp
          
          // Format the URL as relative path
          const formattedUrl = encodeURIComponent(fullDir);
          
          // Add navigation button with sync_id class
          const buttonHtml = `
            <div style="margin-top: 2px;">
              <button class="bookmarkgraph-btn sync_${timestamp} ${formattedUrl}">Go to Qnote Ref.</button>
            </div>
          `;
          
          const sortedChildren = latestHighlight.children.sort((a, b) => a.index - b.index);
  
          // Separate processing for images and other elements
          const imgChildren = [];
          const otherChildren = [];
          
          sortedChildren.forEach(child => {
            if (child.tagName === 'img') {
              imgChildren.push(child);
            } else {
              otherChildren.push(child);
            }
          });
  
          // Process images as mxGraph cells
          imgChildren.forEach(child => {
            const attributes = child.attributes.reduce((acc, attr) => {
              acc[attr.name] = attr.value;
              return acc;
            }, {});
  
            // Extract dimensions from attributes or style
            const getSize = (attrName, styleProp) => {
              if (attributes[attrName]) return parseFloat(attributes[attrName]);
              const styleMatch = attributes.style?.match(new RegExp(`${styleProp}:\\s*([\\d.]+)px`));
              return styleMatch ? parseFloat(styleMatch[1]) : 100; // Default size
            };
  
            const width = getSize('width', 'width');
            const height = getSize('height', 'height');
            const src = attributes.src || attributes['xlink:href'];
  
            // Get parent cell position for placement
            const parentCell = graph.getDefaultParent();
            const parentState = graph.view.getState(parentCell);
            const x = parentState?.x || 0;
            const y = parentState?.y || 0;
  
            // Create image cell
            const style = `shape=image;image=${src};resizable=1;`;
            graph.insertVertex(parentCell, null, '', x, y, width, height, style);
          });
  
          // Process other HTML elements
          const htmlContent = otherChildren.map(child => {
            const syncId = `sync_${Date.now()}`;
            const existingClasses = child.attributes.find(attr => attr.name === 'class')?.value || '';
            const newClassValue = `${syncId} ${existingClasses}`.trim();
            const filteredAttrs = child.attributes
              .filter(attr => attr.name !== 'class')
              .map(attr => `${attr.name}="${attr.value.replace(/"/g, '&quot;')}"`);
            const allAttrs = [`class="${newClassValue}"`, ...filteredAttrs].join(' ');
            
            return `<${child.tagName} ${allAttrs}>${child.innerHTML}</${child.tagName}>`;
          }).join('');
  
          // Update the HTML content assembly to include the button
          selectedCells.forEach(cell => {
            if (cell === graph.model.getRoot()) return;
            
            // Set cell style with HTML enabled, spacing, and max width
            const cellStyle = 'html=1;whiteSpace=wrap;overflow=hidden;' +
                            'spacingLeft=2;spacingRight=2;' +
                            'width=490;autosize=1;' +
                            (cell.getStyle() || '');
            
            graph.setCellStyle(cellStyle, [cell]);
            
            // Add button first, then the rest of the content
            const currentValue = graph.convertValueToString(cell) || '';
            const newValue = `${currentValue}${buttonHtml}<div style="max-width: 490px;">${htmlContent}</div>`;
            
            graph.cellLabelChanged(cell, newValue);
            graph.updateCellSize(cell);
          });
  
          // Update click event listener to communicate with parent window
          // setTimeout(() => {
          //   const buttons = document.getElementsByClassName('bookmarkgraph-btn');
          //   Array.from(buttons).forEach(btn => {
          //     btn.addEventListener('click', (event) => {
          //       event.stopPropagation();
          //       const url = event.target.classList[event.target.classList.length - 1];
          //       localStorage.setItem('graphbookmark_address', url);
          //       open_BookmarkModal();
          //       // Send message to parent window
          //       // window.parent.postMessage({
          //       //   type: 'updateUrl',
          //       //   url: url
          //       // }, '*');
          //     });
          //   });
          // }, 0);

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

