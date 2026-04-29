# Permanent Storage of Attributes in mxGraph Cells

This document outlines how attributes like `xlink:href`, `style`, and `class` associated with mxGraph cells or their visual representations are stored permanently, typically when the graph is serialized to XML. The primary mechanism involves the `mxCodec` and its specialized codecs, particularly `mxObjectCodec` and `mxCellCodec`.

## 1. Direct Cell Attributes (e.g., `style` on `mxCell`)

Attributes that are direct properties of the `mxCell` object itself (e.g., `style`, `geometry`, `vertex`, `edge`, `parent`, `source`, `target`) are serialized as attributes of the `<mxCell>` XML tag.

**Mechanism:**
- The `mxObjectCodec` is responsible for encoding generic JavaScript objects into XML.
- When an `mxCell` is encoded, its properties are iterated by `mxObjectCodec.prototype.encodeObject`.
- For each property, `mxObjectCodec.prototype.encodeValue` is called.
- Primitive properties, such as the `style` string (e.g., `"shape=rectangle;fillColor=blue;"`), are written directly as XML attributes by `mxObjectCodec.prototype.writePrimitiveAttribute`.

**Example XML Output:**
```xml
<root>
  <mxCell id="node1" value="Node 1" style="shape=rectangle;rounded=1;fillColor=#FFFFFF;" vertex="1" parent="0">
    <mxGeometry x="100" y="100" width="120" height="60" as="geometry"/>
  </mxCell>
  <mxCell id="edge1" style="edgeStyle=orthogonalEdgeStyle;rounded=0;" edge="1" parent="0" source="node1" target="node2">
    <mxGeometry relative="1" as="geometry"/>
  </mxCell>
</root>
```
In this example, the `style` attribute of both the `mxCell` representing a vertex and an edge is stored directly within the `<mxCell>` tag.

## 2. Attributes within User Objects (e.g., `xlink:href`, `class`)

When a cell's visual representation involves custom XML (e.g., an SVG `<image>` tag for an image node, or an HTML `<div>` for a complex label), attributes like `xlink:href` (for images) or `class` (for divs) are part of this custom XML, which is typically stored in the `mxCell.value` property.

The `mxCellCodec` (a specialization of `mxObjectCodec`) handles this using an "inversion" mechanism:

**Mechanism:**
- **Encoding (`mxCellCodec.prototype.afterEncode`):**
    1. The `mxCell`'s own data (its intrinsic `style`, `geometry`, structural references like `parent`, `source`, `target`, etc.) is first encoded into a standard `<mxCell>` XML element.
    2. If the `mxCell.value` is an XML DOM node (e.g., `<image xlink:href="..."/>` or `<div class="..."/>`), this user object node is cloned.
    3. The previously generated `<mxCell>` XML element (containing graph-specific data) is then *appended as a child* to this cloned user object node.
    4. The `id` attribute, which uniquely identifies the cell in the graph model, is moved from the inner `<mxCell>` element to the outer user object node.
    This ensures that the user object's native XML structure, including all its attributes (`xlink:href`, `class`, etc.), is preserved as the primary element in the XML output, with mxGraph-specific data nested inside.

- **Decoding (`mxCellCodec.prototype.beforeDecode`):**
    1. When reading the XML, if the codec encounters a tag that is not `<mxCell>` (e.g., `<image>` or `<div>`), it assumes this is a user object.
    2. This outer node (along with all its attributes) is cloned and becomes the `mxCell.value`.
    3. The codec then looks for an inner `<mxCell>` child element within this user object node to parse and populate the graph-specific properties of the `mxCell` instance.

**Example XML Output:**

For an image node where `cell.value` was an `<image>` DOM element:
```xml
<root>
  <image xlink:href="path/to/myimage.png" x="50" y="50" width="80" height="60" id="imageId1">
    <mxCell style="shape=image;imageAspect=0;" vertex="1" parent="0">
      <mxGeometry as="geometry"/> <!-- Geometry might be derived from image attributes or explicitly set -->
    </mxCell>
  </image>
</root>
```
Here, `xlink:href`, `x`, `y`, `width`, and `height` are attributes of the `<image>` tag (the user object) and are stored directly. The mxGraph-specific data is nested.

For a cell using a `div` as its value:
```xml
<root>
  <div class="my-custom-class" style="border:1px solid black; padding:5px;" id="divId1">
    <mxCell style="html=1;whiteSpace=wrap;" vertex="1" parent="0">
      <mxGeometry x="200" y="200" width="150" height="auto" as="geometry"/>
    </mxCell>
    <b>Hello</b>, <span>World!</span>
  </div>
</root>
```
Here, `class` and the inline `style` of the `div` are preserved. The content of the `div` is also preserved.

## 3. The 'cscript' Attribute

Based on our investigation, the 'cscript' attribute is stored directly on the `mxCell` as part of its user object when the cell's value is an XML node. The `editCScript` action in `Actions.js` retrieves this attribute using `cell.getAttribute('cscript', '')` to populate the dialog and saves the updated value using `mxCellAttributeChange` within a model update. The `mxCell.prototype.executeCscript` function in `mxCell.js` retrieves the 'cscript' attribute from the cell's user object and executes it using `new Function` when the cell is clicked, provided `addCscript.js` is included in `index.html` to initialize the click listener.

**Conclusion:**
mxGraph's serialization mechanism is flexible. Direct `mxCell` properties like its `style` string are stored as attributes of the `<mxCell>` tag. For more complex scenarios where the cell's value is an XML DOM node, mxGraph preserves the entire user object structure, including its attributes like `xlink:href` or `class`, by making the user object the parent XML element and embedding mxGraph-specific cell data within it. The 'cscript' attribute, when the cell value is an XML node, is stored as an attribute of that user object node and is handled by the `editCScript` action and `mxCell.prototype.executeCscript` for saving and execution respectively.