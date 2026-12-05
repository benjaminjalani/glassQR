(() => {
    'use strict';

    const genBtn = document.getElementById('gen-btn');
    const qrcodeContainer = document.getElementById('qrcode');
    const urlInput = document.getElementById('url-input');
    const textMainInput = document.getElementById('text-main');
    const textExtraInput = document.getElementById('text-extra');
    const colorInput = document.getElementById('qr-color');
    const colorHex = document.getElementById('color-hex');
    const bgColorInput = document.getElementById('bg-color');
    const bgColorHex = document.getElementById('bg-color-hex');
    const themeBtn = document.getElementById('theme-btn');
    const dlBtn = document.getElementById('dl-btn');
    const modeRadios = document.querySelectorAll('input[name="mode"]');
    const styleRadios = document.querySelectorAll('input[name="style"]');

    let isDark = false;
    let debounceTimer = null;
    let renderSequence = 0;
    let currentObjectUrl = null;

    function toggleInputs(mode) {
        const urlGroup = document.getElementById('url-group');
        const textGroup = document.getElementById('text-group');
        document.getElementById('label-mode-url').classList.toggle('active', mode === 'url');
        document.getElementById('label-mode-text').classList.toggle('active', mode === 'text');

        if (mode === 'url') {
            urlGroup.classList.remove('hidden');
            textGroup.classList.add('hidden');
        } else {
            urlGroup.classList.add('hidden');
            textGroup.classList.remove('hidden');
        }

        updateLivePreview();
    }

    function toggleStyleTabs(styleValue) {
        document.getElementById('label-style-square').classList.toggle('active', styleValue === 'square');
        document.getElementById('label-style-dots').classList.toggle('active', styleValue === 'dots');
        document.getElementById('label-style-circle').classList.toggle('active', styleValue === 'circle');

        updateLivePreview();
    }

    function getActiveInputData() {
        const mode = document.querySelector('input[name="mode"]:checked').value;
        if (mode === 'url') {
            return urlInput.value;
        }
        const p1 = textMainInput.value;
        const p2 = textExtraInput.value;
        return p2 ? `${p1}\n${p2}` : p1;
    }

    function buildQrOptions(finalData) {
        const dotStyle = document.querySelector('input[name="style"]:checked').value;
        let mappedDotType = 'square';
        let mappedCornersType = 'square';

        if (dotStyle === 'dots') {
            mappedDotType = 'dots';
            mappedCornersType = 'extra-rounded';
        } else if (dotStyle === 'circle') {
            mappedDotType = 'rounded';
            mappedCornersType = 'dot';
        }

        return {
            width: 400,
            height: 400,
            data: finalData,
            dotsOptions: { color: colorInput.value, type: mappedDotType },
            backgroundOptions: { color: bgColorInput.value },
            cornersSquareOptions: { type: mappedCornersType, color: colorInput.value },
            cornersDotOptions: { type: dotStyle === 'circle' ? 'dot' : 'square', color: colorInput.value }
        };
    }

    function revokeCurrentObjectUrl() {
        if (currentObjectUrl) {
            URL.revokeObjectURL(currentObjectUrl);
            currentObjectUrl = null;
        }
    }

    function setDownloadState(url) {
        if (url) {
            dlBtn.href = url;
            dlBtn.classList.remove('disabled');
            dlBtn.setAttribute('aria-disabled', 'false');
        } else {
            dlBtn.href = '#';
            dlBtn.classList.add('disabled');
            dlBtn.setAttribute('aria-disabled', 'true');
        }
    }

    function showPreviewStatus(message, isError = false) {
        revokeCurrentObjectUrl();
        qrcodeContainer.style.backgroundColor = '';
        qrcodeContainer.innerHTML = '';
        const status = document.createElement('p');
        status.className = isError ? 'qr-status is-error' : 'qr-status';
        status.textContent = message;
        qrcodeContainer.appendChild(status);
        setDownloadState(null);
    }

    async function updateLivePreview() {
        clearTimeout(debounceTimer);
        const finalData = getActiveInputData();
        const currentSeq = ++renderSequence;

        if (!finalData.trim()) {
            showPreviewStatus('Enter a URL or custom text above to preview your QR code.');
            return;
        }

        if (typeof QRCodeStyling === 'undefined') {
            showPreviewStatus('QR generator library failed to load. Please refresh the page.', true);
            return;
        }

        try {
            const options = buildQrOptions(finalData);
            const qrCodeInstance = new QRCodeStyling(options);
            const blob = await qrCodeInstance.getRawData('png');

            if (currentSeq !== renderSequence) {
                return;
            }

            if (!blob) {
                showPreviewStatus('Unable to generate QR code for the current input.', true);
                return;
            }

            const objectUrl = URL.createObjectURL(blob);
            revokeCurrentObjectUrl();
            currentObjectUrl = objectUrl;

            const img = document.createElement('img');
            img.src = objectUrl;
            img.alt = 'Generated QR code';
            qrcodeContainer.style.backgroundColor = bgColorInput.value;
            qrcodeContainer.innerHTML = '';
            qrcodeContainer.appendChild(img);
            setDownloadState(objectUrl);
        } catch (err) {
            if (currentSeq !== renderSequence) {
                return;
            }
            showPreviewStatus('Unable to generate QR code. Input may be too long or invalid.', true);
        }
    }

    function schedulePreview(delay = 100) {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
            updateLivePreview();
        }, delay);
    }

    modeRadios.forEach((radio) => {
        radio.addEventListener('change', (e) => toggleInputs(e.target.value));
    });

    styleRadios.forEach((radio) => {
        radio.addEventListener('change', (e) => toggleStyleTabs(e.target.value));
    });

    urlInput.addEventListener('input', () => schedulePreview());
    textMainInput.addEventListener('input', () => schedulePreview());
    textExtraInput.addEventListener('input', () => schedulePreview());

    colorInput.addEventListener('input', (e) => {
        colorHex.textContent = e.target.value;
        schedulePreview(50);
    });
    colorInput.addEventListener('change', (e) => {
        colorHex.textContent = e.target.value;
        updateLivePreview();
    });

    bgColorInput.addEventListener('input', (e) => {
        bgColorHex.textContent = e.target.value;
        schedulePreview(50);
    });
    bgColorInput.addEventListener('change', (e) => {
        bgColorHex.textContent = e.target.value;
        updateLivePreview();
    });

    dlBtn.addEventListener('click', (e) => {
        if (dlBtn.classList.contains('disabled')) {
            e.preventDefault();
        }
    });

    genBtn.addEventListener('click', () => {
        const finalData = getActiveInputData();
        if (!finalData.trim()) {
            showPreviewStatus('Please enter a URL or primary message to generate a QR code.', true);
            const mode = document.querySelector('input[name="mode"]:checked').value;
            (mode === 'url' ? urlInput : textMainInput).focus();
            return;
        }
        updateLivePreview();
    });

    themeBtn.addEventListener('click', () => {
        isDark = !isDark;
        document.body.classList.toggle('dark-theme', isDark);
        themeBtn.textContent = isDark ? 'Light Mode' : 'Dark Mode';
    });

    updateLivePreview();
})();
