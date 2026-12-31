// ==========================================
// CONFIGURATION
// ==========================================

const IS_PRODUCTION =
    location.hostname === "funkinarcadeteam.github.io";

const BASE_PATH = IS_PRODUCTION
    ? "/Arcade-Website/"
    : "/";

// ==========================================
// GLOBAL PATH UTILITIES
// ==========================================

const ASSET_BASE_PATH = IS_PRODUCTION
    ? BASE_PATH
    : "/src/";

function normalizePath(path = "") {
    return String(path).replace(/^\/+/, "");
}

window.BASE_PATH = BASE_PATH;

window.sitePath = (path = "") => {
    const normalized = normalizePath(path);

    return normalized
        ? `${BASE_PATH}${normalized}`
        : BASE_PATH;
};

window.assetPath = (path = "") => {
    const normalized = normalizePath(path)
        .replace(/^src\//, "");

    return `${ASSET_BASE_PATH}${normalized}`;
};

const BUILD_VERSION =
    document.documentElement.dataset.buildVersion;

const ASSET_VERSION =
    BUILD_VERSION && !BUILD_VERSION.includes("__")
        ? BUILD_VERSION
        : "dev";

const PAGES_URL = IS_PRODUCTION
    ? `${BASE_PATH}data/pages.json?v=${ASSET_VERSION}`
    : `/src/data/pages.json?v=${ASSET_VERSION}`;

const POSTS_URL = IS_PRODUCTION
    ? `${BASE_PATH}data/posts.json?v=${ASSET_VERSION}`
    : `/src/data/posts.generated.json?v=${ASSET_VERSION}`;

// ==========================================
// ELEMENTS
// ==========================================

const app = document.getElementById("app");

let pages = {};
let posts = [];

let currentRoute = 0;

// ==========================================
// LOAD CONFIGURATION
// ==========================================

async function loadJSON(url) {
    const response = await fetch(url);

    if (!response.ok) {
        throw new Error(`Unable to load ${url}`);
    }

    return response.json();
}

async function loadPages() {
    pages = await loadJSON(PAGES_URL);
}

async function loadPosts() {
    if (posts.length) return;

    posts = await loadJSON(POSTS_URL);
}

// ==========================================
// PATH UTILITIES
// ==========================================

function getRoutePath() {
    let pathname = decodeURI(location.pathname);

    if (pathname.startsWith(BASE_PATH)) {
        pathname = pathname.slice(BASE_PATH.length);
    }

    pathname = pathname.replace(/^\/+|\/+$/g, "");

    return pathname ? `/${pathname}/` : "/";
}

function getPage(pathname) {
    return Object.entries(pages).find(([id, page]) => {
        if (id === "404") return false;

        const route = page.path === "/"
            ? "/"
            : `/${page.path.replace(/^\/+|\/+$/g, "")}/`;

        return route === pathname;
    });
}

function getArticle(pathname) {
    const match = pathname.match(/^\/blog\/([^/]+)\/$/);

    if (!match) return null;

    const id = match[1];

    return posts.find(post => post.id === id) ?? null;
}

// ==========================================
// PAGE METADATA
// ==========================================

function updateMetadata(page) {
    const siteURL = IS_PRODUCTION
        ? "https://funkinarcadeteam.github.io"
        : location.origin;

    const canonicalPath = page.path === "/"
        ? ""
        : page.path.replace(/^\/+|\/+$/g, "") + "/";

    const canonicalURL = `${siteURL}${BASE_PATH}${canonicalPath}`;

    // IMAGE

    const imagePath = typeof page.image === "string"
        ? page.image.trim()
        : "";

    const imageURL = imagePath
        ? new URL(
            imagePath
                .replace(/^\/src\//, "/")
                .replace(/^\/+/, ""),
            `${siteURL}${BASE_PATH}`
        ).href
        : null;

    document.title = page.title;

    const metadata = {
        description: page.description,
        "itemprop:name": page.title,
        "itemprop:description": page.description,
        "og:type": page.ogType || "website",
        "og:title": page.title,
        "og:description": page.description,
        "og:url": canonicalURL,
        "twitter:card": "summary_large_image",
        "twitter:title": page.title,
        "twitter:description": page.description
    };

    if (imageURL) {
        metadata["og:image"] = imageURL;
        metadata["twitter:image"] = imageURL;
    }

    for (const [name, content] of Object.entries(metadata)) {
        const isProperty = name.startsWith("og:");
        const isItemprop = name.startsWith("itemprop:");

        const attribute = isProperty
            ? "property"
            : isItemprop
                ? "itemprop"
                : "name";

        const key = isProperty || isItemprop
            ? name.split(":")[1]
            : name;

        let element = document.head.querySelector(
            `meta[${attribute}="${key}"]`
        );

        if (!element) {
            element = document.createElement("meta");
            element.setAttribute(attribute, key);
            document.head.appendChild(element);
        }

        element.setAttribute("content", content);
    }

    // REMOVE IMAGE METADATA WHEN NO IMAGE EXISTS

    if (!imageURL) {
        document.head.querySelector(
            'meta[property="og:image"]'
        )?.remove();

        document.head.querySelector(
            'meta[name="twitter:image"]'
        )?.remove();
    }

    // CANONICAL

    let canonical = document.head.querySelector(
        'link[rel="canonical"]'
    );

    if (!canonical) {
        canonical = document.createElement("link");
        canonical.rel = "canonical";
        document.head.appendChild(canonical);
    }

    canonical.href = canonicalURL;
}

// ==========================================
// PAGE SCRIPT
// ==========================================

async function loadPageScript(script, pageID, context = {}) {
    if (!script) return;

    const moduleURL = IS_PRODUCTION
        ? `${BASE_PATH}js/pages/${script}?v=${ASSET_VERSION}`
        : `/src/js/pages/${script}?v=${ASSET_VERSION}`;

    const pageModule = await import(moduleURL);

    const pageFunction =
        pageModule.default ??
        pageModule[`${pageID}JS`];

    if (typeof pageFunction === "function") {
        await pageFunction(context);
    }
}

// ==========================================
// PAGE LOADER
// ==========================================

async function router() {
    const routeID = ++currentRoute;

    const pathname = getRoutePath();

    const matchedPage = getPage(pathname);

    let pageID;
    let page;
    let context = {};

    // --------------------------------------
    // STATIC PAGE
    // --------------------------------------

    if (matchedPage) {
        pageID = matchedPage[0];
        page = matchedPage[1];
    }

    // --------------------------------------
    // BLOG ARTICLE
    // --------------------------------------

    else if (pathname.startsWith("/blog/")) {
        const articleID = getArticle(pathname);

        if (articleID) {
            pageID = "article";

            page = {
                path: pathname,
                html: "article.html",
                script: "article.js",
                title: `${articleID.title} | Friday Night Funkin’ ARCADE Blog`,
                description: articleID.description,
                ogType: "article",
                image: articleID.image,
                author: articleID.author
            };

            context.post = articleID;
        }
    }

    // --------------------------------------
    // 404
    // --------------------------------------

    if (!page) {
        pageID = "404";
        page = pages["404"];
    }

    if (!page) {
        console.error("404 page is not configured in pages.json.");
        return;
    }

    try {
        updateMetadata(page);

        const PAGE_URL = IS_PRODUCTION
            ? `${BASE_PATH}pages/${page.html}?v=${ASSET_VERSION}`
            : `/src/pages/${page.html}?v=${ASSET_VERSION}`;

        const response = await fetch(PAGE_URL);

        if (!response.ok) {
            throw new Error(`Failed to load ${page.html}`);
        }

        const html = await response.text();

        if (routeID !== currentRoute) return;

        app.innerHTML = html;

        await loadPageScript(
            page.script,
            pageID,
            context
        );

        if (routeID !== currentRoute) return;

        if (
            typeof highlightCurrent === "function" &&
            typeof CURRENTSOUNDTRACK !== "undefined"
        ) {
            highlightCurrent(CURRENTSOUNDTRACK);
        }

        // SCROLL TO TOP

        window.scrollTo({
            top: 0,
            left: 0,
            behavior: "instant"
        });

    } catch (error) {
        console.error("Router error:", error);

        if (routeID !== currentRoute) return;

        document.title = "Error | Friday Night Funkin’ ARCADE";

        app.innerHTML = `
            <div class="error-page">
                <img src="${BASE_PATH}assets/error.png">
                <h1>Something went wrong.</h1>
                <p>Unable to load this page.</p>
                <a href="${BASE_PATH}" data-spa>
                    Return Home
                </a>
            </div>
        `;
    }
}

// ==========================================
// SPA NAVIGATION
// ==========================================

window.addEventListener("click", event => {
    const link = event.target.closest("a[data-spa]");

    if (!link) return;

    if (
        event.button !== 0 ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        event.metaKey
    ) return;

    if (link.origin !== location.origin) return;

    if (link.target && link.target !== "_self") return;

    if (link.hasAttribute("download")) return;

    const url = new URL(link.href);

    if (!url.pathname.startsWith(BASE_PATH)) return;

    event.preventDefault();

    if (
        url.pathname === location.pathname &&
        url.search === location.search &&
        url.hash === location.hash
    ) return;

    history.pushState({}, "", url);

    router();
});

// ==========================================
// BROWSER NAVIGATION
// ==========================================

window.addEventListener("popstate", router);

// ==========================================
// INITIALIZATION
// ==========================================

async function initializeRouter() {
    try {
        await Promise.all([
            loadPages(),
            loadPosts()
        ]);

        await router();

    } catch (error) {
        console.error(
            "Router initialization failed:",
            error
        );
    }
}

initializeRouter();