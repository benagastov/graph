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

  window.appendHtmlToSelectedCells = function() {
    try {
      const editorUi = window.editorUi;
      const graph = editorUi?.editor?.graph;
  
      if (graph && graph.model) {
        graph.getModel().beginUpdate();
        try {
          const selectedCells = graph.getSelectionCells();
          
          const htmlContent = `
            <div style="margin-top: 2px;">
              <ul style="list-style-type: none; padding: 0;">
                <li><button class="nav-btn https://www.youtube.com" style="margin: 2px; padding: 4px 8px; cursor: pointer;">Go to YouTube</button></li>
                <li><button class="nav-btn https://www.google.com" style="margin: 2px; padding: 4px 8px; cursor: pointer;">Go to Google</button></li>
              </ul>
            </div>
          `;
  
          selectedCells.forEach(cell => {
            if (cell === graph.model.getRoot()) return;
            graph.setCellStyle('html=1;' + (cell.getStyle() || ''), [cell]);
            const currentValue = graph.convertValueToString(cell) || '';
            const newValue = `${currentValue}${htmlContent}`;
            graph.cellLabelChanged(cell, newValue);
            graph.updateCellSize(cell);
          });
  
          setTimeout(() => {
            const buttons = document.getElementsByClassName('nav-btn');
            Array.from(buttons).forEach(btn => {
              btn.addEventListener('click', (event) => {
                event.stopPropagation();
                const url = event.target.classList[event.target.classList.length - 1];
                window.open(url, '_blank');
              });
            });
          }, 0);
  
          graph.refresh();
        } finally {
          graph.getModel().endUpdate();
        }
      }
    } catch (error) {
      console.error("HTML append failed:", error);
    }
  };