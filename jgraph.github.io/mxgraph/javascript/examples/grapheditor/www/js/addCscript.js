// Function to initialize cscript execution
function initializeCscriptExecution(editorUi) {
    var graph = editorUi.editor.graph;


    // Add a click listener to the graph
    graph.addListener(mxEvent.CLICK, function(sender, evt) {
        // Check if it's a right-click (button code 2)
        var me = evt.getProperty('event'); // Get the DOM event
        if (me.button === 2) {
            return; // Do nothing on right-click
        }

        var cell = evt.getProperty('cell'); // Get the cell that was clicked
        var model = graph.getModel();
        var cellValue = model.getValue(cell);

        if (cellValue && typeof cellValue === 'object' && cellValue.hasAttribute && cellValue.hasAttribute('cscriptId')) {
            var cscriptId = cellValue.getAttribute('cscriptId');
            var cscriptElement = document.getElementById(cscriptId);

            if (cscriptElement) {
                try {
                    // console.log('Executing cscript:', cscriptElement.textContent);
                    eval(cscriptElement.textContent);
                } catch (e) {
                    console.error('Error executing cscript:', e);
                }
            }
        }
    });

    // Add mouseover and mouseout listeners to change cursor
    graph.addMouseListener({
        currentState: null,
        mouseDown: function(sender, me) { /* ... */ },
        mouseMove: function(sender, me) {
            var tmp = me.getState();
            // Checks if the mouse is over a cell with cscriptId
            if (tmp != null && tmp.cell != null && tmp.cell.value && typeof tmp.cell.value === 'object' && tmp.cell.value.hasAttribute && tmp.cell.value.hasAttribute('cscriptId')) {
                // Set cursor for the cell itself
                tmp.setCursor('pointer');
                // Also apply to foreignObject elements within the cell's shape
                if (tmp.shape && tmp.shape.node) {
                    var foreignObjects = tmp.shape.node.getElementsByTagName('foreignObject');
                    for (var i = 0; i < foreignObjects.length; i++) {
                        foreignObjects[i].style.cursor = 'pointer';
                        // And their children
                        var children = foreignObjects[i].getElementsByTagName('*');
                        for (var j = 0; j < children.length; j++) {
                            children[j].style.cursor = 'pointer';
                        }
                    }
                }
                this.currentState = tmp;
            } else if (this.currentState != null && (tmp == null || tmp.cell == null || !tmp.cell.value || typeof tmp.cell.value !== 'object' || !tmp.cell.value.hasAttribute || !tmp.cell.value.hasAttribute('cscriptId'))) {
                // Reset cursor if mouse moves out of a cscript cell
                this.currentState.setCursor(''); // Reset cursor for the cell itself
                if (this.currentState.shape && this.currentState.shape.node) {
                    var foreignObjects = this.currentState.shape.node.getElementsByTagName('foreignObject');
                    for (var i = 0; i < foreignObjects.length; i++) {
                        foreignObjects[i].style.cursor = '';
                         var children = foreignObjects[i].getElementsByTagName('*');
                        for (var j = 0; j < children.length; j++) {
                            children[j].style.cursor = '';
                        }
                    }
                }
                this.currentState = null;
            }
        },
        mouseUp: function(sender, me) { /* ... */ },
        mouseOut: function(sender, me) {
            // Reset cursor when mouse leaves the graph area or a cscript cell
            if (this.currentState != null && this.currentState.cell != null && this.currentState.cell.value && 
                typeof this.currentState.cell.value === 'object' && 
                this.currentState.cell.value.hasAttribute && 
                this.currentState.cell.value.hasAttribute('cscriptId')) {
                
                var cellUnderMouse = me.getCell();
                // Check if the mouse is still over the same cell or its children
                var stillOverCurrentCscriptCell = false;
                if (cellUnderMouse === this.currentState.cell) {
                    stillOverCurrentCscriptCell = true;
                } else if (me.sourceState && me.sourceState.cell === this.currentState.cell) {
                     // If mouse is over a child of the foreignObject, sourceState might be the cell itself
                    stillOverCurrentCscriptCell = true;
                }

                if (!stillOverCurrentCscriptCell) {
                    this.currentState.setCursor('');
                    if (this.currentState.shape && this.currentState.shape.node) {
                        var foreignObjects = this.currentState.shape.node.getElementsByTagName('foreignObject');
                        for (var i = 0; i < foreignObjects.length; i++) {
                            foreignObjects[i].style.cursor = '';
                            var children = foreignObjects[i].getElementsByTagName('*');
                            for (var j = 0; j < children.length; j++) {
                                children[j].style.cursor = '';
                            }
                        }
                    }
                    this.currentState = null;
                }
            }
        }
    });
}

// Wait for the editor UI to be initialized
var QNoteEditorUiInit = EditorUi.prototype.init;
EditorUi.prototype.init = function() {
    QNoteEditorUiInit.apply(this, arguments);
    initializeCscriptExecution(this);
};