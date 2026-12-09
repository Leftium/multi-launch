import assert from 'node:assert/strict'
import fs from 'node:fs'
import { registerHooks } from 'node:module'
import path from 'node:path'
import { test } from 'node:test'
import { pathToFileURL } from 'node:url'
import lzString from 'lz-string'
import {
	appendPlan,
	formatPlan,
	isExcludedPlan,
	isLegacyToml,
	parsePlan,
	parseQuoteFreePlan,
} from '../src/lib/plan-parser.ts'

registerHooks({
	resolve(specifier, context, nextResolve) {
		if (specifier === '#lib/plan-parser.js') {
			return nextResolve(
				pathToFileURL(path.resolve(import.meta.dirname, '../src/lib/plan-parser.ts')).href,
				context
			)
		}
		return nextResolve(specifier, context)
	},
})

const { validateSyncedToml } = await import('../src/lib/sync/plan-toml.ts')

test('title Heading-First rule handles blank lines, comments, untitled plans, and punctuation', () => {
	assert.deepEqual(
		parseQuoteFreePlan(`
// leading comment

My Search Plan

# Search
## Google
default: https://www.google.com/search?q=QUERY
`),
		{
			title: 'My Search Plan',
			Search: {
				Google: { default: 'https://www.google.com/search?q=QUERY' },
			},
		}
	)

	// No blank line required between title and first group
	assert.deepEqual(
		parseQuoteFreePlan(`Compact Plan
# Search
## Kagi
default: https://kagi.com/search?q=QUERY`),
		{
			title: 'Compact Plan',
			Search: {
				Kagi: { default: 'https://kagi.com/search?q=QUERY' },
			},
		}
	)

	// First non-comment line starting with `# ` makes plan untitled
	assert.deepEqual(
		parseQuoteFreePlan(`
// comment before group

# Search
## Google
default: https://www.google.com/search?q=QUERY`),
		{
			Search: {
				Google: { default: 'https://www.google.com/search?q=QUERY' },
			},
		}
	)

	// Punctuation and unspaced hashes work verbatim
	for (const title of [
		'Work: Daily Links',
		'C# & F# Tools',
		'#1 Search Plan',
		'##dev',
		'[My Plan]',
		'Title: Capitalized',
	]) {
		const parsed = parseQuoteFreePlan(`${title}\n\n# G\n## E\ndefault: https://example.com`)
		assert.equal(parsed.title, title)
	}

	// Title-only, empty, and comment-only plans
	assert.deepEqual(parseQuoteFreePlan('My Plan'), { title: 'My Plan' })
	assert.deepEqual(parseQuoteFreePlan(''), {})
	assert.deepEqual(parseQuoteFreePlan('\n// only comment\n'), {})
})

test('title escapes handle leading hash, comment, backslash, and title: prefix', () => {
	assert.equal(parseQuoteFreePlan('\\# Heading').title, '# Heading')
	assert.equal(parseQuoteFreePlan('\\// Comment').title, '// Comment')
	assert.equal(parseQuoteFreePlan('\\\\Backslash').title, '\\Backslash')
	assert.equal(parseQuoteFreePlan('\\title: Literal').title, 'title: Literal')
	assert.equal(parseQuoteFreePlan('title: # Heading').title, '# Heading')
	assert.equal(parseQuoteFreePlan('title: // Comment').title, '// Comment')
	assert.equal('title' in parseQuoteFreePlan('title:'), false)
	assert.equal('title' in parseQuoteFreePlan('title:   \n# G\n## E\ndefault: /'), false)
})

test('parses groups, engines, rules, empty values, folded lines, comments, and CRLF', () => {
	const input = [
		'Korea & Dev',
		'',
		'# inurl:',
		'',
		'## svelte.dev',
		'ifquery: https://www.google.com/search?q=inurl:https://svelte.dev+QUERY',
		'default: https://svelte.dev',
		'',
		'## /docs/kit',
		'ifquery:',
		'  https://www.google.com/search?q=inurl:',
		'  // comment inside folded value',
		'\thttps://svelte.dev/docs/kit/+QUERY',
		'default: https://svelte.dev/docs/kit#intro',
		'',
		'# Used',
		'## 중고나라',
		'exclude: true',
		'default: "kept quotes"',
		'',
		'// reopen existing group to merge engines',
		'# inurl:',
		'## /docs/svelte',
		'exclude: false',
		'ifquery:',
		'default: https://svelte.dev/docs/svelte',
	].join('\r\n')

	const parsed = parseQuoteFreePlan(input)
	assert.deepEqual(parsed, {
		title: 'Korea & Dev',
		'inurl:': {
			'svelte.dev': {
				ifquery: 'https://www.google.com/search?q=inurl:https://svelte.dev+QUERY',
				default: 'https://svelte.dev',
			},
			'/docs/kit': {
				ifquery: 'https://www.google.com/search?q=inurl:https://svelte.dev/docs/kit/+QUERY',
				default: 'https://svelte.dev/docs/kit#intro',
			},
			'/docs/svelte': {
				exclude: 'false',
				ifquery: '',
				default: 'https://svelte.dev/docs/svelte',
			},
		},
		Used: {
			중고나라: {
				exclude: 'true',
				default: '"kept quotes"',
			},
		},
	})
})

test('rejects invalid quote-free plan syntax with helpful line-numbered errors', () => {
	assert.throws(
		() => parseQuoteFreePlan('## EngineBeforeGroup\ndefault: https://example.com'),
		/Engine heading must appear under a "# Group" heading \(line 1\)/
	)
	assert.throws(
		() => parseQuoteFreePlan('My Plan\n## EngineBeforeGroup'),
		/Engine heading must appear under a "# Group" heading \(line 2\)/
	)
	assert.throws(() => parseQuoteFreePlan('### Deeper Heading'), /Unsupported heading level/)
	assert.throws(
		() => parseQuoteFreePlan('My Plan\n### Deeper Heading'),
		/Unsupported heading level on line 2/
	)
	assert.throws(() => parseQuoteFreePlan('#   '), /Group heading "# " cannot be empty/)
	assert.throws(() => parseQuoteFreePlan('# G\n##   '), /Engine heading "## " cannot be empty/)
	assert.throws(
		() => parseQuoteFreePlan('My Plan\nsubtitle line'),
		/Expected a "# Group" or "## Engine" heading/
	)
	assert.throws(
		() => parseQuoteFreePlan('# G\ndefault: https://example.com'),
		/Expected a "# Group" or "## Engine" heading/
	)
	assert.throws(
		() => parseQuoteFreePlan('# G\n## E\nmissing colon'),
		/Expected "key: value" rule \(line 3\)/
	)
	assert.throws(
		() => parseQuoteFreePlan('# G\n## E\n: https://example.com'),
		/Rule key cannot be empty/
	)
	assert.throws(
		() => parseQuoteFreePlan('# G\n## E\nbad key: https://example.com'),
		/cannot contain spaces/
	)
	assert.throws(
		() => parseQuoteFreePlan('# G\n## E\nhttps://example.com'),
		/Missing rule key before URL on line 3 \(for example, "default: https:\/\/example\.com"\)/
	)
	assert.throws(
		() => parseQuoteFreePlan('# G\n## E\ndefault: a\n## E\ndefault: b'),
		/Duplicate engine "E" on line 4/
	)
	assert.throws(
		() => parseQuoteFreePlan('# G\n## E\ndefault: a\ndefault: b'),
		/Duplicate rule "default" on line 4/
	)
	assert.throws(
		() => parseQuoteFreePlan('# G\n## E\ndefault: https://a.com\n\n  continuation'),
		/Unexpected indented line \(line 5\)/
	)
	assert.throws(
		() => parseQuoteFreePlan('My Plan\n  indented'),
		/Unexpected indented line \(line 2\)/
	)
	assert.throws(
		() => parseQuoteFreePlan('# title\n## E\ndefault: /'),
		/Group name "title" is reserved/
	)
	for (const bad of ['__proto__', 'constructor', 'prototype']) {
		assert.throws(() => parseQuoteFreePlan(`# ${bad}`), /Invalid group name/)
		assert.throws(() => parseQuoteFreePlan(`# G\n## ${bad}`), /Invalid engine name/)
		assert.throws(() => parseQuoteFreePlan(`# G\n## E\n${bad}: val`), /Invalid rule name/)
	}
})

test('isExcludedPlan handles booleans and string values safely', () => {
	assert.equal(isExcludedPlan({ exclude: true }), true)
	assert.equal(isExcludedPlan({ exclude: 'true' }), true)
	assert.equal(isExcludedPlan({ exclude: false }), false)
	assert.equal(isExcludedPlan({ exclude: 'false' }), false)
	assert.equal(isExcludedPlan({ exclude: '' }), false)
	assert.equal(isExcludedPlan({}), false)
	assert.equal(isExcludedPlan(undefined), false)
})

test('legacy TOML fallback detector and parser handle TOML plans and snapshots', () => {
	const classicToml = `
title = "Legacy Plan"

['inurl:'."/docs/kit"]
ifquery = 'https://www.google.com/search?q=inurl:https://svelte.dev/docs/kit/+QUERY'
default = 'https://svelte.dev/docs/kit'

[Used."중고나라"]
exclude = true
default = "https://example.com"
`
	assert.equal(isLegacyToml(classicToml), true)
	const parsedClassic = parsePlan(classicToml)
	assert.equal(parsedClassic.title, 'Legacy Plan')
	assert.equal(parsedClassic.Used['중고나라'].exclude, true)

	// TOML starting with # comments or ## comments
	assert.equal(
		isLegacyToml('# comment\n## subcomment\ntitle = "Legacy"\n[G.E]\ndefault = "/"'),
		true
	)

	// Title-only TOML
	assert.equal(isLegacyToml('title = "Only Title"'), true)
	assert.equal(parsePlan('title = "Only Title"').title, 'Only Title')

	// Invalid legacy TOML routes to TOML parser rather than quote-free parser
	const brokenToml = 'title = "Broken\n[G.E]\ndefault = "https://example.com"'
	assert.equal(isLegacyToml(brokenToml), true)
	assert.throws(() => parsePlan(brokenToml), /Invalid|Newline|TOML|String|Expected/i)

	// Quote-free plans with brackets or colons are not misdetected as TOML
	assert.equal(isLegacyToml('[My Plan]\n\n# G\n## E\ndefault: https://example.com'), false)
	assert.equal(
		isLegacyToml('Work: Daily Links\n\n# G\n## E\ndefault: https://example.com'),
		false
	)

	// Real legacy ?p= compressed snapshots from markdown.md links [6] and [7]
	const legacyLink6 =
		'MQAgIgpgLhBOC2BLAdhAziA7gCwIZREQwBMiAHAG1wE8JjDkQAjKgYwGsQ7EoB7WZrgH4QfMgDoAUFB4UIIALwgARAGVc8SvIAyuAK7JW2EAAUqjACoB5ALLblkyaACCo3C3nFocJKgxRseTRoGWQAcwwAM34uXCNmPSg+ZCkXCgoQYKSUCJBeMhleZFwKABouAA9WCAKQaIEvSP0KKCkAbQBxACUrAFUTcQAhXotrADkAXScQAHVAxihYPQhygPkWZZBWfAgw-moEpKKsRHTM9kQyUWwiQ+SsebyyCGQckBKMihR2NCkIKooei8ilESwgjlAvS62kIkWu8gAjstYAcUGREiA8BhcCAAG4lZbiEAAAwAir0AKJdACaxMIGFgNTYdBOAXheIJ8l4cLWICRcFRyHRrUkiEi-JRIOU2CSZDQAC4APSK-4aLTiVi8eAAfgRCnJVOpDmmUJhYvZEoO+MB8luOK+yHYUjFDs4SmlsoVytVmjkGq1xsh0NhFuRVs59JAAGl+BBcAt-iLzGEAPrsXhSmVQOVKlUVNV+zXwQMgCyBECNZpQco4F4gMiM3GIXh6DCmgDkJEQ9GQvAI8HwRiklb0LUzntzPvVReN03U8HkYVgLbIkk6PX6QxG4xTgymI7H7qzOe9+d9EH9xcc0zAYsicBeBCXK7X3T6Jl3W9GVjGu-3ECaUcCCPCdTwLC8Z0kIA'
	const legacyLink7 =
		'C4S2BsFMAIF5oEQDlIGdiQCbQDIEMBXAOwGMALaABXDyNQQCgGBta21AOgQBUAndmhmgBpAPa9ItALQBRIgHNwIVGQQBdBpkgAzQuGBxEAegD8AB1gBhACwBlAEwAhVADEAsgEEAki4CsomQBFRwBVRwB5RwARD0x5AC0AZgBxazdHMw9IAA8QgGsAdxdRRwAlGJJEx0sCj1QZD1EXeQAjADUQ7IAvAAZ5KNEPazzbACkARi8PAA1SgE15D3iAN0CCx15wrxpfPA9tbnAXF0tS1GSPDwAJHA8bDwBON0gos1QCbSvs3ijS7Q83PEGsBUHMogAOcIAdUcJTyMihow82W0tkulDmzQ8pWCbVsi3AHhk42WXgAVuM5iR7NZeLYXHMiX0zEgPI5piQLsArtMemSQuNuDhpmRUAB2YQyEjTTA9cEeRKJDykkBRQIgcJk6zZcK2YREIjZKFREC+YQANlqLiQUR6PShBXAZihgTa1naPSiMnsSFGAE9MKgANRRNUeJB9ELccjyObrRJojxknBRRxeJBKkCOLqBUTaHqWVDkv1hHpkObacIeGlqkLJEBXUZiyBIazAYTCHU4YTcDw9TC2PCOObgeJ4AC2SHi3C8IBaV3iYvCAEcCFFsn62sug1draVY1DLo5x+DjTZKCAoaU-UGQp3bFD4m0oTJsqU8Eh7EG-SQocICkGbg1I42SUHkoyjDgowuBaeTCJcABky6wGQwDAG8ABcRhGEQE4EBwBQgHkIBGAURi2MskD6JAjAsGwdBcF4454PIMC2JIvDkOomg6HoBjwAgpgWDYDjOO43h+AEgQyHklhODEvhkh4fosh4RAeHGdQNKIbitB0fTJCQHjmh4JCBFcqBQm4JSYG4eQAlUlxiuG8TZK+cyeB44SYB4LjrOakBtDIyRuG4LSvB4eAIsIkCBC4JBmNYLjjos47eAUliQJAUhVhC4zgrcljwW0gSWCAHijKVeC+DIviSZAa4afI8i2D0RAdl52pRMkvCoCExTmuCRClNYpRuA4BTJHMoioJYjg9Eijj2V4S5isAYp5G0vxzEpjh+nsjgEHklBkiQ-yzqILRikG8icmQ1gzh2UJ5HkUReOm3AhOO5rLoE3ADNYiRtuAVwyNw8SWL45ouGSLiQHk9pmPE1hBnuvAPB4tReAEog4No2SWKIyzeEQcVptwmAPHkcyUNw2SY+O8R+uEazCFIZiWOaqChSEmAEG0DzgCEZKLGQXiBHMkPAHgYogLY3APHgnZuDmc5+jIlhXOEZCyCA9iQKILVlDCQZzLCMhRKxgyjPIMXcDNAzLpE45eAUUTgHkvDgPYmD2OaZIFKUQQhbYqouPu8gFOabjZMAyS5IkQajNM8Q6cuUJeHM0xkoE8hkvKjxzG0WiiCAIojngvClG0IAkKU4Dgi4NvCNLJ2WIEIRXJYlgPEQvhimSbXgMujhkl78QeG02i8NkcwtG445itw3DCL3ODZGs0yWGY3XyNHpTjJAPQtGYfpXGYEjTQ8muTVciToaMpJmG4gRWR4UJICAUilCEAwXI08gXBtB0tkUQlg-SlCDMkRIbgyD2C9tkMwMh4g9GWOAP0qBIA-WSEGbgvhUBXD9KIYABA-SW01G0MkZhxi8GXNkbIiRsi4PBGQMgthtBrgeMkWweQyCBjMFlOK4IQotA8L4AoZJLAeUsC4RwLUPDjgrKUHo2h7BinAGQUYiQvDyDaMfbQpxKBigKOCccmBkhIFzr4KQlwoSwyhFcWSs8gyODcMkcY4xEjgB-rcRIMgHgyFHvNSAth5whBwMkKQXhrA9D9A8RkOAXBEEPJQWo+4exIHBKGFw8RSGIWQqhdCqAsJGDMDQEg8MwAYCIBwEgohxxGHBHaIwvg7S0VYDQBiCAKJUSEPgYg5AqCdPoBoLQugCD6EMIJcwVg7BOFcJ4Hw-hg5hAmV0ORyRAiZ3ih4ZymlgCDHilcDwCQCilTIOaRwwBi69nCPIRwQQ8BZmcjIawHhew4F4D0QIAIMrhBCd4TKddlKbNGCGGQohAjgEjpcGJMxrhmBzkQZY9grjACDO-ew4Rh6OEwFEN+h5-yOHsBVdYFwZC1CiKMAKUgQANC1r4SAHhkh+gINkeQXQ3C8EcCAQIzlHDCHhDgcck1hC2DcO1YQ4IkDLkuXOC44RrBtGcl4eIUJMDxHBHECJSBkhkiRAyAgvohgeGXNwC4lBsi2FQHceCYhGjLnsuOEAZhlzJFQI4PA4RlhmGSGYMgbRwBtG4G0eQmBAjjCQDgeIZJgDZDyL4BucZ3h+nAK7KIZAGhIEZKY+QlgZAEEcOCNVwhZVEBAHgcsqAnRklsNMJAXRrBRD9JAHAfp7DcFsOaSgpQpjjEWE3JUHgyDxDeLYKI0x0gFC6IsPAZIyAgBwOEc0XhQEFHHD0HUthAjWEsJcHo45YSjAAkEc0yRRhTA8JQck8hKCWGXKMXsHhbA-k7S6YQlVTJ9weFcSAJAiiUHsFCbI3iChXDmLYXUYoXB3iiG4X0JApheBuNYQIAdSguH2N4QIqBbBJDmGQ8IbQiOazMNwUY8QWiUHkFcYQvh+a+EcFCZqBAXCoB6EGcEiR5BSEoC4Mwgbjl4nQlIeCHh2n0U4MgSABRinQCQMQ6AqBxAYGwC0P00BuAgHHDRUZvEJn8WMDMkS8zxJLKku7ZDJAohVgIHgcd9hEHjCMkQCDRJ7B5vSJQPAIR359AGNpJArQoTcGmMxmQEWuh3B0WIl2nMWgJTZGlNYlgCBvOJj8nAHlLjQivdwMUnR6PTBhmlOY4wChIAeGKHAAcMpkEsBw-oUIehsgvTIHo9hprLjwKIMghAzAgGSMkZcZI3Cd2EC1eQRokDLEGKBUQwgrjLAS5Kc0lheAeCiMIHqIBRCJF4NdcEqBlzLhIJrL1BArjmjyJgQhZlknAGXEQXrLFxbiaYB09gXAUCyYwtAWwKmsDQHU5p7TumeLjMmQJISszRILIksswIlmrjWds0OQkDx5AyDFO3BRLX9xNh+cuKY6ETkuDg1EPA+1zQtdzjRrZRJ5AhQ8P2pHjqSDNU5l0GQmRjweBS2luYoNMvZa8ikwIRBMDLm0OAZIUIyDjAeNoRdvQhSYDMAUP04JHAeBCMEElJBxghFsJQMs9zbACm4FCcY1hHBXD5J0JAIRSiUF8F4fMls3kkCIC4Sk4RMPgiDNoMkvQrhEEcOMJMlgtqtXMemMk-0kAyD9NkcEBASDgGEJYbg4QSAyCmAgIAA'

	const decoded6 = lzString.decompressFromEncodedURIComponent(legacyLink6)
	const decoded7 = lzString.decompressFromEncodedURIComponent(legacyLink7)
	assert.equal(isLegacyToml(decoded6), true)
	assert.equal(isLegacyToml(decoded7), true)
	assert.equal(validateSyncedToml(decoded6), 'Sample Launch Plan TOML')
	assert.equal(validateSyncedToml(decoded7), 'Nested Launch Plans')

	// Single-level table with dotted keys is detected as legacy TOML
	assert.equal(isLegacyToml('[Search]\nGoogle.default = "https://google.com"'), true)

	// Multiline non-TOML text does not bleed across newlines in legacy TOML detection
	assert.equal(isLegacyToml('MyPlan\n= 1'), false)
	assert.equal(isLegacyToml('[\nA\n.\nB\n]'), false)

	// Indented // comments are recognized as quote-free
	assert.equal(isLegacyToml('  // comment\nx = 1\n# G\n## E'), false)
})

test('handles UTF-8 BOM, indented first lines, and tab-separated headings consistently', () => {
	assert.deepEqual(parseQuoteFreePlan('\uFEFF# Search\n## Google\ndefault: https://google.com'), {
		Search: { Google: { default: 'https://google.com' } },
	})

	assert.throws(
		() => parseQuoteFreePlan('  # Search\n## Google\ndefault: https://google.com'),
		/Unexpected indented line \(line 1\)/
	)
	assert.throws(() => parseQuoteFreePlan('\tMy Plan'), /Unexpected indented line \(line 1\)/)

	assert.deepEqual(parseQuoteFreePlan('#\tSearch\n##\tGoogle\ndefault: https://google.com'), {
		Search: { Google: { default: 'https://google.com' } },
	})
	assert.deepEqual(parsePlan(formatPlan({ title: '#\tSearch' })), { title: '#\tSearch' })
})

test('formatPlan round-trips escaped titles, groups, engines, and empty values', () => {
	for (const title of [
		'Regular Title',
		'# Heading Title',
		'// Comment Title',
		'\\Leading Backslash',
		'title: Prefixed Title',
		'#1 No Space',
		'[A.B]',
		'a = 1',
	]) {
		const original = {
			title,
			GroupA: {
				Engine1: {
					ifquery: '',
					default: 'https://example.com/#frag',
				},
			},
		}
		const formatted = formatPlan(original)
		assert.deepEqual(parsePlan(formatted), original)
	}

	// Title-only TOML-like titles round-trip without misdetection as legacy TOML
	for (const title of ['[A.B]', 'a = 1', 'title = "x"']) {
		const formatted = formatPlan({ title })
		assert.equal(isLegacyToml(formatted), false)
		assert.deepEqual(parsePlan(formatted), { title })
	}

	// Multiline TOML title and rule values format into valid quote-free plans
	const multilineFormatted = formatPlan({
		title: 'Line 1\nLine 2',
		GroupA: {
			Engine1: {
				default: 'https://example.com/\nsearch?q=QUERY',
			},
		},
	})
	assert.deepEqual(parsePlan(multilineFormatted), {
		title: 'Line 1 Line 2',
		GroupA: {
			Engine1: {
				default: 'https://example.com/search?q=QUERY',
			},
		},
	})
})

test('appendPlan handles quote-free, legacy TOML, and mixed combinations', () => {
	const qfBase = 'Base Plan\n\n# Search\n## Google\ndefault: https://google.com?q=QUERY'
	const qfTitled = 'Extra Plan\n\n# News\n## HN\ndefault: https://news.ycombinator.com'
	const qfUntitled = '# Docs\n## MDN\ndefault: https://developer.mozilla.org'

	const combinedTitled = appendPlan(qfBase, qfTitled)
	assert.match(combinedTitled, /^Base Plan/m)
	assert.match(combinedTitled, /^\/\/ Extra Plan$/m)
	assert.equal(parsePlan(combinedTitled).title, 'Base Plan')
	assert.ok(parsePlan(combinedTitled).News)

	const combinedUntitled = appendPlan(qfBase, qfUntitled)
	assert.equal(parsePlan(combinedUntitled).title, 'Base Plan')
	assert.ok(parsePlan(combinedUntitled).Docs)

	const tomlBase = 'title = "Legacy Base"\n\n[G1.E1]\ndefault = "https://a.example"'
	const tomlAdd = 'title = "Legacy Add"\n\n[G2.E2]\ndefault = "https://b.example"'

	const bothToml = appendPlan(tomlBase, tomlAdd)
	assert.equal(isLegacyToml(bothToml), true)
	assert.equal(parsePlan(bothToml).title, 'Legacy Base')
	assert.ok(parsePlan(bothToml).G2)

	// Leading blank lines and CRLF in legacy TOML addition still comment out title =
	const tomlAddLeadingBlank =
		'\r\ntitle = "Legacy Add"\r\n\r\n[G2.E2]\r\ndefault = "https://b.example"\r\n'
	const bothTomlBlank = appendPlan(tomlBase, tomlAddLeadingBlank)
	const parsedBothBlank = parsePlan(bothTomlBlank)
	assert.equal(parsedBothBlank.title, 'Legacy Base')
	assert.equal('title' in parsedBothBlank.G1.E1, false)
	assert.ok(parsedBothBlank.G2)

	const mixedTomlBase = appendPlan(tomlBase, qfTitled)
	assert.equal(isLegacyToml(mixedTomlBase), false)
	assert.equal(parsePlan(mixedTomlBase).title, 'Legacy Base')
	assert.ok(parsePlan(mixedTomlBase).G1)
	assert.ok(parsePlan(mixedTomlBase).News)

	const mixedQfBase = appendPlan(qfBase, tomlAdd)
	assert.equal(isLegacyToml(mixedQfBase), false)
	assert.equal(parsePlan(mixedQfBase).title, 'Base Plan')
	assert.ok(parsePlan(mixedQfBase).Search)
	assert.ok(parsePlan(mixedQfBase).G2)

	// Empty-after-format legacy TOML base preserves the addition title
	const emptyTomlBase = appendPlan('title = ""', qfTitled)
	assert.equal(parsePlan(emptyTomlBase).title, 'Extra Plan')

	// Does not comment out ## headings as if they were a title
	const withOrphanHeading = appendPlan(qfBase, '## Orphan\nifquery: https://example.com')
	assert.doesNotMatch(withOrphanHeading, /^\/\/ ## Orphan$/m)
})

test('validateSyncedToml accepts quote-free and legacy plans and rejects invalid URLs', () => {
	assert.equal(
		validateSyncedToml(`Synced Plan

# Search
## Example
exclude: false
ifquery:
default: https://example.com/search?q=QUERY`),
		'Synced Plan'
	)

	assert.equal(
		validateSyncedToml(
			`title = "Legacy Synced"\n[Search.Example]\ndefault = "https://example.com"`
		),
		'Legacy Synced'
	)

	assert.throws(
		() => validateSyncedToml('# Search\n## Example\nifquery: https://example.com'),
		/needs a default URL/
	)
	assert.throws(
		() => validateSyncedToml('# Search\n## Example\ndefault: javascript:alert(1)'),
		/invalid default URL/
	)
})

test('built-in .txt plans parse as quote-free and pass synced validation', () => {
	const plansDir = path.resolve(import.meta.dirname, '../src/lib/plans')
	for (const file of ['default.txt', 'korea.txt', 'sample.txt', 'svelte.txt']) {
		const text = fs.readFileSync(path.join(plansDir, file), 'utf8')
		assert.equal(isLegacyToml(text), false, `${file} should not match legacy TOML`)
		const title = validateSyncedToml(text)
		assert.ok(title, `${file} should have a title`)
	}
})

test('markdown.md share links decompress as quote-free and validate cleanly', () => {
	const mdPath = path.resolve(import.meta.dirname, '../src/routes/doc/markdown.md')
	const md = fs.readFileSync(mdPath, 'utf8')
	const codeBlockMatch = md.match(/### The Launch Plan Format[\s\S]*?```\n([\s\S]*?)\n```/)
	assert.ok(codeBlockMatch, 'markdown.md should contain the format code block')

	const links = [...md.matchAll(/^\[(\d+)\]: \/\?p=([^&\s]+)(?:&q=[^\s]+)?$/gm)]
	assert.equal(links.length, 10)

	for (const [, id, compressed] of links) {
		const text = lzString.decompressFromEncodedURIComponent(compressed)
		assert.ok(text, `link [${id}] should decompress`)
		assert.equal(isLegacyToml(text), false, `link [${id}] should be quote-free`)
		const title = validateSyncedToml(text)
		assert.ok(title, `link [${id}] should have a valid title`)

		if (id === '6') {
			assert.equal(text, codeBlockMatch[1])
		}
		if (id === '7') {
			const nested = parsePlan(text)
			for (const [name, engine] of Object.entries(nested.Plans)) {
				const innerUrl = new URL(engine.default, 'https://example.invalid')
				const innerCompressed = innerUrl.searchParams.get('p')
				assert.ok(innerCompressed, `nested plan "${name}" should carry ?p=`)
				const innerText = lzString.decompressFromEncodedURIComponent(innerCompressed)
				assert.equal(
					isLegacyToml(innerText),
					false,
					`nested "${name}" should be quote-free`
				)
				assert.ok(validateSyncedToml(innerText), `nested "${name}" should validate`)
			}
		}
	}
})
