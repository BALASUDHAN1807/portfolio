// Runs before the page is drawn: closes the curtain while the 3D picture loads.
// The style sheet opens it again by itself if anything goes wrong.
if (!matchMedia("(prefers-reduced-motion: reduce)").matches && !navigator.connection?.saveData && "DecompressionStream" in window) document.documentElement.classList.add("loading");
