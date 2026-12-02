// dashboard-grimoire-v3 T20: scene keyframes and motion budget (Requirements 6.1, 6.2, 6.9, 5.1). The stylesheet is
// checked as text. Every keyframe block and every rule sits on one line in scene-motion.css, so the parser below can
// read it without a CSS engine.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(join(process.cwd(), 'src/lib/scene/scene-motion.css'), 'utf8');

interface Rule {
	selector: string;
	body: string;
}

const keyframeLines = css.split('\n').filter((line) => line.startsWith('@keyframes'));
const rules: Rule[] = css
	.split('\n')
	.filter((line) => line.includes('{') && !line.startsWith('@keyframes'))
	.map((line) => {
		const match = /^(.+?)\s*\{(.*)\}\s*$/.exec(line.trim());
		if (!match) throw new Error(`unparsed rule: ${line}`);
		return { selector: match[1].trim(), body: match[2] };
	});

/** Returns the body of the rule for an exact selector. */
function bodyOf(selector: string): string {
	const rule = rules.find((r) => r.selector === selector);
	if (!rule) throw new Error(`no rule for ${selector}`);
	return rule.body;
}

/** Returns the property names declared in a body, without their values. */
const propertiesIn = (body: string) =>
	body
		.split(';')
		.map((declaration) => declaration.split(':')[0].trim())
		.filter((name) => name.length > 0 && !name.startsWith('--'));

describe('scene-motion.css', () => {
	it('scopes every rule under .scene', () => {
		for (const rule of rules) {
			expect(rule.selector.startsWith('.scene'), rule.selector).toBe(true);
		}
	});

	it('animates only transform, opacity and visibility, plus the moon filter', () => {
		for (const line of keyframeLines) {
			const name = /^@keyframes ([\w-]+)/.exec(line)?.[1] ?? '';
			const body = line.slice(line.indexOf('{') + 1, line.lastIndexOf('}'));
			const properties = [...body.matchAll(/([a-z-]+)\s*:/g)].map((match) => match[1]);
			for (const property of properties) {
				const allowed = ['transform', 'opacity', 'visibility'].includes(property) || (property === 'filter' && name === 'moon-lift');
				expect(allowed, `${name} animates ${property}`).toBe(true);
			}
		}
	});

	it('defines the keyframes that the scene uses', () => {
		const names = keyframeLines.map((line) => /^@keyframes ([\w-]+)/.exec(line)?.[1]);
		expect(names).toEqual(
			expect.arrayContaining(['moon-glow', 'moon-lift', 'fog-drift', 'sway-l', 'sway-r', 'smoke-sway', 'smoke-rise'])
		);
	});

	it('gives the fog layers durations of at least 12 seconds', () => {
		expect(bodyOf('.scene .fog-far')).toContain('fog-drift 18s');
		expect(bodyOf('.scene .fog-mid')).toContain('fog-drift 14s');
		expect(bodyOf('.scene .fog-near')).toContain('fog-drift 12s');
	});

	it('gives the trees 12 seconds and the smoke 9 and 18 seconds', () => {
		expect(bodyOf('.scene .tree-left')).toContain('sway-l 12s');
		expect(bodyOf('.scene .tree-right')).toContain('sway-r 12s');
		expect(bodyOf('.scene .smoke-main')).toContain('smoke-sway 9s');
		expect(bodyOf('.scene .smoke-ghost')).toContain('smoke-rise 18s');
	});

	it('keeps the moon on its 9 second cycle', () => {
		expect(bodyOf('.scene .moon-glow')).toContain('moon-glow 9s');
		expect(bodyOf('.scene .moon')).toContain('moon-lift 9s');
	});

	it('sets will-change only on the animated fog, tree and smoke layers', () => {
		const withHint = rules.filter((rule) => propertiesIn(rule.body).includes('will-change')).map((rule) => rule.selector);
		expect(withHint.sort()).toEqual(
			[
				'.scene .fog-far',
				'.scene .fog-mid',
				'.scene .fog-near',
				'.scene .tree-left',
				'.scene .tree-right',
				'.scene .smoke-main',
				'.scene .smoke-ghost'
			].sort()
		);
	});
});
