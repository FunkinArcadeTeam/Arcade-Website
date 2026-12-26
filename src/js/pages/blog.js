
const IS_PRODUCTION = location.hostname === "funkinarcadeteam.github.io";

const POSTS_URL = IS_PRODUCTION
    ? new URL("data/posts.json", document.baseURI)
    : new URL("src/data/posts.generated.json", document.baseURI);

const BLOG_URL = new URL(
    "blog/",
    document.baseURI
).pathname;

const INITIAL_POSTS = 4;
const POSTS_PER_LOAD = 6;

let posts = [];
let filteredPosts = [];
let visiblePosts = INITIAL_POSTS;
let currentCategory = "all";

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

function getArticleURL(post) {
    return `${BLOG_URL}${encodeURIComponent(post.id)}/`;
}

// ==========================================
// FEATURED POST
// ==========================================

function createFeaturedPost(post) {
    const container = document.getElementById(
        "blog-featured-content"
    );

    if (!container || !post) return;

    const image = post.image
        ? `
            <div class="blog-featured-image">
                <img
                    src="${escapeHTML(getAssetURL(post.image))}"
                    alt="${escapeHTML(post.title)}"
                    loading="eager"
                >
                <span class="blog-featured-label">FEATURED</span>
            </div>
        `
        : "";

    container.innerHTML = `
        <a
            class="blog-featured-card"
            href="${getArticleURL(post)}"
            data-spa
        >
            ${image}

            <div class="blog-featured-info">

                <div class="blog-card-meta">
                    <span>${escapeHTML(formatDate(post.date))}</span>
                    <span>${escapeHTML(post.readingTime)} MIN READ</span>
                </div>

                <h2>${escapeHTML(post.title)}</h2>

                <p>${escapeHTML(post.description)}</p>

                <div class="blog-featured-footer">
                    <span>${escapeHTML(post.author)}</span>
                    <span class="blog-read-more">READ ARTICLE</span>
                </div>

            </div>
        </a>
    `;
}

// ==========================================
// POST CARDS
// ==========================================

function createPostCard(post) {
    const categories = (post.categories ?? [])
        .map(category => `
            <span class="blog-card-category">
                ${escapeHTML(category)}
            </span>
        `)
        .join("");

    const image = post.image
        ? `
            <div class="blog-card-image">
                <img
                    src="${escapeHTML(getAssetURL(post.image))}"
                    alt="${escapeHTML(post.title)}"
                    loading="lazy"
                >
            </div>
        `
        : "";

    return `
        <a
            class="blog-card"
            href="${getArticleURL(post)}"
            data-spa
        >
            ${image}

            <div class="blog-card-content">

                <div class="blog-card-meta">
                    <span>${escapeHTML(formatDate(post.date))}</span>
                    <span>${escapeHTML(post.readingTime)} MIN</span>
                </div>

                <h3>${escapeHTML(post.title)}</h3>

                <p>${escapeHTML(post.description)}</p>

                <div class="blog-card-categories">
                    ${categories}
                </div>

                <span class="blog-card-link">
                    READ ARTICLE
                </span>

            </div>
        </a>
    `;
}

// ==========================================
// CATEGORY FILTERS
// ==========================================

function renderCategories() {
    const container = document.getElementById(
        "blog-categories"
    );

    if (!container) return;

    const categories = [
        ...new Set(
            posts.flatMap(post => post.categories ?? [])
        )
    ].sort((a, b) => a.localeCompare(b));

    container.innerHTML = `
        <button
            class="blog-category active"
            type="button"
            data-category="all"
        >
            ALL
        </button>

        ${categories.map(category => `
            <button
                class="blog-category"
                type="button"
                data-category="${escapeHTML(category)}"
            >
                ${escapeHTML(category.toUpperCase())}
            </button>
        `).join("")}
    `;

    container.addEventListener("click", event => {
        const button = event.target.closest(
            ".blog-category"
        );

        if (!button || !container.contains(button)) return;

        currentCategory = button.dataset.category;

        container.querySelectorAll(
            ".blog-category"
        ).forEach(item => {
            item.classList.toggle(
                "active",
                item === button
            );
        });

        filterPosts();
    });
}

// ==========================================
// FILTER POSTS
// ==========================================

function filterPosts() {
    filteredPosts = currentCategory === "all"
        ? [...posts]
        : posts.filter(post =>
            (post.categories ?? []).includes(currentCategory)
        );

    // PRESERVE THE CURRENT VISIBLE POSTS COUNT

    renderPosts();
}

// ==========================================
// RENDER POSTS
// ==========================================

function renderPosts() {
    const grid = document.getElementById("blog-grid");

    const featured = document.getElementById(
        "blog-featured"
    );

    const loadMoreWrapper = document.getElementById(
        "blog-load-more-wrapper"
    );

    const empty = document.getElementById("blog-empty");

    if (!grid) return;

    // FEATURED ALWAYS SHOWS THE LATEST POST

    const featuredPost = posts[0] ?? null;

    if (featuredPost) {
        createFeaturedPost(featuredPost);
    }

    if (featured) {
        featured.hidden = !featuredPost;
    }

    // FILTER ONLY THE REGULAR POST CARDS

    const remainingPosts = filteredPosts.filter(
        post => post.id !== featuredPost?.id
    );

    const hasPosts = remainingPosts.length > 0;

    // EMPTY STATE

// EMPTY STATE

if (empty) {
    empty.hidden = hasPosts;

    if (!hasPosts) {
        const featuredMatchesFilter =
            featuredPost &&
            filteredPosts.some(post => post.id === featuredPost.id);

        empty.innerHTML = featuredMatchesFilter
            ? `
                <h3>DARE TO DISCOVER?</h3>
                <p>The only post in this category is featured.</p>
            `
            : `
                <h3>DARE TO DISCOVER?</h3>
                <p>More posts are coming in the future.</p>
            `;
    }
}

    if (!hasPosts) {
        grid.innerHTML = "";

        if (loadMoreWrapper) {
            loadMoreWrapper.style.display = "none";
        }

        return;
    }

    // DISPLAY POSTS

    const visible = remainingPosts.slice(
        0,
        visiblePosts
    );

    grid.innerHTML = visible
        .map(createPostCard)
        .join("");

    // LOAD MORE VISIBILITY

    const hasMorePosts =
        visible.length < remainingPosts.length;

    if (loadMoreWrapper) {
        loadMoreWrapper.style.display =
            hasMorePosts ? "" : "none";
    }
}

// ==========================================
// LOAD MORE
// ==========================================

function setupLoadMore() {
    const button = document.getElementById(
        "blog-load-more"
    );

    if (!button) return;

    // PREVENT DUPLICATE EVENT LISTENERS

    if (button.dataset.loadMoreInitialized === "true") {
        return;
    }

    button.dataset.loadMoreInitialized = "true";

    button.addEventListener("click", () => {
        const featuredPost = posts[0] ?? null;

        const remainingPosts = filteredPosts.filter(
            post => post.id !== featuredPost?.id
        );

        // LOAD UP TO 6 ADDITIONAL POSTS

        visiblePosts = Math.min(
            visiblePosts + POSTS_PER_LOAD,
            remainingPosts.length
        );

        renderPosts();
    });
}

// ==========================================
// INITIALIZE BLOG
// ==========================================

export async function blogJS() {
    const grid = document.getElementById("blog-grid");

    if (!grid) return;

    try {
        const response = await fetch(POSTS_URL);

        if (!response.ok) {
            throw new Error("Unable to load posts.");
        }

        posts = await response.json();

        if (!Array.isArray(posts)) {
            throw new Error("Invalid posts data.");
        }

        posts.sort((a, b) => {
            return new Date(b.date) - new Date(a.date);
        });

        // RESET ONLY WHEN THE BLOG IS INITIALIZED

        visiblePosts = INITIAL_POSTS;
        currentCategory = "all";

        renderCategories();

        setupLoadMore();

        filterPosts();

    } catch (error) {
        console.error("Blog error:", error);

        grid.innerHTML = `
            <p class="blog-error">
                Unable to load blog posts.
            </p>
        `;
    }
}
