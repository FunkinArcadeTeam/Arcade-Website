import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import matter from "gray-matter";
import { marked } from "marked";

// ==========================================
// CONFIGURATION
// ==========================================

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ROOT = path.resolve(__dirname, "../..");

const SOURCE = path.join(ROOT, "src");
const DIST = path.join(ROOT, "dist");

const CONTENT = path.join(ROOT, "content");
const BLOGS = path.join(CONTENT, "blogs");

const BASE_PATH = "/Arcade-Website/";
const SITE_URL = "https://funkinarcadeteam.github.io";

const PAGES_FILE = path.join(SOURCE, "data/pages.json");
const POSTS_FILE = path.join(CONTENT, "posts.json");
const INDEX_FILE = path.join(ROOT, "index.html");

const ARTICLE_SUFFIX = " | Friday Night Funkin’ ARCADE Blog";

// ==========================================
// BUILD VERSION
// ==========================================

// A new version is generated on every build.
const BUILD_VERSION = Date.now().toString(36);

// ==========================================
// UTILITIES
// ==========================================

function escapeHTML(value = "") {
    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll('"', "&quot;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll("'", "&#039;");
}

function normalizeRoute(route) {
    if (route === "/") return "/";

    return `/${route.replace(/^\/+|\/+$/g, "")}/`;
}

function getPublicPath(filePath) {
    let normalized = String(filePath ?? "")
        .replace(/^\/src\//, "/")
        .replace(/^\/+/, "");

    const base = BASE_PATH.replace(/^\/+|\/+$/g, "");

    if (normalized.startsWith(`${base}/`)) {
        return `/${normalized}`;
    }

    return `${BASE_PATH}${normalized}`;
}

function getPublicURL(filePath) {
    return `${SITE_URL}${getPublicPath(filePath)}`;
}

function getCanonicalURL(page) {
    return getPublicURL(normalizeRoute(page.path));
}

function slugify(value) {
    return String(value)
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "") || "section";
}

function getPlainText(html) {
    return String(html)
        .replace(/<[^>]*>/g, "")
        .replaceAll("&amp;", "&")
        .replaceAll("&lt;", "<")
        .replaceAll("&gt;", ">")
        .replaceAll("&quot;", '"')
        .replaceAll("&#039;", "'");
}

function getReadingTime(content) {
    const words = String(content)
        .replace(/```[\s\S]*?```/g, "")
        .replace(/<[^>]*>/g, "")
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .length;

    return Math.max(1, Math.ceil(words / 90));
}

// ==========================================
// HTML PATHS
// ==========================================

function rewritePublicPaths(html) {
    let result = String(html).replaceAll(
        "/src/",
        BASE_PATH
    );

    result = result.replace(
        /(href|src)=["']\/(?!\/|Arcade-Website\/)([^"']*)["']/g,
        (_, attribute, value) => {
            return `${attribute}="${BASE_PATH}${value}"`;
        }
    );

    return result;
}

// ==========================================
// SEO GENERATOR
// ==========================================

function generateSEO(page) {
    const title = escapeHTML(page.title);
    const description = escapeHTML(page.description);

    const canonical = escapeHTML(getCanonicalURL(page));

    const image = page.image
        ? escapeHTML(getPublicURL(page.image))
        : null;

    return `
    <title>${title}</title>

    <meta name="description" content="${description}">
    <meta itemprop="name" content="${title}">
    <meta itemprop="description" content="${description}">
    <meta name="author" content="${escapeHTML(page.author ?? "Deco Worcman")}">

    <meta property="og:type" content="${escapeHTML(page.ogType || "website")}">
    <meta property="og:title" content="${title}">
    <meta property="og:description" content="${description}">
    <meta property="og:url" content="${canonical}">
    ${image ? `<meta property="og:image" content="${image}">` : ""}

    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${title}">
    <meta name="twitter:description" content="${description}">
    ${image ? `<meta name="twitter:image" content="${image}">` : ""}

    <link rel="canonical" href="${canonical}">
    `.trim();
}

// ==========================================
// HTML GENERATOR
// ==========================================

function generateHTML(template, page, appContent = "") {
    const seo = generateSEO(page);

    let html = template.replace(
        /<!-- SEO:START -->[\s\S]*?<!-- SEO:END -->/,
        seo
    );

    // Replace the build version placeholder.
    html = html.replaceAll(
        "__BUILD_VERSION__",
        BUILD_VERSION
    );

    html = html.replace(
        /<base\s+href=["'][^"']*["']\s*\/?>/i,
        `<base href="${BASE_PATH}">`
    );

    html = html.replace(
        /(<article\s+class=["']content["']\s+id=["']app["']\s*>)[\s\S]*?(<\/article>)/i,
        (_, opening, closing) => {
            return `${opening}\n${appContent}\n${closing}`;
        }
    );

    return rewritePublicPaths(html);
}

// ==========================================
// EMBED PROCESSOR
// ==========================================

function processEmbeds(content) {
    const embeds = [];

    let result = content.replace(
        /^:::(youtube|soundcloud|video|x)[ \t]+([^\r\n]+)[ \t]*\r?\n[ \t]*:::[ \t]*$/gm,
        (match, type, rawValue) => {
            const value = rawValue.trim();
            let html = "";

            // YOUTUBE

            if (type === "youtube") {
                if (!/^[A-Za-z0-9_-]+$/.test(value)) {
                    return match;
                }

                html = `
                    <div class="blog-embed blog-embed-video">
                        <iframe
                            src="https://www.youtube-nocookie.com/embed/${value}"
                            title="YouTube video"
                            loading="lazy"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                            allowfullscreen
                        ></iframe>
                    </div>
                `;
            }

            // SOUNDCLOUD

            else if (type === "soundcloud") {
                if (!/^https:\/\/[^\s]+$/.test(value)) {
                    return match;
                }

                html = `
                    <div class="blog-embed blog-embed-audio">
                        <iframe
                            src="https://w.soundcloud.com/player/?url=${encodeURIComponent(value)}"
                            title="SoundCloud player"
                            loading="lazy"
                            allow="autoplay"
                        ></iframe>
                    </div>
                `;
            }

            // LOCAL VIDEO

            else if (type === "video") {
                if (!/^\/[^\s]+$/.test(value)) {
                    return match;
                }

                html = `
                    <div class="blog-embed blog-embed-local-video">
                        <video controls preload="metadata">
                            <source src="${escapeHTML(value)}">
                            Your browser does not support HTML video.
                        </video>
                    </div>
                `;
            }

            // X / TWITTER

            else if (type === "x") {
                if (!/^https:\/\/(?:x\.com|twitter\.com)\/[^\s]+$/.test(value)) {
                    return match;
                }

                html = `
                    <div class="blog-embed-x">
                        <blockquote class="twitter-tweet">
                            <a href="${escapeHTML(value)}" target="_blank" rel="noopener noreferrer">
                                View this post on X
                            </a>
                        </blockquote>
                    </div>
                `;
            }

            const placeholder = `ARCADEEMBEDPLACEHOLDER${embeds.length}END`;

            embeds.push({
                placeholder,
                html
            });

            return `\n\n${placeholder}\n\n`;
        }
    );

    return {
        content: result,
        embeds
    };
}

// ==========================================
// MARKDOWN HEADINGS AND TOC
// ==========================================

function addHeadingIDs(html) {
    const usedIDs = new Map();
    const toc = [];

    const result = html.replace(
        /<h([2-6])([^>]*)>([\s\S]*?)<\/h\1>/gi,
        (match, level, attributes, content) => {
            const title = getPlainText(content).trim();
            const baseID = slugify(title);

            const count = usedIDs.get(baseID) ?? 0;

            usedIDs.set(baseID, count + 1);

            const id = count === 0
                ? baseID
                : `${baseID}-${count + 1}`;

            const cleanAttributes = attributes.replace(
                /\s+id=(["']).*?\1/i,
                ""
            );

            toc.push({
                id,
                title,
                level: Number(level)
            });

            return `<h${level}${cleanAttributes} id="${id}">${content}</h${level}>`;
        }
    );

    return {
        html: result,
        toc
    };
}

// ==========================================
// ARTICLE TABLE OF CONTENTS
// ==========================================

function renderTOC(post) {
    if (!post.toc?.length) return "";

    const articleURL = `${BASE_PATH}blog/${encodeURIComponent(post.id)}/`;

    return `
        <details class="article-toc">
            <summary class="article-toc-heading">
                <span>TABLE OF CONTENTS</span>
                <span class="article-toc-icon" aria-hidden="true"></span>
            </summary>

            <nav aria-label="Table of contents">
                <ol>
                    ${post.toc.map(item => `
                        <li class="article-toc-level-${item.level}">
                            <a href="${articleURL}#${encodeURIComponent(item.id)}">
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

function renderArticle(post) {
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
                    src="${escapeHTML(post.image)}"
                    alt="${escapeHTML(post.title)}"
                >
            </div>
        `
        : "";

    return `
        <section class="article-page" id="article-page">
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
                        <span>PUBLISHED ON: ${escapeHTML(post.dateLabel)}</span>
                    </div>

                    <p class="article-description">
                        ${escapeHTML(post.description)}
                    </p>

                    <div class="article-author">
                        <span>BY</span>
                        <strong>${escapeHTML(post.author)}</strong>
                    </div>

                </header>

                ${renderTOC(post)}

                <div class="article-content blog-content">
                    ${post.html}
                    <p><a href="${getPublicPath("/blog/")}" data-spa>Back to the blog</a></p>
                </div>

            </article>
        </section>
    `;
}

// ==========================================
// LOAD BLOG POSTS
// ==========================================

async function loadPosts() {
    const index = JSON.parse(
        await fs.readFile(POSTS_FILE, "utf8")
    );

    if (!Array.isArray(index)) {
        throw new Error("content/posts.json must contain an array.");
    }

    const posts = [];
    const usedIDs = new Set();

    for (const entry of index) {
        if (!entry.id || !entry.file) {
            throw new Error("Every post needs an id and a file.");
        }

        if (!/^[a-z0-9-]+$/i.test(entry.id)) {
            throw new Error(`Invalid post ID: ${entry.id}`);
        }

        if (usedIDs.has(entry.id)) {
            throw new Error(`Duplicate post ID: ${entry.id}`);
        }

        usedIDs.add(entry.id);

        const filePath = path.resolve(BLOGS, entry.file);

        if (
            !filePath.startsWith(`${BLOGS}${path.sep}`) ||
            path.extname(filePath).toLowerCase() !== ".md"
        ) {
            throw new Error(`Invalid Markdown path: ${entry.file}`);
        }

        const source = await fs.readFile(filePath, "utf8");
        const parsed = matter(source);

        const metadata = parsed.data;
        const rawContent = parsed.content;

        if (
            !metadata.title ||
            !metadata.description ||
            !metadata.date
        ) {
            throw new Error(
                `Missing title, description or date in ${entry.file}`
            );
        }

        const date = new Date(`${metadata.date}T12:00:00`);

        if (Number.isNaN(date.getTime())) {
            throw new Error(`Invalid date in ${entry.file}`);
        }

        const categories = Array.isArray(metadata.categories)
            ? metadata.categories.map(String)
            : [];

        const image = metadata.image
            ? String(metadata.image).trim() || null
            : null;

        const processedContent = processEmbeds(rawContent);

        let markdownHTML = marked.parse(
            processedContent.content,
            {
                gfm: true,
                breaks: false
            }
        );

        for (const embed of processedContent.embeds) {
            markdownHTML = markdownHTML.replaceAll(
                `<p>${embed.placeholder}</p>`,
                embed.html
            );
        }

        const headingResult = addHeadingIDs(markdownHTML);

        const post = {
            id: entry.id,
            title: String(metadata.title),
            description: String(metadata.description),
            date: String(metadata.date),
            dateTimestamp: date.getTime(),
            dateLabel: date.toLocaleDateString("en-US", {
                year: "numeric",
                month: "long",
                day: "numeric"
            }),
            image,
            author: String(
                metadata.author ?? "Funkin' Arcade Team"
            ),
            categories,
            readingTime: getReadingTime(rawContent),
            toc: headingResult.toc,
            html: headingResult.html
        };

        posts.push(post);
    }

    posts.sort((a, b) => {
        return b.dateTimestamp - a.dateTimestamp;
    });

    return posts;
}

// ==========================================
// REWRITE COPIED HTML FILES
// ==========================================

async function rewriteCopiedHTML(directory) {
    const entries = await fs.readdir(directory, {
        withFileTypes: true
    });

    for (const entry of entries) {
        const filePath = path.join(directory, entry.name);

        if (entry.isDirectory()) {
            await rewriteCopiedHTML(filePath);
            continue;
        }

        if (path.extname(entry.name).toLowerCase() !== ".html") {
            continue;
        }

        const html = await fs.readFile(filePath, "utf8");

        await fs.writeFile(
            filePath,
            rewritePublicPaths(html)
        );

        console.log(`Rewritten: ${path.relative(DIST, filePath)}`);
    }
}

// ==========================================
// COPY PUBLIC FILES
// ==========================================

async function copyPublicFiles() {
    const folders = [
        "assets",
        "favicon",
        "css",
        "js",
        "pages"
    ];

    for (const folder of folders) {
        const sourcePath = path.join(SOURCE, folder);
        const destinationPath = path.join(DIST, folder);

        try {
            await fs.access(sourcePath);

            await fs.cp(sourcePath, destinationPath, {
                recursive: true
            });

            console.log(`Copied: src/${folder}`);
        } catch (error) {
            if (error.code !== "ENOENT") throw error;
        }
    }

    // Rewrite root-relative paths in copied page fragments for GitHub Pages.
    const pagesDirectory = path.join(DIST, "pages");

    try {
        await fs.access(pagesDirectory);
        await rewriteCopiedHTML(pagesDirectory);
    } catch (error) {
        if (error.code !== "ENOENT") throw error;
    }

    await fs.mkdir(path.join(DIST, "data"), {
        recursive: true
    });

    await fs.copyFile(
        PAGES_FILE,
        path.join(DIST, "data/pages.json")
    );

    console.log("Copied: src/data/pages.json");
}

// ==========================================
// GENERATE BLOG DATA
// ==========================================

async function generateBlogData(posts) {
    const localPosts = posts.map(post => ({
        ...post
    }));

    const publicPosts = posts.map(post => ({
        ...post,
        image: post.image
            ? post.image.replace(/^\/src\//, "/")
            : null,
        html: rewritePublicPaths(post.html)
    }));

    const localDirectory = path.join(SOURCE, "data");

    await fs.mkdir(localDirectory, {
        recursive: true
    });

    await fs.writeFile(
        path.join(localDirectory, "posts.generated.json"),
        JSON.stringify(localPosts, null, 2)
    );

    await fs.writeFile(
        path.join(DIST, "data/posts.json"),
        JSON.stringify(publicPosts, null, 2)
    );

    console.log(`Generated ${posts.length} blog posts.`);
}

// ==========================================
// GENERATE PAGE ROUTES
// ==========================================

async function generateRoutes(template, pages) {
    for (const [pageID, page] of Object.entries(pages)) {
        const html = generateHTML(template, page);

        if (pageID === "404") {
            await fs.writeFile(
                path.join(DIST, "404.html"),
                html
            );

            console.log("Generated: 404.html");
            continue;
        }

        const route = normalizeRoute(page.path);

        const outputDirectory = path.join(
            DIST,
            route.replace(/^\/|\/$/g, "")
        );

        const outputFile = page.path === "/"
            ? path.join(DIST, "index.html")
            : path.join(outputDirectory, "index.html");

        await fs.mkdir(path.dirname(outputFile), {
            recursive: true
        });

        await fs.writeFile(outputFile, html);

        console.log(`Generated: ${page.path}`);
    }
}

// ==========================================
// GENERATE ARTICLE ROUTES
// ==========================================

async function generateArticles(template, posts) {
    for (const post of posts) {
        const articlePage = {
            path: `/blog/${post.id}/`,
            title: `${post.title}${ARTICLE_SUFFIX}`,
            description: post.description,
            image: post.image,
            author: post.author,
            ogType: "article"
        };

        const appContent = renderArticle({
            ...post,
            image: post.image
                ? post.image.replace(/^\/src\//, BASE_PATH)
                : null,
            html: rewritePublicPaths(post.html)
        });

        const html = generateHTML(
            template,
            articlePage,
            appContent
        );

        const outputDirectory = path.join(
            DIST,
            "blog",
            post.id
        );

        await fs.mkdir(outputDirectory, {
            recursive: true
        });

        await fs.writeFile(
            path.join(outputDirectory, "index.html"),
            html
        );

        console.log(`Generated: /blog/${post.id}/`);
    }
}

// ==========================================
// VALIDATION
// ==========================================

function validatePages(pages) {
    for (const [id, page] of Object.entries(pages)) {
        if (
            !page.path ||
            !page.html ||
            !page.title ||
            !page.description ||
            !page.image
        ) {
            throw new Error(
                `Invalid page configuration: ${id}`
            );
        }

        if (id !== "404" && !page.path.startsWith("/")) {
            throw new Error(
                `Invalid route path for page: ${id}`
            );
        }
    }

    if (pages.blog?.path !== "/blog/") {
        throw new Error(
            'The blog page must use the "/blog/" route.'
        );
    }
}

// ==========================================
// BUILD
// ==========================================

async function generate() {
    console.log("\n================================");
    console.log(" FUNKIN' ARCADE WEBSITE BUILDER");
    console.log("================================\n");

    console.log(`Build version: ${BUILD_VERSION}`);

    const pages = JSON.parse(
        await fs.readFile(PAGES_FILE, "utf8")
    );

    const template = await fs.readFile(
        INDEX_FILE,
        "utf8"
    );

    if (
        !template.includes("<!-- SEO:START -->") ||
        !template.includes("<!-- SEO:END -->")
    ) {
        throw new Error(
            "SEO markers are missing from index.html."
        );
    }

    validatePages(pages);

    console.log("[1/4] Loading blog posts...");

    const posts = await loadPosts();

    console.log("[2/4] Cleaning and copying files...");

    await fs.rm(DIST, {
        recursive: true,
        force: true
    });

    await fs.mkdir(DIST, {
        recursive: true
    });

    await copyPublicFiles();

    console.log("\n[3/4] Generating blog data...");

    await generateBlogData(posts);

    console.log("\n[4/4] Generating routes and articles...");

    await generateRoutes(template, pages);
    await generateArticles(template, posts);

    console.log("\n================================");
    console.log(" BUILD COMPLETED!");
    console.log("================================");
    console.log(`\nArticles generated: ${posts.length}`);
    console.log(`Build version: ${BUILD_VERSION}`);
    console.log("Output directory: dist/\n");
}

// ==========================================
// EXECUTION
// ==========================================

generate().catch(error => {
    console.error("\nBuild failed:");
    console.error(error);

    process.exit(1);
});