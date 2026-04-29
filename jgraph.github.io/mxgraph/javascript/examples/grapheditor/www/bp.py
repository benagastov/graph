from flask import Blueprint, request, jsonify, send_file
from bs4 import BeautifulSoup
import os
from urllib.parse import unquote
from config import Config
import traceback

bp2 = Blueprint('bookmark_sync', __name__)

@bp2.route('/get_qnote', methods=['GET'])
def get_qnote():
    try:
        filename = unquote(request.args.get('filename', ''))
        sync_id = request.args.get('sync_id')
        
        # Remove path manipulation and sanitization
        file_path = os.path.join(Config.LOCAL_FILES_DIRECTORY, filename)
        
        # Debug output for raw path
        print(f"Raw file path attempt: {file_path}")
        print(f"Looking for sync_id: {sync_id}")
        
        # Normalize path and verify directory traversal
        file_path = os.path.normpath(file_path)
        if not file_path.startswith(os.path.normpath(Config.LOCAL_FILES_DIRECTORY)):
            return jsonify(error="Access denied"), 403

        # Debug after normalization
        print(f"Normalized path: {file_path}")
        
        # Try both original and sanitized paths
        if not os.path.exists(file_path):
            original_file_path = os.path.join(Config.LOCAL_FILES_DIRECTORY, filename)
            if os.path.exists(original_file_path):
                file_path = original_file_path
            else:
                # List directory contents for debugging
                dir_path = os.path.dirname(file_path)
                if os.path.exists(dir_path):
                    print("Directory contents:", os.listdir(dir_path))
                return jsonify(error=f"File not found. Tried paths:\n1. {file_path}\n2. {original_file_path}"), 404

        if not filename.lower().endswith('.qnote'):
            return jsonify(error="Not a qnote file"), 400

        try:
            with open(file_path, 'r', encoding='utf-8') as file:
                content = file.read()
                print(f"Successfully read file, content length: {len(content)}")
                
                soup = BeautifulSoup(content, 'html.parser')
                
                # Debug: Print the first 500 characters of content
                print("Debug: Content preview:", content[:500])
                
                # Try different ways to find PagesContainer
                main_container = (
                    soup.find(id='PagesContainer') or 
                    soup.find(class_='PagesContainer') or
                    soup.find('div', {'class': 'PagesContainer'})
                )
                
                if not main_container:
                    print("Debug: HTML structure:", soup.prettify()[:1000])
                    print("Debug: All div elements with IDs:", 
                          [(div.get('id'), div.get('class')) 
                           for div in soup.find_all('div', id=True)])
                    return jsonify(error="PagesContainer not found in qnote"), 404
                
                print(f"Debug: PagesContainer found with ID: {main_container.get('id')} "
                      f"and contents: {main_container.get('class')}")
                
                # Debug: Print a few elements to see what we're working with
                print("Debug: First few elements in PagesContainer:")
                for elem in list(main_container.children)[:3]:
                    print(f"Element: {elem.name if hasattr(elem, 'name') else 'TEXT'}")
                    if hasattr(elem, 'attrs'):
                        print(f"Attributes: {elem.attrs}")
                
                synced_elements = []
                # Look for elements with sync_id attribute, comparing with 'sync_' prefix
                search_sync_id = f"sync_{str(sync_id)}"
                for element in main_container.find_all(lambda tag: tag.get('sync_id') == search_sync_id):
                    synced_elements.append({
                        'sync_id': element['sync_id'],
                        'html': element.decode_contents(),
                        'text': element.get_text(),
                        'tag_name': element.name,
                        'attributes': element.attrs
                    })
                
                print(f"Debug: Found {len(synced_elements)} synced elements")
                print(synced_elements)
                if len(synced_elements) == 0:
                    # Let's see what sync_ids are actually present
                    all_sync_elements = main_container.find_all(lambda tag: tag.get('sync_id') is not None)
                    print("Debug: Available sync_ids:", [elem.get('sync_id') for elem in all_sync_elements])
                
                return jsonify({
                    'synced_elements': synced_elements,
                    'requested_sync_id': sync_id
                })

        except UnicodeDecodeError:
            # Try with a different encoding if UTF-8 fails
            with open(file_path, 'r', encoding='shift-jis') as file:
                content = file.read()
                # ... (same processing as above)

    except Exception as e:
        error_details = {
            'error': str(e),
            'traceback': traceback.format_exc()
        }
        print("Error details:", error_details)
        return jsonify(error_details), 500
