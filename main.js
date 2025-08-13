// DOM element references
const fileInput = document.getElementById('fileInput');
const base64Output = document.getElementById('base64Output');
const copyButton = document.getElementById('copyButton');
const base64Input = document.getElementById('base64Input');
const fileNameInput = document.getElementById('fileName');
const downloadButton = document.getElementById('downloadButton');

// Function to show a message in a non-obtrusive way
function showMessage(message, isError = false) {
    const messageBox = document.createElement('div');
    messageBox.textContent = message;
    messageBox.className = `fixed bottom-4 left-1/2 -translate-x-1/2 px-6 py-3 rounded-full shadow-lg text-white font-semibold transition-all duration-300 transform translate-y-2 opacity-0 z-50 ${isError ? 'bg-red-500' : 'bg-gray-800'}`;
    document.body.appendChild(messageBox);

    // Animate in
    setTimeout(() => {
        messageBox.style.transform = 'translate(-50%, 0)';
        messageBox.style.opacity = '1';
    }, 10);

    // Animate out and remove
    setTimeout(() => {
        messageBox.style.transform = 'translate(-50%, 20px)';
        messageBox.style.opacity = '0';
        setTimeout(() => messageBox.remove(), 300);
    }, 3000);
}

// --- ENCODING LOGIC (File to Base64 Text) ---
fileInput.addEventListener('change', (event) => {
    const file = event.target.files[0];
    if (!file) {
        return;
    }

    const reader = new FileReader();

    // When the file is loaded, this callback is executed
    reader.onload = (e) => {
        const dataUrl = e.target.result;
        
        // The data URL looks like: data:application/pdf;base64,JVBERi0xLjQKJ...
        // We need to remove the prefix to get just the Base64 string.
        const base64String = dataUrl.split(',')[1];
        base64Output.value = base64String;

        copyButton.disabled = false;
        showMessage('File has been encoded to text.');
    };

    // Read the file as a data URL
    reader.readAsDataURL(file);
});

// Copy the output text to clipboard
copyButton.addEventListener('click', () => {
    // Check if the old `document.execCommand` is available
    if (document.execCommand) {
        base64Output.select();
        try {
            document.execCommand('copy');
            showMessage('Copied to clipboard!');
        } catch (err) {
            showMessage('Failed to copy. Please copy manually.', true);
            console.error('Copy command failed:', err);
        }
    } else {
        showMessage('Your browser does not support the copy command. Please copy manually.', true);
    }
});

// --- DECODING LOGIC (Base64 Text to File) ---
base64Input.addEventListener('input', () => {
    // Enable/disable the download button based on whether there's text in the input
    downloadButton.disabled = base64Input.value.trim() === '';
});

fileNameInput.addEventListener('input', () => {
    // Also enable/disable the download button based on whether there's a filename
    downloadButton.disabled = base64Input.value.trim() === '' || fileNameInput.value.trim() === '';
});

downloadButton.addEventListener('click', () => {
    const base64String = base64Input.value.trim();
    const fileName = fileNameInput.value.trim();

    if (!base64String) {
        showMessage('Please paste some encoded text first.', true);
        return;
    }
    if (!fileName) {
        showMessage('Please enter a file name.', true);
        return;
    }

    // A common issue is the user might copy the full data URL prefix
    // We'll strip it if it exists to make it more user-friendly
    let data = base64String;
    let mimeType = 'application/octet-stream'; // Default MIME type

    // Check if the input contains a full data URL, e.g., 'data:image/png;base64,iVBOR...'
    const dataUrlParts = base64String.match(/^data:(.*?);base64,(.*)$/);
    if (dataUrlParts && dataUrlParts.length === 3) {
        mimeType = dataUrlParts[1];
        data = dataUrlParts[2];
    }

    // Convert the Base64 string to a binary blob
    try {
        // Decode the Base64 string
        const binaryString = atob(data);
        const len = binaryString.length;
        const bytes = new Uint8Array(len);
        
        // Convert binary string to a Uint8Array
        for (let i = 0; i < len; i++) {
            bytes[i] = binaryString.charCodeAt(i);
        }

        // Create a Blob from the array of bytes
        const blob = new Blob([bytes], { type: mimeType });

        // Create a temporary anchor element to trigger the download
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = fileName; // Set the filename for the download
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        showMessage(`File "${fileName}" has been downloaded.`);
    } catch (err) {
        showMessage('Invalid Base64 string. Please check the input.', true);
        console.error('Decoding failed:', err);
    }
});
