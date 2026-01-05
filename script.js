// ==================== 全局变量 ====================
let originalFile = null; // 存储原始文件（单文件模式）
let compressedDataUrl = null; // 存储压缩后的图片数据（单文件模式）
let originalDataUrl = null; // 存储原始文件的数据URL（作为后备）
let originalImageDimensions = null; // 存储原始图片尺寸（单文件模式）
let compressedImageDimensions = null; // 存储压缩后图片尺寸（单文件模式）
let compressedFileSize = 0; // 存储压缩后文件大小（单文件模式）
let batchFiles = []; // 存储批量文件列表
let isBatchMode = false; // 是否为批量模式

// ==================== DOM 元素获取 ====================
const fileInput = document.getElementById('fileInput');
const uploadArea = document.getElementById('uploadArea');
const controlSection = document.getElementById('controlSection');
const previewSection = document.getElementById('previewSection');
const batchSection = document.getElementById('batchSection');
const batchList = document.getElementById('batchList');
const batchCount = document.getElementById('batchCount');
const batchDownloadBtn = document.getElementById('batchDownloadBtn');
const qualitySlider = document.getElementById('qualitySlider');
const qualityValue = document.getElementById('qualityValue');
const originalPreview = document.getElementById('originalPreview');
const compressedPreview = document.getElementById('compressedPreview');
const originalSize = document.getElementById('originalSize');
const compressedSize = document.getElementById('compressedSize');
const compressionRatio = document.getElementById('compressionRatio');
const downloadBtn = document.getElementById('downloadBtn');
const imageModal = document.getElementById('imageModal');
const imageModalClose = document.getElementById('imageModalClose');
const imageModalImage = document.getElementById('imageModalImage');
const imageModalTitle = document.getElementById('imageModalTitle');
const imageModalInfo = document.getElementById('imageModalInfo');

// ==================== 文件上传功能 ====================
// 点击上传区域触发文件选择
uploadArea.addEventListener('click', () => {
    fileInput.click();
});

// 文件选择事件（支持多文件）
fileInput.addEventListener('change', (e) => {
    const files = Array.from(e.target.files);
    if (files.length > 0) {
        if (files.length === 1) {
            // 单文件模式
            handleFile(files[0]);
        } else {
            // 批量模式
            handleBatchFiles(files);
        }
    }
});

// 拖拽上传功能
uploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadArea.classList.add('dragover');
});

uploadArea.addEventListener('dragleave', () => {
    uploadArea.classList.remove('dragover');
});

uploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadArea.classList.remove('dragover');

    const files = Array.from(e.dataTransfer.files).filter(file => file.type.startsWith('image/'));
    if (files.length === 0) {
        alert('请上传图片文件（PNG、JPG、JPEG 格式）');
        return;
    }

    if (files.length === 1) {
        // 单文件模式
        handleFile(files[0]);
    } else {
        // 批量模式
        handleBatchFiles(files);
    }
});

// ==================== 处理单文件 ====================
function handleFile(file) {
    // 验证文件类型
    if (!file.type.startsWith('image/')) {
        alert('请上传图片文件（PNG、JPG、JPEG 格式）');
        return;
    }

    // 切换到单文件模式
    isBatchMode = false;
    batchSection.style.display = 'none';
    previewSection.style.display = 'none';
    controlSection.style.display = 'none';

    originalFile = file;

    // 读取文件并显示预览
    const reader = new FileReader();
    reader.onload = (e) => {
        const imageUrl = e.target.result;
        originalDataUrl = imageUrl; // 保存原始数据URL作为后备
        originalPreview.src = imageUrl;

        // 获取原始图片尺寸
        const img = new Image();
        img.onload = () => {
            originalImageDimensions = { width: img.width, height: img.height };
        };
        img.src = imageUrl;

        // 显示原始文件大小
        originalSize.textContent = formatFileSize(file.size);

        // 显示控制区域和预览区域
        controlSection.style.display = 'block';
        previewSection.style.display = 'block';

        // 添加点击预览功能
        originalPreview.style.cursor = 'pointer';
        compressedPreview.style.cursor = 'pointer';
        originalPreview.addEventListener('click', () => {
            if (originalImageDimensions) {
                showImageModal(file.name, originalDataUrl, originalImageDimensions.width, originalImageDimensions.height, file.size, originalImageDimensions.width, originalImageDimensions.height, file.size);
            }
        });
        compressedPreview.addEventListener('click', () => {
            if (compressedDataUrl && compressedImageDimensions) {
                showImageModal(file.name, compressedDataUrl, compressedImageDimensions.width, compressedImageDimensions.height, compressedFileSize, originalImageDimensions ? originalImageDimensions.width : 0, originalImageDimensions ? originalImageDimensions.height : 0, file.size);
            }
        });

        // 执行压缩
        compressImage(file, qualitySlider.value / 100, null);
    };
    reader.readAsDataURL(file);
}

// ==================== 处理批量文件 ====================
function handleBatchFiles(files) {
    // 验证文件类型
    const imageFiles = files.filter(file => file.type.startsWith('image/'));
    if (imageFiles.length === 0) {
        alert('请上传图片文件（PNG、JPG、JPEG 格式）');
        return;
    }

    // 切换到批量模式
    isBatchMode = true;
    previewSection.style.display = 'none';
    controlSection.style.display = 'block';
    batchSection.style.display = 'block';

    // 清空之前的文件列表
    batchFiles = [];
    batchList.innerHTML = '';

    // 更新文件数量
    batchCount.textContent = `共 ${imageFiles.length} 张图片`;

    // 为每个文件创建处理任务
    imageFiles.forEach((file, index) => {
        const fileItem = {
            id: Date.now() + index,
            file: file,
            originalSize: file.size,
            originalWidth: 0, // 原始图片宽度
            originalHeight: 0, // 原始图片高度
            compressedBlob: null,
            compressedSize: 0,
            compressedWidth: 0, // 压缩后图片宽度
            compressedHeight: 0, // 压缩后图片高度
            compressedDataUrl: null, // 压缩后的图片URL（用于预览）
            ratio: 0,
            status: 'compressing', // compressing, completed, error
            originalDataUrl: null
        };

        batchFiles.push(fileItem);
        createBatchCard(fileItem);
        compressBatchImage(fileItem, qualitySlider.value / 100);
    });

    // 更新批量下载按钮状态
    updateBatchDownloadButton();
}

// ==================== 创建批量预览卡片 ====================
function createBatchCard(fileItem) {
    const card = document.createElement('div');
    card.className = 'batch-card';
    card.id = `batch-card-${fileItem.id}`;

    const fileName = fileItem.file.name;
    const nameWithoutExt = fileName.substring(0, fileName.lastIndexOf('.')) || fileName;

    card.innerHTML = `
        <img class="batch-card-image" src="" alt="${fileName}" id="batch-img-${fileItem.id}">
        <div class="batch-card-info">
            <div class="batch-card-name" title="${fileName}">${fileName}</div>
            <div class="batch-card-stats">
                <div class="batch-card-stat">
                    <span class="batch-card-stat-label">原始：</span>
                    <span class="batch-card-stat-value" id="batch-original-size-${fileItem.id}">${formatFileSize(fileItem.originalSize)}</span>
                </div>
                <div class="batch-card-stat">
                    <span class="batch-card-stat-label">尺寸：</span>
                    <span class="batch-card-stat-value" id="batch-original-dimensions-${fileItem.id}">-</span>
                </div>
                <div class="batch-card-stat">
                    <span class="batch-card-stat-label">压缩后：</span>
                    <span class="batch-card-stat-value" id="batch-compressed-size-${fileItem.id}">-</span>
                </div>
                <div class="batch-card-stat">
                    <span class="batch-card-stat-label">尺寸：</span>
                    <span class="batch-card-stat-value" id="batch-compressed-dimensions-${fileItem.id}">-</span>
                </div>
            </div>
            <div class="batch-card-ratio" id="batch-ratio-${fileItem.id}" style="display: none;"></div>
            <div class="batch-card-status compressing" id="batch-status-${fileItem.id}">压缩中...</div>
            <div class="batch-card-actions">
                <button class="batch-card-btn batch-card-btn-download" id="batch-download-${fileItem.id}" disabled>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                        <polyline points="7 10 12 15 17 10"></polyline>
                        <line x1="12" y1="15" x2="12" y2="3"></line>
                    </svg>
                    <span>下载</span>
                </button>
            </div>
        </div>
    `;

    batchList.appendChild(card);

    // 加载原始图片预览
    const reader = new FileReader();
    reader.onload = (e) => {
        fileItem.originalDataUrl = e.target.result;
        const img = new Image();
        img.onload = () => {
            fileItem.originalWidth = img.width;
            fileItem.originalHeight = img.height;
            document.getElementById(`batch-img-${fileItem.id}`).src = e.target.result;
            document.getElementById(`batch-original-dimensions-${fileItem.id}`).textContent = `${img.width} × ${img.height}`;
        };
        img.src = e.target.result;
    };
    reader.readAsDataURL(fileItem.file);

    // 绑定下载按钮事件
    document.getElementById(`batch-download-${fileItem.id}`).addEventListener('click', (e) => {
        e.stopPropagation();
        downloadBatchImage(fileItem);
    });

    // 绑定图片点击预览事件
    const imageEl = document.getElementById(`batch-img-${fileItem.id}`);
    imageEl.style.cursor = 'pointer';
    imageEl.addEventListener('click', () => {
        if (fileItem.compressedDataUrl) {
            showImageModal(fileItem.file.name, fileItem.compressedDataUrl, fileItem.compressedWidth, fileItem.compressedHeight, fileItem.compressedSize, fileItem.originalWidth, fileItem.originalHeight, fileItem.originalSize);
        } else if (fileItem.originalDataUrl) {
            showImageModal(fileItem.file.name, fileItem.originalDataUrl, fileItem.originalWidth, fileItem.originalHeight, fileItem.originalSize, fileItem.originalWidth, fileItem.originalHeight, fileItem.originalSize);
        }
    });
}

// ==================== 批量压缩图片 ====================
function compressBatchImage(fileItem, quality) {
    const reader = new FileReader();
    reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');

            const file = fileItem.file;
            let mimeType = file.type || 'image/jpeg';
            let outputWidth = img.width;
            let outputHeight = img.height;
            let outputQuality = quality;

            // PNG 格式特殊处理
            if (mimeType === 'image/png') {
                const scaleFactor = 0.3 + (quality * 0.7);
                outputWidth = Math.round(img.width * scaleFactor);
                outputHeight = Math.round(img.height * scaleFactor);
            } else {
                if (quality < 0.7) {
                    const scaleFactor = 0.7 + (quality * 0.3);
                    outputWidth = Math.round(img.width * scaleFactor);
                    outputHeight = Math.round(img.height * scaleFactor);
                }
                outputQuality = Math.max(0.5, Math.min(0.95, quality));
            }

            canvas.width = outputWidth;
            canvas.height = outputHeight;

            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = quality > 0.7 ? 'high' : 'medium';
            ctx.drawImage(img, 0, 0, outputWidth, outputHeight);

            canvas.toBlob((blob) => {
                if (blob) {
                    const originalSizeBytes = fileItem.originalSize;
                    const compressedSizeBytes = blob.size;

                    // 如果压缩后的文件比原文件大，使用原文件
                    if (compressedSizeBytes >= originalSizeBytes) {
                        fileItem.compressedBlob = file;
                        fileItem.compressedSize = originalSizeBytes;
                        fileItem.compressedWidth = fileItem.originalWidth;
                        fileItem.compressedHeight = fileItem.originalHeight;
                        fileItem.compressedDataUrl = fileItem.originalDataUrl;
                        fileItem.ratio = 0;
                        updateBatchCard(fileItem, 'optimal');
                    } else {
                        fileItem.compressedBlob = blob;
                        fileItem.compressedSize = compressedSizeBytes;
                        fileItem.compressedWidth = outputWidth;
                        fileItem.compressedHeight = outputHeight;
                        fileItem.compressedDataUrl = URL.createObjectURL(blob);
                        fileItem.ratio = ((1 - compressedSizeBytes / originalSizeBytes) * 100).toFixed(1);
                        updateBatchCard(fileItem, 'completed');
                    }
                }
            }, mimeType, outputQuality);
        };
        img.src = e.target.result;
    };
    reader.readAsDataURL(fileItem.file);
}

// ==================== 更新批量卡片 ====================
function updateBatchCard(fileItem, type) {
    const cardId = `batch-card-${fileItem.id}`;
    const compressedSizeEl = document.getElementById(`batch-compressed-size-${fileItem.id}`);
    const compressedDimensionsEl = document.getElementById(`batch-compressed-dimensions-${fileItem.id}`);
    const ratioEl = document.getElementById(`batch-ratio-${fileItem.id}`);
    const statusEl = document.getElementById(`batch-status-${fileItem.id}`);
    const downloadBtn = document.getElementById(`batch-download-${fileItem.id}`);

    compressedSizeEl.textContent = formatFileSize(fileItem.compressedSize);
    compressedDimensionsEl.textContent = `${fileItem.compressedWidth} × ${fileItem.compressedHeight}`;

    // 更新图片预览（显示压缩后的图片）
    if (fileItem.compressedDataUrl) {
        document.getElementById(`batch-img-${fileItem.id}`).src = fileItem.compressedDataUrl;
    }

    if (type === 'optimal') {
        ratioEl.textContent = '保持原文件（已是最优）';
        ratioEl.className = 'batch-card-ratio optimal';
        ratioEl.style.display = 'inline-block';
        statusEl.textContent = '已完成';
        statusEl.className = 'batch-card-status completed';
    } else {
        const ratio = parseFloat(fileItem.ratio);
        if (ratio > 0) {
            ratioEl.textContent = `节省 ${fileItem.ratio}%`;
            ratioEl.className = 'batch-card-ratio';
            ratioEl.style.display = 'inline-block';
        }
        statusEl.textContent = '已完成';
        statusEl.className = 'batch-card-status completed';
    }

    downloadBtn.disabled = false;
    fileItem.status = 'completed';

    updateBatchDownloadButton();
}

// ==================== 更新批量下载按钮状态 ====================
function updateBatchDownloadButton() {
    const completedCount = batchFiles.filter(item => item.status === 'completed').length;
    batchDownloadBtn.disabled = completedCount === 0;
}

// ==================== 批量压缩质量变化 ====================
qualitySlider.addEventListener('input', (e) => {
    const quality = e.target.value / 100;
    qualityValue.textContent = e.target.value + '%';

    if (isBatchMode) {
        // 批量模式：重新压缩所有文件
        batchFiles.forEach(fileItem => {
            fileItem.status = 'compressing';
            const statusEl = document.getElementById(`batch-status-${fileItem.id}`);
            const downloadBtn = document.getElementById(`batch-download-${fileItem.id}`);
            if (statusEl) {
                statusEl.textContent = '压缩中...';
                statusEl.className = 'batch-card-status compressing';
            }
            if (downloadBtn) {
                downloadBtn.disabled = true;
            }
            compressBatchImage(fileItem, quality);
        });
    } else {
        // 单文件模式
        if (originalFile) {
            compressImage(originalFile, quality, null);
        }
    }
});

// ==================== 单文件压缩函数 ====================
function compressImage(file, quality, callback) {
    const reader = new FileReader();
    reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
            // 保存原始图片尺寸（如果还没有保存）
            if (!originalImageDimensions) {
                originalImageDimensions = { width: img.width, height: img.height };
            }

            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');

            let mimeType = file.type || 'image/jpeg';
            let outputWidth = img.width;
            let outputHeight = img.height;
            let outputQuality = quality;

            if (mimeType === 'image/png') {
                const scaleFactor = 0.3 + (quality * 0.7);
                outputWidth = Math.round(img.width * scaleFactor);
                outputHeight = Math.round(img.height * scaleFactor);
            } else {
                if (quality < 0.7) {
                    const scaleFactor = 0.7 + (quality * 0.3);
                    outputWidth = Math.round(img.width * scaleFactor);
                    outputHeight = Math.round(img.height * scaleFactor);
                }
                outputQuality = Math.max(0.5, Math.min(0.95, quality));
            }

            canvas.width = outputWidth;
            canvas.height = outputHeight;

            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = quality > 0.7 ? 'high' : 'medium';
            ctx.drawImage(img, 0, 0, outputWidth, outputHeight);

            canvas.toBlob((blob) => {
                if (blob) {
                    const originalSizeBytes = originalFile.size;
                    const compressedSizeBytes = blob.size;

                    if (compressedSizeBytes >= originalSizeBytes) {
                        if (compressedDataUrl && compressedDataUrl.startsWith('blob:')) {
                            URL.revokeObjectURL(compressedDataUrl);
                        }
                        compressedDataUrl = originalDataUrl;
                        compressedImageDimensions = originalImageDimensions;
                        compressedFileSize = originalSizeBytes;
                        compressedPreview.src = originalDataUrl;
                        compressedSize.textContent = formatFileSize(originalSizeBytes);
                        compressionRatio.textContent = '保持原文件（已是最优）';
                        compressionRatio.style.display = 'inline-block';
                        compressionRatio.style.background = '#ff9500';
                        if (callback) callback(null, originalFile);
                        return;
                    }

                    if (compressedDataUrl && compressedDataUrl.startsWith('blob:')) {
                        URL.revokeObjectURL(compressedDataUrl);
                    }

                    compressedDataUrl = URL.createObjectURL(blob);
                    compressedImageDimensions = { width: outputWidth, height: outputHeight };
                    compressedFileSize = blob.size;
                    compressedPreview.src = compressedDataUrl;
                    compressedSize.textContent = formatFileSize(blob.size);

                    const ratio = ((1 - compressedSizeBytes / originalSizeBytes) * 100).toFixed(1);

                    if (ratio > 0) {
                        compressionRatio.textContent = `节省 ${ratio}%`;
                        compressionRatio.style.display = 'inline-block';
                        compressionRatio.style.background = '#34c759';
                    } else {
                        compressionRatio.textContent = `增加 ${Math.abs(ratio)}%`;
                        compressionRatio.style.display = 'inline-block';
                        compressionRatio.style.background = '#ff3b30';
                    }

                    if (callback) callback(null, blob);
                }
            }, mimeType, outputQuality);
        };
        img.src = e.target.result;
    };
    reader.readAsDataURL(file);
}

// ==================== 文件大小格式化 ====================
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';

    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
}

// ==================== 单文件下载功能 ====================
downloadBtn.addEventListener('click', () => {
    if (!compressedDataUrl) {
        alert('请先上传并压缩图片');
        return;
    }

    const originalName = originalFile.name;
    const nameWithoutExt = originalName.substring(0, originalName.lastIndexOf('.')) || originalName;
    const ext = originalName.substring(originalName.lastIndexOf('.')) || '.jpg';
    let downloadFileName = nameWithoutExt + '_compressed' + ext;

    if (compressedDataUrl === originalDataUrl) {
        downloadFileName = nameWithoutExt + ext;
    }

    if (compressedDataUrl.startsWith('data:')) {
        fetch(compressedDataUrl)
            .then(res => res.blob())
            .then(blob => {
                const url = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;
                link.download = downloadFileName;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                setTimeout(() => URL.revokeObjectURL(url), 100);
            })
            .catch(err => {
                console.error('下载失败:', err);
                alert('下载失败，请重试');
            });
    } else {
        const link = document.createElement('a');
        link.href = compressedDataUrl;
        link.download = downloadFileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
});

// ==================== 批量图片下载 ====================
function downloadBatchImage(fileItem) {
    if (!fileItem.compressedBlob) {
        alert('图片尚未压缩完成');
        return;
    }

    const fileName = fileItem.file.name;
    const nameWithoutExt = fileName.substring(0, fileName.lastIndexOf('.')) || fileName;
    const ext = fileName.substring(fileName.lastIndexOf('.')) || '.jpg';
    let downloadFileName = nameWithoutExt + '_compressed' + ext;

    if (fileItem.compressedSize >= fileItem.originalSize) {
        downloadFileName = nameWithoutExt + ext;
    }

    let blob = fileItem.compressedBlob;
    if (blob instanceof File) {
        // 如果是原文件，使用data URL
        const link = document.createElement('a');
        link.href = fileItem.originalDataUrl;
        link.download = downloadFileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    } else {
        // 如果是压缩后的blob
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = downloadFileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(url), 100);
    }
}

// ==================== 批量下载全部（ZIP） ====================
batchDownloadBtn.addEventListener('click', async () => {
    if (!window.JSZip) {
        alert('ZIP功能需要加载JSZip库，请刷新页面重试');
        return;
    }

    const completedFiles = batchFiles.filter(item => item.status === 'completed' && item.compressedBlob);
    if (completedFiles.length === 0) {
        alert('没有可下载的文件');
        return;
    }

    batchDownloadBtn.disabled = true;
    batchDownloadBtn.textContent = '正在打包...';

    try {
        const zip = new JSZip();

        for (const fileItem of completedFiles) {
            const fileName = fileItem.file.name;
            const nameWithoutExt = fileName.substring(0, fileName.lastIndexOf('.')) || fileName;
            const ext = fileName.substring(fileName.lastIndexOf('.')) || '.jpg';
            let zipFileName = nameWithoutExt + '_compressed' + ext;

            if (fileItem.compressedSize >= fileItem.originalSize) {
                zipFileName = nameWithoutExt + ext;
            }

            let blob = fileItem.compressedBlob;
            if (blob instanceof File) {
                // 如果是原文件，从data URL转换为blob
                const response = await fetch(fileItem.originalDataUrl);
                blob = await response.blob();
            }

            zip.file(zipFileName, blob);
        }

        const zipBlob = await zip.generateAsync({ type: 'blob' });
        const url = URL.createObjectURL(zipBlob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'compressed_images.zip';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(url), 100);

        batchDownloadBtn.innerHTML = `
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                <polyline points="7 10 12 15 17 10"></polyline>
                <line x1="12" y1="15" x2="12" y2="3"></line>
            </svg>
            <span>下载全部（ZIP）</span>
        `;
        batchDownloadBtn.disabled = false;
    } catch (error) {
        console.error('打包失败:', error);
        alert('打包失败，请重试');
        batchDownloadBtn.innerHTML = `
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                <polyline points="7 10 12 15 17 10"></polyline>
                <line x1="12" y1="15" x2="12" y2="3"></line>
            </svg>
            <span>下载全部（ZIP）</span>
        `;
        batchDownloadBtn.disabled = false;
    }
});

// ==================== 图片预览模态框功能 ====================
function showImageModal(fileName, imageUrl, width, height, fileSize, originalWidth, originalHeight, originalFileSize) {
    imageModalImage.src = imageUrl;
    imageModalTitle.textContent = fileName;

    // 构建信息文本
    let infoText = `<div class="modal-info-item"><strong>尺寸：</strong>${width} × ${height} 像素</div>`;
    if (fileSize > 0) {
        infoText += `<div class="modal-info-item"><strong>文件大小：</strong>${formatFileSize(fileSize)}</div>`;
    }
    if (originalWidth && originalHeight && (originalWidth !== width || originalHeight !== height)) {
        infoText += `<div class="modal-info-item"><strong>原始尺寸：</strong>${originalWidth} × ${originalHeight} 像素</div>`;
        const sizeRatio = ((1 - (width * height) / (originalWidth * originalHeight)) * 100).toFixed(1);
        infoText += `<div class="modal-info-item"><strong>尺寸变化：</strong>${sizeRatio > 0 ? '缩小' : '放大'} ${Math.abs(sizeRatio)}%</div>`;
    }
    if (originalFileSize && fileSize > 0 && originalFileSize !== fileSize) {
        const sizeRatio = ((1 - fileSize / originalFileSize) * 100).toFixed(1);
        infoText += `<div class="modal-info-item"><strong>文件大小变化：</strong>${sizeRatio > 0 ? '减少' : '增加'} ${Math.abs(sizeRatio)}%</div>`;
    }

    imageModalInfo.innerHTML = infoText;
    imageModal.style.display = 'flex';
    document.body.style.overflow = 'hidden';
}

// 关闭模态框
if (imageModalClose) {
    imageModalClose.addEventListener('click', () => {
        imageModal.style.display = 'none';
        document.body.style.overflow = '';
    });
}

// 点击遮罩层关闭
if (imageModal) {
    const overlay = imageModal.querySelector('.image-modal-overlay');
    if (overlay) {
        overlay.addEventListener('click', () => {
            imageModal.style.display = 'none';
            document.body.style.overflow = '';
        });
    }
}

// ESC键关闭
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && imageModal && imageModal.style.display === 'flex') {
        imageModal.style.display = 'none';
        document.body.style.overflow = '';
    }
});

// ==================== 页面加载完成后的初始化 ====================
document.addEventListener('DOMContentLoaded', () => {
    qualityValue.textContent = qualitySlider.value + '%';
});
