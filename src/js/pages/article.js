
const IS_PRODUCTION = location.hostname === "funkinarcadeteam.github.io";

const POSTS_URL = IS_PRODUCTION
    ? new URL("data/posts.json", document.baseURI)
    : new URL("src/data/posts.generated.json", document.baseURI);

const BLOG_URL = new URL("blog/", document.baseURI).pathname;

let xScriptPromise = null;

// ==========================================
// UTILITIES
// ==========================================

function escapeHTML(value = "") {
    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}

function getAssetURL(path) {
    if (!path) return "";

    return new URL(
        String(path).replace(/^\/+/, ""),
        document.baseURI
    ).href;
}

function formatDate(date) {
    const parsedDate = new Date(`${date}T12:00:00`);

    if (Number.isNaN(parsedDate.getTime())) {
        return date;
    }

    return parsedDate.toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric"
    });
}

// ==========================================
// HIGHLIGHT.JS
// ==========================================

function highlightCode(container) {
    if (!window.hljs) {
        console.warn("Highlight.js has not been loaded.");
        return;
    }

    container.querySelectorAll(
        ".blog-content pre code"
    ).forEach(block => {
        if (block.dataset.highlighted === "yes") {
            return;
        }

        window.hljs.highlightElement(block);
    });
}

// ==========================================
// TABLE OF CONTENTS
// ==========================================

function createTOC(items = []) {
    if (!items.length) return "";

    return `
        <details class="article-toc">
            <summary class="article-toc-heading">
                <span>TABLE OF CONTENTS</span>
                <span class="article-toc-icon" aria-hidden="true"></span>
            </summary>

            <nav aria-label="Table of contents">
                <ol>
                    ${items.map(item => `
                        <li class="article-toc-level-${item.level}">
                            <a href="${location.pathname}#${encodeURIComponent(item.id)}">
                                ${escapeHTML(item.title)}
                            </a>
                        </li>
                    `).join("")}
                </ol>
            </nav>
        </details>
    `;
}

// ==========================================
// ARTICLE RENDERING
// ==========================================

function createArticle(post) {
    const categories = (post.categories ?? [])
        .map(category => `
            <span class="article-category">
                ${escapeHTML(category)}
            </span>
        `)
        .join("");

    const cover = post.image
        ? `
            <div class="article-cover">
                <img
                    src="${escapeHTML(getAssetURL(post.image))}"
                    alt="${escapeHTML(post.title)}"
                >
            </div>
        `
        : "";

    return `
        <article class="article-container">

            ${cover}

            <header class="article-header">

                <div class="article-categories">
                    ${categories}
                </div>

                <h1>${escapeHTML(post.title)}</h1>

                <div class="article-meta">
                    <span>${escapeHTML(post.readingTime)} MINUTE READ</span>
                    <span class="article-meta-divider"></span>
                    <span>PUBLISHED ON: ${escapeHTML(formatDate(post.date))}</span>
                </div>

                <p class="article-description">
                    ${escapeHTML(post.description)}
                </p>

                <div class="article-author">
                    <span>BY</span>
                    <strong>${escapeHTML(post.author)}</strong>
                </div>

            </header>

            ${createTOC(post.toc)}

            <div class="article-content blog-content">
                ${post.html}
                <p><a href="${window.sitePath("blog/")}" data-spa>Back to the blog</a></p>
            </div>

        </article>
    `;
}

// ==========================================
// X / TWITTER EMBEDS
// ==========================================

function loadXEmbeds(container) {
    if (!container.querySelector(".blog-embed-x")) {
        return;
    }

    if (window.twttr?.widgets) {
        window.twttr.widgets.load(container);
        return;
    }

    if (!xScriptPromise) {
        xScriptPromise = new Promise((resolve, reject) => {
            const existingScript = document.getElementById(
                "x-widgets-script"
            );

            if (existingScript) {
                existingScript.addEventListener("load", resolve, {
                    once: true
                });

                existingScript.addEventListener("error", reject, {
                    once: true
                });

                if (window.twttr?.widgets) {
                    resolve();
                }

                return;
            }

            const script = document.createElement("script");

            script.id = "x-widgets-script";
            script.src = "https://platform.x.com/widgets.js";
            script.async = true;
            script.charset = "utf-8";

            script.onload = () => {
                if (window.twttr?.widgets) {
                    resolve();
                } else {
                    reject(
                        new Error(
                            "X widgets loaded, but twttr.widgets is unavailable."
                        )
                    );
                }
            };

            script.onerror = () => {
                reject(
                    new Error("Unable to load X widgets.")
                );
            };

            document.head.appendChild(script);
        });
    }

    xScriptPromise
        .then(() => {
            if (window.twttr?.widgets) {
                window.twttr.widgets.load(container);
            }
        })
        .catch(error => {
            console.error("Unable to load X embeds:", error);
        });
}

// ==========================================
// TABLE OF CONTENTS INTERACTIONS
// ==========================================

function setupTOC(container) {
    container.querySelectorAll(".article-toc a").forEach(link => {
        link.addEventListener("click", event => {
            event.preventDefault();

            const hash = link.getAttribute("href").split("#").pop();

            if (!hash) return;

            let id;

            try {
                id = decodeURIComponent(hash);
            } catch {
                id = hash;
            }

            const heading = document.getElementById(id);

            if (!heading || !container.contains(heading)) {
                return;
            }

            const toc = link.closest(".article-toc");

            if (toc) {
                toc.open = false;
            }

            history.replaceState(
                null,
                "",
                `${location.pathname}${location.search}#${encodeURIComponent(id)}`
            );

            heading.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });

            heading.classList.add("article-heading-target");

            window.setTimeout(() => {
                heading.classList.remove("article-heading-target");
            }, 1800);
        });
    });
}

// ==========================================
// INITIALIZE ARTICLE
// ==========================================

export async function articleJS(context = {}) {
    const container = document.getElementById("article-page");

    if (!container) return;

    try {
        const response = await fetch(POSTS_URL);

        if (!response.ok) {
            throw new Error("Unable to load posts.");
        }

        const posts = await response.json();

        if (!Array.isArray(posts)) {
            throw new Error("Invalid posts data.");
        }

        const currentPost = context.post ??
            posts.find(post => {
                const pathname = decodeURIComponent(
                    location.pathname
                ).replace(/\/+$/, "");

                return pathname.endsWith(`/${post.id}`);
            });

        if (!currentPost) {
            throw new Error("Article not found.");
        }

        container.innerHTML = createArticle(currentPost);

        document.title =
            `${currentPost.title} | Friday Night Funkin’ ARCADE Blog`;

        highlightCode(container);
        setupTOC(container);
        loadXEmbeds(container);

    } catch (error) {
        console.error("Article error:", error);

        container.innerHTML = `
            <div class="article-error">
                <h1>Article not found.</h1>

                <a href="${BLOG_URL}" data-spa>
                    RETURN TO THE BLOG
                </a>
            </div>
        `;
    }
}
