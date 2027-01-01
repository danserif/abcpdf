/* ABC.PDF — dark and light mode. M switches, and so do the links in the toolbar. */
(function () {
	"use strict";

	const root = document.documentElement;

	function setMode(light) {
		root.classList.toggle("light-mode", light);
		document.querySelector('meta[name="theme-color"]')?.setAttribute("content", light ? "#ffffff" : "#000000");
		try {
			localStorage.setItem("colorMode", light ? "light" : "dark");
		} catch (e) {}
	}

	document.addEventListener("click", (e) => {
		const link = e.target.closest(".mode-dark, .mode-light");
		if (!link) return;
		e.preventDefault();
		setMode(link.classList.contains("mode-light"));
	});

	document.addEventListener("keydown", (e) => {
		if (e.key.toLowerCase() !== "m" || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
		if (document.activeElement?.closest("input, textarea, select")) return;
		e.preventDefault();
		setMode(!root.classList.contains("light-mode"));
	});
})();
