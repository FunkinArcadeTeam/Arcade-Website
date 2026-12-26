// ==========================================
// DOWNLOAD DATA
// ==========================================

const desktopDownloads = [
    {
        name: "WINDOWS",
        type: "windows",
        size: "1.2GB",
        link: ""
    },
    {
        name: "LINUX",
        type: "linux",
        size: "1.2GB",
        link: ""
    },
    {
        name: "MACOS",
        type: "ios",
        size: "1.2GB",
        link: ""
    }
];

const mobileDownloads = [
    {
        name: "ANDROID",
        type: "android",
        size: "850MB",
        link: ""
    },
    {
        name: "IOS",
        type: "ios",
        size: "850MB",
        link: ""
    }
];

// ==========================================
// BUTTON GENERATOR
// ==========================================

function createDownloadButton(device) {
    const link = document.createElement("a");

    link.className = "yellow-button";
    link.href = device.link;
    link.target = "_blank";
    link.rel = "noopener noreferrer";

    link.innerHTML = `
        <div class="devicelogo ${device.type}"></div>

        <div class="yb-txt">
            <h4>${device.name}</h4>
            <span>${device.size}</span>
        </div>
    `;

    return link;
}

// ==========================================
// RENDER DOWNLOADS
// ==========================================

function renderDownloads(downloads, container) {
    if (!container) return;

    container.replaceChildren();

    downloads.forEach(device => {
        container.appendChild(
            createDownloadButton(device)
        );
    });
}

// ==========================================
// PAGE INITIALIZATION
// ==========================================

export function downloadJS() {
    const desktopContainer = document.querySelector(
        ".downloadsbtn.desktop"
    );

    const mobileContainer = document.querySelector(
        ".downloadsbtn.mobile"
    );

    renderDownloads(desktopDownloads, desktopContainer);
    renderDownloads(mobileDownloads, mobileContainer);
}