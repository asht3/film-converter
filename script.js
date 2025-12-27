// DOM Elements
const dropArea = document.getElementById('drop-area');
const fileInput = document.getElementById('fileInput');
const beforeImage = document.getElementById('before-image');
const previewImage = document.getElementById('preview-image');
// const processBtn = document.querySelector('.process-btn');
// const downloadBtn = document.querySelector('.download-btn');
const processBtn = document.getElementById('processBtn');
const downloadBtn = document.getElementById('downloadBtn');
const browseBtn = document.getElementById('browseBtn');
const progressContainer = document.getElementById('progress-container');
const progressFill = document.getElementById('progress-fill');
const progressPercent = document.getElementById('progress-percent');
const statusIndicator = document.getElementById('status-indicator');
const statusText = document.getElementById('status-text');

let uploadedFile = null;
let processedImageUrl = null;

// Add at the beginning of script.js
console.log('Script loaded!');

// Debug upload button
// document.addEventListener('DOMContentLoaded', function() {
//     console.log('DOM loaded');
    
//     const browseBtn = document.querySelector('.browse-btn');
//     const fileInput = document.getElementById('fileInput');
    
//     if (browseBtn) {
//         console.log('Browse button found');
//         browseBtn.addEventListener('click', function(e) {
//             console.log('Browse button clicked');
//             e.preventDefault();
//             if (fileInput) {
//                 fileInput.click();
//             }
//         });
//     } else {
//         console.error('Browse button NOT found!');
//     }
    
//     if (fileInput) {
//         fileInput.addEventListener('change', function() {
//             console.log('File selected:', this.files[0]);
//         });
//     }
// });

// Update status
function updateStatus(message, type = 'info') {
    statusText.textContent = message;
    
    const colors = {
        success: '#10b981',
        error: '#ef4444',
        warning: '#f59e0b',
        info: '#60a5fa'
    };
    
    statusIndicator.style.background = colors[type] || colors.info;
}

// Show uploaded image in BEFORE section
function showUploadedImage(file) {
    const reader = new FileReader();
    
    reader.onload = function(e) {
        // Clear placeholder content
        beforeImage.innerHTML = '';
        
        // Create image element
        const img = document.createElement('img');
        img.src = e.target.result;
        img.alt = 'Uploaded negative';
        
        // Add to before section
        beforeImage.appendChild(img);
        
        // Update image stats
        updateImageStats('before', file);
        
        // Enable process button
        processBtn.disabled = false;
        processBtn.innerHTML = '<i class="fas fa-play-circle"></i> Process Image';
        
        updateStatus('Ready to process', 'success');
    };
    
    reader.readAsDataURL(file);
}

// Update image statistics
function updateImageStats(section, file) {
    const statsContainer = document.querySelector(`#${section}-image`).closest('.image-card').querySelector('.image-stats');
    
    if (file) {
        // Update size
        const sizeKB = Math.round(file.size / 1024);
        statsContainer.querySelectorAll('.stat')[1].querySelector('span').textContent = `${sizeKB} KB`;
        
        // Update dimensions after image loads
        const img = new Image();
        img.onload = function() {
            statsContainer.querySelectorAll('.stat')[0].querySelector('span').textContent = 
                `${img.width} × ${img.height}`;
        };
        
        if (section === 'before') {
            img.src = URL.createObjectURL(file);
        } else {
            img.src = file;
        }
    }
}

if (browseBtn) {
    browseBtn.addEventListener('click', function(e) {
        e.preventDefault();
        console.log('Browse button clicked');
        fileInput.click();
    });
}

// Process button click
if (processBtn) {
    processBtn.addEventListener('click', function() {
        console.log('Process button clicked');
        processImage();
    });
}

// Download button click  
if (downloadBtn) {
    downloadBtn.addEventListener('click', function() {
        console.log('Download button clicked');
        downloadImage();
    });
}

// Drag and drop functionality
['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
    dropArea.addEventListener(eventName, preventDefaults, false);
});

function preventDefaults(e) {
    e.preventDefault();
    e.stopPropagation();
}

['dragenter', 'dragover'].forEach(eventName => {
    dropArea.addEventListener(eventName, highlight, false);
});

['dragleave', 'drop'].forEach(eventName => {
    dropArea.addEventListener(eventName, unhighlight, false);
});

function highlight() {
    dropArea.classList.add('drag-over');
    updateStatus('Drop your image here', 'info');
}

function unhighlight() {
    dropArea.classList.remove('drag-over');
    updateStatus('Ready to upload', 'info');
}

dropArea.addEventListener('drop', handleDrop, false);

function handleDrop(e) {
    const dt = e.dataTransfer;
    const files = dt.files;
    
    if (files.length > 0) {
        handleFiles(files);
    }
}

// File input change
fileInput.addEventListener('change', function() {
    if (this.files.length > 0) {
        handleFiles(this.files);
    }
});

// Handle uploaded files
function handleFiles(files) {
    const file = files[0];
    
    if (!file.type.match('image.*')) {
        updateStatus('Please upload an image file', 'error');
        return;
    }
    
    if (file.size > 10 * 1024 * 1024) {
        updateStatus('File size must be less than 10MB', 'error');
        return;
    }
    
    uploadedFile = file;
    updateStatus('Image uploaded successfully', 'success');
    showUploadedImage(file);
}

// Process image
// Process image
async function processImage() {
    if (!uploadedFile) {
        updateStatus('Please upload an image first', 'error');
        return;
    }
    
    // Disable process button and show progress
    processBtn.disabled = true;
    processBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
    progressContainer.style.display = 'block';
    updateStatus('Processing image...', 'info');
    
    // Simulate progress
    let progress = 0;
    const progressInterval = setInterval(() => {
        progress += Math.random() * 15;
        if (progress > 90) progress = 90;
        
        progressFill.style.width = `${progress}%`;
        progressPercent.textContent = `${Math.round(progress)}%`;
    }, 300);
    
    try {
        const formData = new FormData();
        formData.append('image', uploadedFile);
        
        // Get options
        const filmType = document.getElementById('filmType').value;
        formData.append('filmType', filmType);
        formData.append('outputFormat', 'original');
        
        // Send to API
        const response = await fetch('/api/invert', {
            method: 'POST',
            body: formData
        });
        
        clearInterval(progressInterval);
        progressFill.style.width = '100%';
        progressPercent.textContent = '100%';
        
        if (!response.ok) {
            // Get more error details
            let errorText = '';
            try {
                errorText = await response.text();
            } catch (e) {
                errorText = 'Could not read error response';
            }
            throw new Error(`HTTP error! status: ${response.status} - ${errorText}`);
        }
        
        // Check content type
        const contentType = response.headers.get('content-type');
        console.log('Response content type:', contentType);
        
        const blob = await response.blob();
        processedImageUrl = URL.createObjectURL(blob);
        
        // Show processed image in AFTER section
        previewImage.innerHTML = '';
        const img = document.createElement('img');
        img.src = processedImageUrl;
        img.alt = 'Processed positive';
        previewImage.appendChild(img);
        
        // Update stats for processed image
        updateImageStats('preview', processedImageUrl);
        
        // Enable download button
        downloadBtn.disabled = false;
        
        updateStatus('Processing complete!', 'success');
        
        // Hide progress after delay
        setTimeout(() => {
            progressContainer.style.display = 'none';
            progressFill.style.width = '0%';
            progressPercent.textContent = '0%';
            processBtn.disabled = false;
            processBtn.innerHTML = '<i class="fas fa-redo"></i> Process Again';
        }, 2000);
        
    } catch (error) {
        clearInterval(progressInterval);
        progressContainer.style.display = 'none';
        processBtn.disabled = false;
        processBtn.innerHTML = '<i class="fas fa-play-circle"></i> Process Image';
        
        console.error('Error:', error);
        updateStatus('Processing failed: ' + error.message, 'error');
    }
}

// Download processed image
function downloadImage() {
    if (!processedImageUrl) {
        updateStatus('No processed image to download', 'error');
        return;
    }
    
    const a = document.createElement('a');
    a.href = processedImageUrl;
    a.download = `restored_${uploadedFile.name.replace(/\.[^/.]+$/, "")}.jpg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    
    updateStatus('Download started', 'success');
}

// Initialize
updateStatus('Ready to upload', 'info');