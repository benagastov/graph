/**
 * Main window function to append a new cell to a specific parent cell
 */
window.appendCellToParent = function(parentId, cellSpecs) {
  try {
    const editorUi = window.editorUi;
    const graph = editorUi?.editor?.graph;

    if (graph && graph.model) {
      if (parentId && cellSpecs) {
        // Direct append with specifications
        const parentCell = graph.model.getCell(parentId);
        
        if (parentCell) {
          appendNewCell(parentCell, cellSpecs, graph);
        } else {
          alert(`No parent cell found with ID: "${parentId}"`);
          console.log(`Parent cell with ID "${parentId}" not found in the graph.`);
        }
      } else {
        // Open modal for interactive cell creation
        openAppendCellModal(graph);
      }
    } else {
      console.error("Graph not initialized via EditorUi");
    }
  } catch (error) {
    console.error("Cell append failed:", error);
  }
};

/**
 * Opens a modal dialog for interactive cell creation
 * @param {mxGraph} graph The graph instance
 */
window.openAppendCellModal = function(graph) {
    // Create modal container
    const modal = document.createElement('div');
    modal.id = 'appendCellModal';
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
        width: 600px;
        max-width: 95%;
        max-height: 90%;
        overflow-y: auto;
        font-family: Arial, sans-serif;
    `;

    modal.innerHTML = `
        <div style="padding: 20px;">
            <h2 style="margin-top: 0; color: #333;">Append Cell to Parent</h2>
            <p style="color: #666; margin-bottom: 15px;">Create a new cell and append it to a parent cell:</p>
            
            <div style="margin-bottom: 15px;">
                <label style="display: block; margin-bottom: 5px; font-weight: bold;">Parent Cell ID:</label>
                <input type="text" id="parentCellId" placeholder="Enter parent cell ID" style="width: 100%; padding: 8px; box-sizing: border-box;">
            </div>

            <div style="margin-bottom: 15px;">
                <label style="display: block; margin-bottom: 5px; font-weight: bold;">New Cell ID:</label>
                <input type="text" id="newCellId" placeholder="Enter new cell ID (optional)" style="width: 100%; padding: 8px; box-sizing: border-box;">
            </div>

            <div style="margin-bottom: 15px;">
                <label style="display: block; margin-bottom: 5px; font-weight: bold;">Cell Value/Text:</label>
                <input type="text" id="cellValue" placeholder="Enter cell text/value" style="width: 100%; padding: 8px; box-sizing: border-box;">
            </div>

            <div style="margin-bottom: 15px;">
                <label style="display: block; margin-bottom: 5px; font-weight: bold;">Cell Type:</label>
                <select id="cellType" style="width: 100%; padding: 8px; box-sizing: border-box;">
                    <option value="vertex">Vertex (Rectangle/Shape)</option>
                    <option value="edge">Edge (Connection)</option>
                </select>
            </div>

            <div style="margin-bottom: 15px;">
                <label style="display: block; margin-bottom: 5px; font-weight: bold;">Position & Size:</label>
                <div style="display: grid; grid-template-columns: 1fr 1fr 1fr 1fr; gap: 10px;">
                    <div>
                        <label style="font-size: 12px;">X:</label>
                        <input type="number" id="cellX" value="0" style="width: 100%; padding: 4px;">
                    </div>
                    <div>
                        <label style="font-size: 12px;">Y:</label>
                        <input type="number" id="cellY" value="26" style="width: 100%; padding: 4px;">
                    </div>
                    <div>
                        <label style="font-size: 12px;">Width:</label>
                        <input type="number" id="cellWidth" value="160" style="width: 100%; padding: 4px;">
                    </div>
                    <div>
                        <label style="font-size: 12px;">Height:</label>
                        <input type="number" id="cellHeight" value="26" style="width: 100%; padding: 4px;">
                    </div>
                </div>
            </div>

            <div style="margin-bottom: 15px;">
                <label style="display: block; margin-bottom: 5px; font-weight: bold;">Style:</label>
                <select id="stylePreset" style="width: 100%; padding: 8px; box-sizing: border-box; margin-bottom: 5px;">
                    <option value="custom">Custom Style</option>
                    <option value="field">Field Style (like your example)</option>
                    <option value="swimlane">Swimlane Container</option>
                    <option value="basic">Basic Rectangle</option>
                    <option value="rounded">Rounded Rectangle</option>
                    <option value="ellipse">Ellipse</option>
                </select>
                <textarea id="cellStyle" placeholder="Enter custom style or use preset above" 
                    style="width: 100%; padding: 8px; box-sizing: border-box; height: 60px; font-family: monospace; font-size: 12px;">text;strokeColor=none;fillColor=none;align=left;verticalAlign=top;spacingLeft=4;spacingRight=4;overflow=hidden;rotatable=0;points=[[0,0.5],[1,0.5]];portConstraint=eastwest;</textarea>
            </div>

            <div style="margin-bottom: 15px;">
                <label style="display: flex; align-items: center; gap: 8px;">
                    <input type="checkbox" id="autoPosition" checked>
                    Auto-position below existing children
                </label>
            </div>

            <div id="appendCellStatus" style="margin: 10px 0; min-height: 20px; font-size: 14px;"></div>
            
            <div style="margin-top: 20px; display: flex; gap: 10px; justify-content: flex-end;">
                <button id="cancelAppendBtn" style="padding: 8px 16px; background: #6c757d; color: white; border: none; border-radius: 4px; cursor: pointer;">
                    Cancel
                </button>
                <button id="previewCellBtn" style="padding: 8px 16px; background: #17a2b8; color: white; border: none; border-radius: 4px; cursor: pointer;">
                    Preview
                </button>
                <button id="appendCellBtn" style="padding: 8px 16px; background: #28a745; color: white; border: none; border-radius: 4px; cursor: pointer;">
                    Append Cell
                </button>
            </div>
            
            <button id="closeAppendModalBtn" style="position: absolute; top: 10px; right: 10px; background: none; border: none; font-size: 20px; cursor: pointer; color: #aaa;">
                &times;
            </button>
        </div>
    `;

    document.body.appendChild(modal);

    // Get references to modal elements
    const parentCellId = document.getElementById('parentCellId');
    const newCellId = document.getElementById('newCellId');
    const cellValue = document.getElementById('cellValue');
    const cellType = document.getElementById('cellType');
    const cellX = document.getElementById('cellX');
    const cellY = document.getElementById('cellY');
    const cellWidth = document.getElementById('cellWidth');
    const cellHeight = document.getElementById('cellHeight');
    const stylePreset = document.getElementById('stylePreset');
    const cellStyle = document.getElementById('cellStyle');
    const autoPosition = document.getElementById('autoPosition');
    const appendCellStatus = document.getElementById('appendCellStatus');
    const appendCellBtn = document.getElementById('appendCellBtn');
    const previewCellBtn = document.getElementById('previewCellBtn');
    const cancelAppendBtn = document.getElementById('cancelAppendBtn');
    const closeAppendModalBtn = document.getElementById('closeAppendModalBtn');

    // Style presets
    const stylePresets = {
        field: 'text;strokeColor=none;fillColor=none;align=left;verticalAlign=top;spacingLeft=4;spacingRight=4;overflow=hidden;rotatable=0;points=[[0,0.5],[1,0.5]];portConstraint=eastwest;',
        swimlane: 'swimlane;fontStyle=1;align=center;verticalAlign=top;childLayout=stackLayout;horizontal=1;startSize=26;horizontalStack=0;resizeParent=1;resizeParentMax=0;resizeLast=0;collapsible=1;marginBottom=0;',
        basic: 'rounded=0;whiteSpace=wrap;html=1;',
        rounded: 'rounded=1;whiteSpace=wrap;html=1;',
        ellipse: 'ellipse;whiteSpace=wrap;html=1;'
    };

    // Handle style preset change
    stylePreset.addEventListener('change', function() {
        if (stylePresets[stylePreset.value]) {
            cellStyle.value = stylePresets[stylePreset.value];
        }
    });

    // Close modal function
    const closeModal = () => {
        if (document.body.contains(modal)) {
            document.body.removeChild(modal);
        }
    };

    // Handle cancel button click
    cancelAppendBtn.addEventListener('click', closeModal);

    // Handle close button click
    closeAppendModalBtn.addEventListener('click', closeModal);

    // Handle preview button click
    previewCellBtn.addEventListener('click', function() {
        const specs = gatherCellSpecs();
        if (specs) {
            displayPreview(specs);
        }
    });

    // Handle append button click
    appendCellBtn.addEventListener('click', function() {
        const specs = gatherCellSpecs();
        if (specs) {
            const parentCell = graph.model.getCell(specs.parentId);
            if (parentCell) {
                const success = appendNewCell(parentCell, specs, graph);
                if (success) {
                    appendCellStatus.textContent = `Successfully appended cell "${specs.id || 'auto-generated'}" to parent "${specs.parentId}"`;
                    appendCellStatus.style.color = '#28a745';
                    setTimeout(closeModal, 2000);
                }
            } else {
                appendCellStatus.textContent = `Parent cell "${specs.parentId}" not found`;
                appendCellStatus.style.color = '#dc3545';
            }
        }
    });

    // Gather cell specifications from form
    function gatherCellSpecs() {
        const parentId = parentCellId.value.trim();
        
        if (!parentId) {
            appendCellStatus.textContent = 'Please enter a parent cell ID';
            appendCellStatus.style.color = '#dc3545';
            return null;
        }

        const specs = {
            parentId: parentId,
            id: newCellId.value.trim() || null,
            value: cellValue.value.trim() || '',
            type: cellType.value,
            x: parseInt(cellX.value) || 0,
            y: parseInt(cellY.value) || 0,
            width: parseInt(cellWidth.value) || 160,
            height: parseInt(cellHeight.value) || 26,
            style: cellStyle.value.trim() || '',
            autoPosition: autoPosition.checked
        };

        return specs;
    }

    // Display preview of cell specifications
    function displayPreview(specs) {
        const preview = `
            Parent ID: ${specs.parentId}
            New Cell ID: ${specs.id || 'auto-generated'}
            Value: "${specs.value}"
            Type: ${specs.type}
            Position: (${specs.x}, ${specs.y})
            Size: ${specs.width} x ${specs.height}
            Auto-position: ${specs.autoPosition}
            Style: ${specs.style}
        `;
        
        appendCellStatus.innerHTML = `<pre style="font-size: 12px; background: #f8f9fa; padding: 10px; border-radius: 4px; margin: 0;">${preview}</pre>`;
        appendCellStatus.style.color = '#333';
    }

    // Focus on parent ID input
    parentCellId.focus();
};

/**
 * Appends a new cell to the specified parent cell
 * @param {mxCell} parentCell The parent cell to append to
 * @param {Object} specs Cell specifications
 * @param {mxGraph} graph The graph instance
 * @returns {boolean} Success status
 */
function appendNewCell(parentCell, specs, graph) {
    try {
        const model = graph.getModel();

        // Calculate position if auto-positioning is enabled
        let finalX = specs.x;
        let finalY = specs.y;

        if (specs.autoPosition) {
            const position = calculateAutoPosition(parentCell, specs, model);
            finalX = position.x;
            finalY = position.y;
        }

        model.beginUpdate();
        try {
            let newCell;

            if (specs.type === 'vertex') {
                // Create a new vertex
                newCell = new mxCell(specs.value, new mxGeometry(finalX, finalY, specs.width, specs.height), specs.style);
                newCell.setVertex(true);
                newCell.setConnectable(true);

                // Set custom ID if provided
                if (specs.id) {
                    // Check if ID already exists
                    if (model.getCell(specs.id)) {
                        console.warn(`Cell with ID "${specs.id}" already exists. Auto-generating new ID.`);
                    } else {
                        newCell.setId(specs.id);
                    }
                }

                // Add the cell to the parent
                model.add(parentCell, newCell);

            } else if (specs.type === 'edge') {
                // For edges, we need source and target (simplified for now)
                newCell = new mxCell(specs.value, new mxGeometry(), specs.style);
                newCell.setEdge(true);

                if (specs.id) {
                    if (!model.getCell(specs.id)) {
                        newCell.setId(specs.id);
                    }
                }

                // Add the edge to the model (without specific terminals for now)
                model.add(parentCell, newCell);
            }

            console.log(`Successfully appended ${specs.type} "${newCell.getId()}" to parent "${parentCell.getId()}"`);
            console.log('New cell details:', {
                id: newCell.getId(),
                value: newCell.getValue(),
                style: newCell.getStyle(),
                geometry: newCell.getGeometry()
            });

            return true;

        } finally {
            model.endUpdate();
        }

    } catch (error) {
        console.error('Error appending cell:', error);
        alert(`Error appending cell: ${error.message}`);
        return false;
    }
}

/**
 * Calculates auto-position for new cell based on existing children
 * @param {mxCell} parentCell The parent cell
 * @param {Object} specs Cell specifications
 * @param {mxGraphModel} model The graph model
 * @returns {Object} Position object with x and y coordinates
 */
function calculateAutoPosition(parentCell, specs, model) {
    const childCount = model.getChildCount(parentCell);
    let maxY = 0;

    // Find the bottom-most child to position the new cell below it
    for (let i = 0; i < childCount; i++) {
        const child = model.getChildAt(parentCell, i);
        const geometry = child.getGeometry();

        if (geometry) {
            const childBottom = geometry.y + geometry.height;
            maxY = Math.max(maxY, childBottom);
        }
    }

    // Position the new cell below existing children
    return {
        x: specs.x, // Keep the specified X position
        y: maxY > 0 ? maxY : specs.y // Position below existing children or use specified Y
    };
}

/**
 * Quick append function for programmatic use
 * @param {string} parentId Parent cell ID
 * @param {Object} specs Cell specifications
 * @returns {boolean} Success status
 */
window.quickAppendCell = function(parentId, specs) {
    const editorUi = window.editorUi;
    const graph = editorUi?.editor?.graph;

    if (!graph || !graph.model) {
        console.error("Graph not initialized");
        return false;
    }

    const parentCell = graph.model.getCell(parentId);
    if (!parentCell) {
        console.error(`Parent cell "${parentId}" not found`);
        return false;
    }

    // Set default specifications
    const defaultSpecs = {
        id: null,
        value: '',
        type: 'vertex',
        x: 0,
        y: 26,
        width: 160,
        height: 26,
        style: 'text;strokeColor=none;fillColor=none;align=left;verticalAlign=top;spacingLeft=4;spacingRight=4;overflow=hidden;rotatable=0;points=[[0,0.5],[1,0.5]];portConstraint=eastwest;',
        autoPosition: true
    };

    const finalSpecs = { ...defaultSpecs, ...specs };
    return appendNewCell(parentCell, finalSpecs, graph);
};

// --- Example Usage ---
// Interactive modal:
// window.appendCellToParent();

// Direct append with specifications:
// window.appendCellToParent('parent-id', {
//     id: 'new-cell-id',
//     value: '+ field: type',
//     type: 'vertex',
//     x: 0,
//     y: 26,
//     width: 160,
//     height: 26,
//     style: 'text;strokeColor=none;fillColor=none;align=left;verticalAlign=top;spacingLeft=4;spacingRight=4;overflow=hidden;rotatable=0;points=[[0,0.5],[1,0.5]];portConstraint=eastwest;',
//     autoPosition: true
// });

// Quick append with minimal specs:
// window.quickAppendCell('parent-id', {
//     value: '+ new field: string',
//     id: 'field-1'
// });

// --- Todo List Functionality ---
window.todoListItemCounter = 0;

/**
 * Creates a complete todo list item with a checkbox and a text label.
 * Appends it to the specified parent cell.
 * @param {string} parentId The ID of the parent cell to append the todo item to.
 * @param {string} taskText The text for the todo item.
 * @param {object} options Optional parameters for positioning and initial state.
 *                 options.x {number} X-coordinate for the task item container.
 *                 options.y {number} Y-coordinate for the task item container.
 *                 options.isChecked {boolean} Initial checked state of the checkbox.
 * @returns {string|null} The ID of the created task item container, or null on failure.
 */
window.createTodoListItem = function(parentId, taskText, options = {}) {
    const editorUi = window.editorUi;
    const graph = editorUi?.editor?.graph;

    if (!graph || !graph.model) {
        console.error("Graph not initialized for createTodoListItem");
        return null;
    }

    const parentCell = graph.model.getCell(parentId);
    if (!parentCell) {
        console.error(`Parent cell "${parentId}" not found for createTodoListItem`);
        return null;
    }

    window.todoListItemCounter++;
    const uniquePrefix = `todoItem_${Date.now()}_${window.todoListItemCounter}`;

    const containerId = `${uniquePrefix}_container`;
    const checkboxId = `${uniquePrefix}_checkbox`;
    const labelId = `${uniquePrefix}_label`;

    const containerX = options.x !== undefined ? options.x : 0;
    const containerY = options.y !== undefined ? options.y : 0; // Will be auto-adjusted if parent has stack layout
    const containerWidth = 175; // Adjusted to fit checkbox and text
    const containerHeight = 25;

    const checkboxSize = 15;
    const labelXOffset = checkboxSize + 5; // Space between checkbox and label
    const labelWidth = containerWidth - labelXOffset;

    // 1. Create the main container for the todo item
    const containerSpecs = {
        id: containerId,
        value: '', // Container has no visible text itself
        type: 'vertex',
        x: containerX,
        y: containerY,
        width: containerWidth,
        height: containerHeight,
        style: 'rounded=0;whiteSpace=wrap;html=1;fillColor=none;strokeColor=none;', // Make container invisible or styled as needed
        autoPosition: false // Control position precisely or let parent layout handle it
    };
    
    let success = window.quickAppendCell(parentId, containerSpecs);
    if (!success) {
        console.error(`Failed to create todo item container for "${taskText}"`);
        return null;
    }

    // 2. Create the checkbox (as a small square or ellipse)
    const checkboxStyle = options.isChecked 
        ? 'ellipse;html=1;shape=ellipse;strokeColor=#000000;fillColor=#4CAF50;' // Checked: Green fill
        : 'ellipse;html=1;shape=ellipse;strokeColor=#000000;fillColor=#FFFFFF;'; // Unchecked: White fill

    const checkboxSpecs = {
        id: checkboxId,
        value: '',
        type: 'vertex',
        x: 0, // Relative to container
        y: (containerHeight - checkboxSize) / 2, // Center vertically in container
        width: checkboxSize,
        height: checkboxSize,
        style: checkboxStyle,
        autoPosition: false
    };
    success = window.quickAppendCell(containerId, checkboxSpecs);
    if (!success) {
        console.error(`Failed to create checkbox for todo item "${taskText}"`);
        // Optionally, attempt to remove the container if checkbox fails
        return containerId; // Or null, depending on desired error handling
    }

    // 3. Create the text label
    const labelSpecs = {
        id: labelId,
        value: taskText,
        type: 'vertex',
        x: labelXOffset, // Positioned to the right of the checkbox
        y: (containerHeight - 20) / 2, // Assuming text height of 20, center it
        width: labelWidth,
        height: 20,
        style: 'text;html=1;strokeColor=none;fillColor=none;align=left;verticalAlign=middle;whiteSpace=wrap;rounded=0;',
        autoPosition: false
    };
    success = window.quickAppendCell(containerId, labelSpecs);
    if (!success) {
        console.error(`Failed to create label for todo item "${taskText}"`);
        // Optionally, attempt to remove container and checkbox if label fails
        return containerId; // Or null
    }

    console.log(`Successfully created todo item: "${taskText}" with container ID: ${containerId}`);
    return containerId; // Return the ID of the main container
};

// --- Example Usage for createTodoListItem ---
// Ensure you have a parent cell created, e.g., a swimlane or a large rectangle.
// Let's assume a parent cell with ID 'todoListParentContainer' exists.
//
// To use it:
// setTimeout(() => { // Use setTimeout to ensure graph is ready if calling on load
//     const parentForTodos = 'someExistingParentCellId'; // Replace with an actual parent ID in your graph
// 
//     // First, ensure 'someExistingParentCellId' exists or create it:
//     // window.appendCellToParent(null, { id: parentForTodos, value: 'My Todo List', type: 'vertex', x: 50, y: 50, width: 200, height: 300, style: 'swimlane;fontStyle=1;startSize=30;' });
// 
//     if (window.editorUi.editor.graph.model.getCell(parentForTodos)) {
//          window.createTodoListItem(parentForTodos, 'Buy groceries', { x: 10, y: 10, isChecked: false });
//          window.createTodoListItem(parentForTodos, 'Finish report', { x: 10, y: 40, isChecked: true });
//          window.createTodoListItem(parentForTodos, 'Call John', { x: 10, y: 70 }); 
//     } else {
//          console.error('Parent cell for todos not found. Please create it first.');
//     }
// }, 2000);
