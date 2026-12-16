export interface Segment {
	text: string
	match: boolean
}

/** 提取正向词项：去掉操作符与排除词，按 '-' 拆分，去重 */
export function extractHighlightTerms(query: string): string[] {
	const terms: string[] = [];
	const seen = new Set<string>();
	for (const raw of query
		.trim()
		.toLowerCase()
		.split(/[\s|]+/)) {
		if (!raw || raw.startsWith("!"))
			continue;
		let cleaned = raw.replace(/^['^]+/, "").replace(/\$+$/, "");
		const colon = cleaned.indexOf(":");
		if (colon >= 0)
			cleaned = cleaned.slice(colon + 1);
		for (const part of cleaned.split("-")) {
			if (part && !seen.has(part)) {
				seen.add(part);
				terms.push(part);
			}
		}
	}
	return terms;
}

/** 把文本切成命中/未命中片段，区间重叠时合并 */
export function splitHighlightSegments(text: string, terms: readonly string[]): Segment[] {
	if (!text || !terms.length) {
		return [
			{ text, match: false },
		];
	}

	const lower = text.toLowerCase();
	const spans: [number, number][] = [];
	for (const raw of terms) {
		const term = raw.toLowerCase();
		if (!term)
			continue;
		let pos = lower.indexOf(term);
		while (pos >= 0) {
			spans.push([pos, pos + term.length]);
			pos = lower.indexOf(term, pos + term.length);
		}
	}
	if (!spans.length) {
		return [
			{ text, match: false },
		];
	}

	spans.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
	const merged: [number, number][] = [spans[0]];
	for (let i = 1; i < spans.length; i++) {
		const [s, e] = spans[i];
		const last = merged[merged.length - 1];
		if (s <= last[1])
			last[1] = Math.max(last[1], e);
		else merged.push([s, e]);
	}

	const out: Segment[] = [];
	let cursor = 0;
	for (const [s, e] of merged) {
		if (s > cursor) {
			out.push({
				text: text.slice(cursor, s),
				match: false,
			});
		}
		out.push({
			text: text.slice(s, e),
			match: true,
		});
		cursor = e;
	}
	if (cursor < text.length) {
		out.push({
			text: text.slice(cursor),
			match: false,
		});
	}
	return out;
}
