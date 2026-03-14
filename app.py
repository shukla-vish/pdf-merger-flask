import os
from flask import Flask, request, send_file
from pypdf import PdfWriter
from io import BytesIO

app = Flask(__name__, static_url_path='', static_folder='.')

@app.route('/')
def index():
    return app.send_static_file('index.html')

@app.route('/merge', methods=['POST'])
def merge_pdfs():
    if 'pdfs' not in request.files:
        return {'error': 'No files provided'}, 400
        
    files = request.files.getlist('pdfs')
    if not files:
        return {'error': 'No files selected'}, 400

    merger = PdfWriter()
    
    try:
        for file in files:
            if file.filename.lower().endswith('.pdf'):
                merger.append(file)
                
        output = BytesIO()
        merger.write(output)
        output.seek(0)
        merger.close()
        
        return send_file(
            output,
            as_attachment=True,
            download_name='merged_document.pdf',
            mimetype='application/pdf'
        )
    except Exception as e:
        return {'error': str(e)}, 500

if __name__ == '__main__':
    app.run(debug=True, port=8000)
