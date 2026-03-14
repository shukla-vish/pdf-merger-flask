document.addEventListener('DOMContentLoaded', () => {
    const dropZone = document.getElementById('dropZone');
    const fileInput = document.getElementById('fileInput');
    const browseBtn = document.getElementById('browseBtn');
    const fileList = document.getElementById('fileList');
    const emptyState = document.getElementById('emptyState');
    const fileCount = document.getElementById('fileCount');
    const clearAllBtn = document.getElementById('clearAllBtn');
    const mergeBtn = document.getElementById('mergeBtn');

    let files = [];

    // Click to browse
    browseBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        fileInput.click();
    });

    dropZone.addEventListener('click', () => {
        fileInput.click();
    });

    // File input change
    fileInput.addEventListener('change', (e) => {
        handleFiles(e.target.files);
        fileInput.value = ''; // Reset input
    });

    // Drag and drop events
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, preventDefaults, false);
    });

    function preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }

    ['dragenter', 'dragover'].forEach(eventName => {
        dropZone.addEventListener(eventName, () => {
            dropZone.classList.add('dragover');
        }, false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, () => {
            dropZone.classList.remove('dragover');
        }, false);
    });

    dropZone.addEventListener('drop', (e) => {
        const dt = e.dataTransfer;
        const droppedFiles = dt.files;
        handleFiles(droppedFiles);
    }, false);

    // Handle files
    function handleFiles(newFiles) {
        const pdfFiles = Array.from(newFiles).filter(file => file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf'));

        if (pdfFiles.length === 0 && newFiles.length > 0) {
            alert('Please select valid PDF files only.');
            return;
        }

        files = [...files, ...pdfFiles];
        updateUI();
    }

    // Update UI
    function updateUI() {
        if (files.length > 0) {
            emptyState.style.display = 'none';
            clearAllBtn.style.display = 'block';
            mergeBtn.disabled = false;
            mergeBtn.style.background = 'var(--primary-gradient)';
            mergeBtn.style.color = 'white';
        } else {
            emptyState.style.display = 'block';
            clearAllBtn.style.display = 'none';
            mergeBtn.disabled = true;
            mergeBtn.style.background = 'var(--surface-hover)';
            mergeBtn.style.color = 'var(--text-secondary)';
        }

        fileCount.textContent = `(${files.length})`;
        renderFileList();
    }

    // Format file size
    function formatBytes(bytes, decimals = 2) {
        if (!+bytes) return '0 Bytes';
        const k = 1024;
        const dm = decimals < 0 ? 0 : decimals;
        const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
    }

    // Render file list
    function renderFileList() {
        // Clear all except empty state
        const items = fileList.querySelectorAll('.file-item');
        items.forEach(item => item.remove());

        files.forEach((file, index) => {
            const li = document.createElement('li');
            li.className = 'file-item';

            li.innerHTML = `
                <i class="ph-fill ph-file-pdf file-icon"></i>
                <div class="file-details">
                    <span class="file-name" title="${file.name}">${file.name}</span>
                    <span class="file-size">${formatBytes(file.size)}</span>
                </div>
                <button class="remove-btn" data-index="${index}" title="Remove file">
                    <i class="ph ph-x"></i>
                </button>
                <i class="ph ph-list drag-handle" title="Drag to reorder"></i>
            `;

            fileList.appendChild(li);
        });

        // Add event listeners to remove buttons
        document.querySelectorAll('.remove-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const index = parseInt(btn.getAttribute('data-index'));
                removeFile(index);
            });
        });
    }

    function removeFile(index) {
        files.splice(index, 1);
        updateUI();
    }

    // Clear all files
    clearAllBtn.addEventListener('click', () => {
        files = [];
        updateUI();
    });

    // Merge Button Real Interaction
    mergeBtn.addEventListener('click', async () => {
        const originalText = mergeBtn.innerHTML;
        mergeBtn.disabled = true;
        mergeBtn.innerHTML = '<i class="ph ph-spinner ph-spin"></i><span>Merging PDFs...</span>';

        const formData = new FormData();
        files.forEach(file => {
            formData.append('pdfs', file);
        });

        try {
            const response = await fetch('/merge', {
                method: 'POST',
                body: formData
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Failed to merge PDFs');
            }

            // Get the blob from the response to download it
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'merged_document.pdf';
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.URL.revokeObjectURL(url);

            mergeBtn.innerHTML = '<i class="ph-fill ph-check-circle"></i><span>Merged Successfully!</span>';
            mergeBtn.style.background = 'var(--success-color)';

            // Trigger reset after some time
            setTimeout(() => {
                files = [];
                updateUI();
                mergeBtn.innerHTML = originalText;
            }, 3000);

        } catch (error) {
            console.error('Error:', error);
            alert('Error merging PDFs: ' + error.message);
            mergeBtn.innerHTML = originalText;
            mergeBtn.disabled = false;
        }
    });
});
