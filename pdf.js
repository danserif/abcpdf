/* ABC.PDF — PDF export
 * Builds the invoice as a real PDF with pdfmake, loaded only on the first export.
 * The layout mirrors .invoice-sheet in abcpdf.css (section 6): change one, change both.
 * Sizes are in points: 1pt = 1.333px, so 1rem = 12pt. */
(function () {
	"use strict";

	const PDFMAKE_URL = "vendor/pdfmake.min.js";

	/* Commit Mono, as base64 in this script. Opened from a folder, the page can't fetch font files. */
	const FONTS_URL = "fonts/pdf-fonts.js";
	const FONTS = {
		normal: "commit-mono-regular.woff2",
		bold: "commit-mono-bold.woff2",
		italics: "commit-mono-italic.woff2",
		bolditalics: "commit-mono-bold-italic.woff2",
	};

	/* Characters in the fonts above. Anything else (e.g. Japanese) would come out blank,
	 * so the app falls back to the print window. Update this with the font. */
	const UNSUPPORTED =
		/[^\n\x20-\x7e\xa0-\xac\xae-\u017f\u0192\u01fa-\u01ff\u0218-\u021b\u0237\u02c6\u02c7\u02c9\u02d8-\u02dd\u0300\u0301\u0308\u030a\u0326\u0384-\u0386\u0388-\u038a\u038c\u038e-\u03a1\u03a3-\u03ce\u03d5\u1e80-\u1e85\u1ef2\u1ef3\u2010-\u201e\u2020-\u2022\u2026\u2030\u2032\u2033\u2039\u203a\u203c\u203e\u2044\u204a\u2070\u2074-\u208e\u20a3\u20a4\u20a7\u20ac\u2105\u2113\u2116\u2117\u2122\u2126\u212e\u2153-\u215f\u218a\u218b\u2190-\u2195\u21a8\u21b9\u21d2\u21de\u21df\u21e4\u21e5\u21e7\u21e8\u21ea\u2200\u2202-\u220f\u2211\u2212\u2215\u2217\u2219\u221a\u221e\u221f\u2227-\u222b\u2234-\u2237\u2241-\u224b\u2260-\u2262\u2264\u2265\u2282-\u228b\u22b8\u22c5\u22ee\u22ef\u22f1\u2302\u2318\u2320\u2321\u2324-\u2326\u2328\u232b\u2387\u238b\u239b-\u23ad\u23ce\u23fb-\u23fe\u2400-\u2426\u2500-\u252c\u252e-\u25af\u25b2\u25b6\u25bc\u25c0\u25c4\u25c6\u25c7\u25c9-\u25cb\u25ce-\u25d3\u25d5-\u25d7\u25d9-\u25e5\u25e7-\u25eb\u25ef-\u25f7\u2605\u2713-\u2715\u2717\u279c\u27e6\u27e7\u2800-\u28ff\u2919-\u291c\u2987\u2988\u2b58\ue0a0-\ue0a2\ue0b0-\ue0b3\uee00-\uee09\uf8ff\ufeff\ufffd]/;

	const LINE = 0.75; // 1px
	const LINE_HEIGHT = 1.2545; // × the font's own 1.1 = 1.38, as in the CSS
	const MARGIN = 45.35; // 16mm, as in @page

	let ink = "#000"; // text: white on a black PDF
	let line = "#ddd"; // table and rules: the same greys as the form (--control-border)
	let ready = null;

	function loadScript(src) {
		return new Promise((resolve, reject) => {
			const script = document.createElement("script");
			script.src = src;
			script.onload = resolve;
			script.onerror = () => reject(new Error("Could not load " + src));
			document.head.appendChild(script);
		});
	}

	function load() {
		if (!ready) {
			ready = (async () => {
				await Promise.all([
					window.ABCPDF_FONTS ? null : loadScript(FONTS_URL),
					window.pdfMake ? null : loadScript(PDFMAKE_URL),
				]);
				const vfs = {};
				for (const [name, data] of Object.entries(window.ABCPDF_FONTS)) vfs[name] = { data, encoding: "base64" };
				window.pdfMake.addVirtualFileSystem(vfs);
				window.pdfMake.addFonts({ Invoice: FONTS });
			})();
			// Let the next export try again.
			ready.catch(() => {
				ready = null;
			});
		}
		return ready;
	}

	/** Normalise spaces the font doesn't have, and stop on characters it can't draw. */
	function clean(value) {
		const text = String(value ?? "")
			.replace(/\r\n?/g, "\n")
			.replace(/\t/g, "    ")
			.replace(/[\u2000-\u200a\u202f\u205f\u3000]/g, "\u00a0")
			.replace(/[\u00ad\u200b-\u200f\u2028-\u202e\u2060\ufeff]/g, "");
		if (UNSUPPORTED.test(text)) throw new Error("Character not in the PDF font");
		return text;
	}

	/* —— Notes: sanitised HTML → pdfmake —— */

	const BLOCKS = /^(P|DIV|UL|OL|PRE|BLOCKQUOTE|H[1-6]|HR|TABLE)$/;

	function inlineRuns(node, style) {
		const runs = [];
		for (const child of node.childNodes) {
			if (child.nodeType === 3) {
				const text = clean(child.nodeValue).replace(/[ \n]+/g, " ");
				if (text) runs.push({ ...style, text });
				continue;
			}
			if (child.nodeType !== 1) continue;
			const tag = child.tagName;
			if (tag === "BR") {
				runs.push({ ...style, text: "\n" });
				continue;
			}
			if (tag === "IMG") {
				const alt = clean(child.getAttribute("alt"));
				if (alt) runs.push({ ...style, text: alt });
				continue;
			}
			const next = { ...style };
			if (tag === "STRONG" || tag === "B" || tag === "TH") next.bold = true;
			if (tag === "EM" || tag === "I") next.italics = true;
			if (tag === "DEL" || tag === "S") next.decoration = "lineThrough";
			if (tag === "A") {
				next.decoration = "underline";
				const href = child.getAttribute("href") || "";
				if (/^(https?:|mailto:|tel:)/i.test(href)) next.link = href;
			}
			runs.push(...inlineRuns(child, next));
		}
		return runs;
	}

	/** Trim the whitespace HTML would collapse at the edges of a block and around line breaks. */
	function textBlock(runs, extra) {
		const out = [];
		let atStart = true;
		for (const run of runs) {
			const text = atStart ? run.text.replace(/^ +/, "") : run.text;
			if (!text) continue;
			out.push({ ...run, text });
			atStart = text.endsWith("\n");
		}
		return out.length ? { text: out, ...extra } : null;
	}

	function blocks(node) {
		const out = [];
		let inline = [];
		const flush = () => {
			const block = textBlock(inline, {});
			if (block) out.push(block);
			inline = [];
		};
		for (const child of node.childNodes) {
			if (child.nodeType === 1 && BLOCKS.test(child.tagName)) {
				flush();
				const block = blockFor(child);
				if (block) out.push(block);
			} else {
				inline.push(...inlineRuns({ childNodes: [child] }, {}));
			}
		}
		flush();
		return out;
	}

	function blockFor(el) {
		const tag = el.tagName;
		const kids = Array.from(el.childNodes);
		if (tag === "P") return textBlock(inlineRuns(el, {}), { margin: [0, 0, 0, 3.85] });
		if (/^H[1-6]$/.test(tag)) {
			return textBlock(inlineRuns(el, { bold: true }), { margin: [0, 4.5, 0, 2.5] });
		}
		if (tag === "UL" || tag === "OL") {
			const bullet = tag === "UL" && { width: 8.05, text: "·", bold: true }; // 1.15em, as in the CSS
			const items = kids
				.filter((k) => k.tagName === "LI")
				.map((li) => {
					const item = { stack: blocks(li), margin: [0, 0, 0, 1.75] };
					return bullet ? { columns: [{ ...bullet }, { width: "*", ...item }] } : item;
				});
			if (!items.length) return null;
			const list = { margin: [0, 2.8, 0, 3.85] };
			if (bullet) return { stack: items, ...list };
			return { ol: items, start: Number(el.getAttribute("start")) || 1, ...list };
		}
		if (tag === "PRE") {
			return {
				table: {
					widths: ["*"],
					body: [
						[
							{
								text: clean(el.textContent).replace(/\n$/, ""),
								fontSize: 6.5,
								preserveLeadingSpaces: true,
							},
						],
					],
				},
				layout: gridLayout(3.6, 3.3),
				margin: [0, 3.15, 0, 3.15],
			};
		}
		if (tag === "BLOCKQUOTE") {
			return {
				table: { widths: ["*"], body: [[{ stack: blocks(el) }]] },
				layout: {
					hLineWidth: () => 0,
					vLineWidth: (i) => (i === 0 ? 1.5 : 0),
					vLineColor: line,
					paddingLeft: () => 4.55,
					paddingRight: () => 0,
					paddingTop: () => 0,
					paddingBottom: () => 0,
				},
				margin: [0, 3.15, 0, 3.15],
			};
		}
		if (tag === "HR") return rule(6, 0.35); // 4.2 above, with a paragraph's own 3.85
		if (tag === "TABLE") {
			const rows = Array.from(el.querySelectorAll("tr")).map((tr) =>
				Array.from(tr.childNodes)
					.filter((c) => c.tagName === "TH" || c.tagName === "TD")
					.map((c) => ({ text: inlineRuns({ childNodes: [c] }, {}) })),
			);
			const cols = Math.max(0, ...rows.map((r) => r.length));
			if (!cols) return null;
			rows.forEach((r) => {
				while (r.length < cols) r.push("");
			});
			return {
				table: { widths: Array(cols).fill("auto"), body: rows },
				layout: gridLayout(2.5, 3),
				margin: [0, 3.15, 0, 3.15],
			};
		}
		const inner = blocks(el);
		return inner.length ? { stack: inner } : null;
	}

	/* —— Invoice —— */

	function gridLayout(padY, padX) {
		return {
			hLineWidth: () => LINE,
			vLineWidth: () => LINE,
			hLineColor: line,
			vLineColor: line,
			paddingTop: () => padY,
			paddingBottom: () => padY,
			paddingLeft: () => padX,
			paddingRight: () => padX,
		};
	}

	/** Full-width line, for "---" in notes. */
	function rule(spaceBelow, spaceAbove) {
		return {
			table: { widths: ["*"], body: [[""]] },
			layout: {
				hLineWidth: (i) => (i === 0 ? LINE : 0),
				vLineWidth: () => 0,
				hLineColor: line,
				paddingTop: () => 0,
				paddingBottom: () => 0,
			},
			fontSize: 0.1,
			margin: [0, spaceAbove, 0, spaceBelow],
		};
	}

	function heading(text, fontSize, letterSpacing, extra) {
		return {
			text: clean(text).toUpperCase(),
			bold: true,
			fontSize,
			characterSpacing: letterSpacing * fontSize,
			...extra,
		};
	}

	function party(label, lines) {
		return {
			width: "*",
			stack: [heading(label, 6.75, 0.1, { margin: [0, 0, 0, 4.2] }), clean(lines) || "—"],
		};
	}

	function metaRow(label, value) {
		return [
			{ text: label, bold: true },
			{ text: clean(value) || "—", margin: [15, 0, 0, 0] },
		];
	}

	function itemsTable(items) {
		const th = (text, alignment) => heading(text, 6.5, 0.04, { alignment });
		const right = (text) => ({ text: clean(text), alignment: "right" });
		const body = [
			[
				th("Item type"),
				th("Description"),
				th("Qty", "right"),
				th("Unit price", "right"),
				th("Amount", "right"),
			],
		];
		for (const it of items) {
			body.push([clean(it.type), clean(it.description), right(it.quantity), right(it.unitPrice), right(it.amount)]);
		}
		return {
			table: {
				headerRows: 1,
				dontBreakRows: true,
				widths: ["22%", "41%", "8%", "14%", "15%"],
				body,
			},
			layout: gridLayout(3.6, 4.2),
			fontSize: 7.75,
			margin: [0, 0, 0, 12],
		};
	}

	function totalsTable(totals) {
		const last = totals.length - 1;
		const body = totals.map(([label, value], i) => {
			const extra = { bold: i === last, noWrap: true };
			return [
				{ text: label, ...extra },
				{ text: clean(value), alignment: "right", ...extra },
			];
		});
		return {
			columns: [
				{ width: "*", text: "" },
				{
					width: 162,
					table: { widths: ["*", "auto"], dontBreakRows: true, body },
					layout: {
						hLineWidth: (i) => (i === 0 ? 0 : i === totals.length ? 1.5 : LINE),
						vLineWidth: () => 0,
						hLineColor: line,
						paddingTop: (i) => (i === last ? 3.6 : 1.8),
						paddingBottom: () => 1.8,
						paddingLeft: () => 0,
						paddingRight: () => 0,
					},
				},
			],
			fontSize: 7.75,
			margin: [0, 0, 0, 3],
		};
	}

	const FOOTER_SIZE = 7;
	const FOOTER_LINE = FOOTER_SIZE * 1.38;
	const FOOTER_GAP = 24; // clear space above it

	/** Lines the footer takes once wrapped. The font is monospaced (0.6em), so counting works. */
	function footerLines(text) {
		const max = Math.floor((595.28 - 2 * MARGIN) / (FOOTER_SIZE * 0.6));
		let lines = 0;
		for (const line of text.split("\n")) {
			let used = 0;
			lines += 1;
			for (const word of line.split(/\s+/)) {
				if (used && used + 1 + word.length > max) {
					lines += 1;
					used = 0;
				}
				used += (used ? 1 : 0) + word.length;
				lines += Math.floor((used - 1) / max);
				if (used > max) used = used % max || max;
			}
		}
		return lines;
	}

	function blackPage(page, size) {
		return { canvas: [{ type: "rect", x: 0, y: 0, w: size.width, h: size.height, color: "#000" }] };
	}

	/**
	 * @param {object} data Ready-to-print strings from app.js, plus notesRoot:
	 * an element holding the sanitised notes HTML (or null).
	 */
	function docDefinition(data) {
		ink = data.black ? "#fff" : "#000";
		line = data.black ? "#1a1a1a" : "#ddd";
		const content = [
			heading("Invoice", 11, 0.06, { margin: [0, 0, 0, 24] }),
			{
				columns: [party("From", data.from), party("To", data.to)],
				columnGap: 18,
				margin: [0, 0, 0, 24],
			},
			{
				table: {
					widths: ["auto", "*"],
					body: [
						metaRow("Invoice ID", data.invoiceId),
						metaRow("Issue date", data.issueDate),
						metaRow("Due", data.dueDate),
					],
				},
				layout: {
					hLineWidth: () => 0,
					vLineWidth: () => 0,
					paddingTop: (i) => (i ? 2.4 : 0),
					paddingBottom: () => 0,
					paddingLeft: () => 0,
					paddingRight: () => 0,
				},
				fontSize: 7.5,
				margin: [0, 0, 0, 24],
			},
			{ text: clean(data.subject), bold: true, margin: [0, 0, 0, 7.8] },
			itemsTable(data.items),
			totalsTable(data.totals),
		];
		const notes = data.notesRoot ? blocks(data.notesRoot) : [];
		if (notes.length) {
			content.push({
				stack: notes,
				fontSize: 7,
				margin: [0, 36, 0, 0],
			});
		}
		const footer = clean(data.footer);
		const mark = data.initials ? `\u00a0${clean(data.initials)}\u00a0` : "";
		const footerText = mark
			? [{ text: mark, background: ink, color: data.black ? "#000" : "#fff", preserveLeadingSpaces: true }, "   " + footer]
			: footer;
		const hasFooter = Boolean(mark || footer);
		const footerHeight = hasFooter ? Math.ceil(footerLines(mark + "   " + footer) * FOOTER_LINE) : 0;
		return {
			pageSize: "A4",
			pageMargins: [MARGIN, MARGIN, MARGIN, MARGIN + (hasFooter ? footerHeight + FOOTER_GAP : 0)],
			// On every page, ending level with the page margin.
			footer: hasFooter ? () => ({ text: footerText, fontSize: FOOTER_SIZE, margin: [MARGIN, FOOTER_GAP, MARGIN, 0] }) : undefined,
			info: { title: String(data.title || "Invoice") },
			defaultStyle: { font: "Invoice", fontSize: 8.25, lineHeight: LINE_HEIGHT, color: ink },
			background: data.black ? blackPage : undefined,
			content,
		};
	}

	/** Resolves to a PDF Blob. Rejects if anything can't be loaded or drawn. */
	async function createBlob(data) {
		const definition = docDefinition(data);
		await load();
		return window.pdfMake.createPdf(definition).getBlob();
	}

	window.abcpdfExport = { createBlob, docDefinition };
})();
