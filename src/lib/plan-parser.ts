import TOML from '@ltd/j-toml'

export type ParsedEngineRules = Record<string, string>
export type ParsedGroup = Record<string, ParsedEngineRules>
export type ParsedPlan = Record<string, unknown> & { title?: string }

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype'])

const NEW_FORMAT_LINE = /^(?:\/\/|(?:default|ifquery|iflink|lang_ko|exclude|target):)/m
const TOML_TABLE_LINE =
	/^\s*\[\s*(?:[A-Za-z0-9_-]+|"(?:[^"\\\n]|\\.)*"|'[^'\n]*')\s*\.\s*(?:[A-Za-z0-9_-]+|"(?:[^"\\\n]|\\.)*"|'[^'\n]*')(?:\s*\.\s*(?:[A-Za-z0-9_-]+|"(?:[^"\\\n]|\\.)*"|'[^'\n]*'))*\s*\]\s*(?:#.*)?$/m
const TOML_ASSIGN_LINE =
	/^\s*(?:[A-Za-z0-9_-]+|"(?:[^"\\\n]|\\.)*"|'[^'\n]*')\s*=\s*(?:["'{[]|true\b|false\b|-?\d)/m

function isPlainTable(value: unknown): value is Record<string, unknown> {
	return Object.prototype.toString.call(value) === '[object Object]'
}

function assertSafeKey(key: string, label: string, lineNumber: number): void {
	if (FORBIDDEN_KEYS.has(key)) {
		throw new Error(`Invalid ${label} name "${key}" on line ${lineNumber}.`)
	}
}

function escapeTitle(title: string): string {
	const trimmed = title.trim()
	if (/^(?:#{1,}\s|\/\/|\\|title:)/.test(trimmed)) {
		return `\\${trimmed}`
	}
	return trimmed
}

function commentOutQuoteFreeTitle(text: string): string {
	const lines = text.replace(/\r\n?/g, '\n').split('\n')
	for (let i = 0; i < lines.length; i++) {
		const trimmed = lines[i].trim()
		if (trimmed === '' || trimmed.startsWith('//')) continue
		if (!lines[i].startsWith('# ')) {
			lines[i] = `// ${lines[i]}`
		}
		break
	}
	return lines.join('\n')
}

export function isLegacyToml(text: string): boolean {
	const normalized = text.replace(/\r\n?/g, '\n')
	if (NEW_FORMAT_LINE.test(normalized)) {
		return false
	}
	return TOML_TABLE_LINE.test(normalized) || TOML_ASSIGN_LINE.test(normalized)
}

export function parseQuoteFreePlan(text: string): Record<string, unknown> {
	const lines = text.replace(/\r\n?/g, '\n').split('\n')
	const result: Record<string, unknown> = {}

	let started = false
	let currentGroup: Record<string, Record<string, string>> | undefined
	let currentEngine: Record<string, string> | undefined
	let lastRuleKey: string | undefined

	for (let index = 0; index < lines.length; index++) {
		const lineNumber = index + 1
		const rawLine = lines[index]
		const trimmed = rawLine.trim()

		if (trimmed === '') {
			lastRuleKey = undefined
			continue
		}

		if (trimmed.startsWith('//')) {
			continue
		}

		if (!started) {
			started = true
			if (rawLine.startsWith('# ')) {
				// Untitled plan: fall through to parse this line as the first # Group.
			} else if (rawLine.startsWith('## ')) {
				throw new Error(
					`Engine heading must appear under a "# Group" heading (line ${lineNumber}).`
				)
			} else if (/^#{3,}\s/.test(rawLine)) {
				throw new Error(
					`Unsupported heading level on line ${lineNumber}. Use # for groups and ## for engines.`
				)
			} else {
				let title: string
				if (trimmed.startsWith('\\')) {
					title = trimmed.slice(1)
				} else if (trimmed.startsWith('title:')) {
					title = trimmed.slice('title:'.length).trim()
				} else {
					title = trimmed
				}
				if (title !== '') {
					result.title = title
				}
				continue
			}
		}

		if (rawLine[0] === ' ' || rawLine[0] === '\t') {
			if (!currentEngine || !lastRuleKey) {
				throw new Error(`Unexpected indented line (line ${lineNumber}).`)
			}
			currentEngine[lastRuleKey] += trimmed
			continue
		}

		if (rawLine.startsWith('# ')) {
			const groupName = rawLine.slice(2).trim()
			if (!groupName) {
				throw new Error(`Group heading "# " cannot be empty (line ${lineNumber}).`)
			}
			if (groupName === 'title') {
				throw new Error(
					`Group name "title" is reserved for the plan title (line ${lineNumber}).`
				)
			}
			assertSafeKey(groupName, 'group', lineNumber)
			if (!Object.hasOwn(result, groupName)) {
				result[groupName] = {}
			}
			currentGroup = result[groupName] as Record<string, Record<string, string>>
			currentEngine = undefined
			lastRuleKey = undefined
			continue
		}

		if (rawLine.startsWith('## ')) {
			if (!currentGroup) {
				throw new Error(
					`Engine heading must appear under a "# Group" heading (line ${lineNumber}).`
				)
			}
			const engineName = rawLine.slice(3).trim()
			if (!engineName) {
				throw new Error(`Engine heading "## " cannot be empty (line ${lineNumber}).`)
			}
			assertSafeKey(engineName, 'engine', lineNumber)
			if (Object.hasOwn(currentGroup, engineName)) {
				throw new Error(`Duplicate engine "${engineName}" on line ${lineNumber}.`)
			}
			const engine: Record<string, string> = {}
			currentGroup[engineName] = engine
			currentEngine = engine
			lastRuleKey = undefined
			continue
		}

		if (/^#{3,}\s/.test(rawLine)) {
			throw new Error(
				`Unsupported heading level on line ${lineNumber}. Use # for groups and ## for engines.`
			)
		}

		if (!currentEngine) {
			throw new Error(
				`Expected a "# Group" or "## Engine" heading before "${trimmed}" (line ${lineNumber}).`
			)
		}

		if (/^https?:\/\//i.test(rawLine)) {
			throw new Error(
				`Missing rule key before URL on line ${lineNumber} (for example, "default: ${trimmed}").`
			)
		}

		const colonIndex = rawLine.indexOf(':')
		if (colonIndex === -1) {
			throw new Error(`Expected "key: value" rule (line ${lineNumber}).`)
		}

		const key = rawLine.slice(0, colonIndex).trim()
		if (!key) {
			throw new Error(`Rule key cannot be empty on line ${lineNumber}.`)
		}
		if (/\s/.test(key)) {
			throw new Error(`Rule key "${key}" cannot contain spaces (line ${lineNumber}).`)
		}
		assertSafeKey(key, 'rule', lineNumber)
		if (Object.hasOwn(currentEngine, key)) {
			throw new Error(`Duplicate rule "${key}" on line ${lineNumber}.`)
		}

		currentEngine[key] = rawLine.slice(colonIndex + 1).trim()
		lastRuleKey = key
	}

	return result
}

export function parsePlan(text: string): Record<string, unknown> {
	if (isLegacyToml(text)) {
		return TOML.parse(text) as Record<string, unknown>
	}
	return parseQuoteFreePlan(text)
}

export function isExcludedPlan(plan: { exclude?: boolean | string } | undefined): boolean {
	return plan?.exclude === 'true' || plan?.exclude === true
}

export function formatPlan(plan: Record<string, unknown>): string {
	const blocks: string[] = []

	if (typeof plan.title === 'string' && plan.title.trim() !== '') {
		blocks.push(escapeTitle(plan.title))
	}

	for (const [groupName, engines] of Object.entries(plan)) {
		if (groupName === 'title' || !isPlainTable(engines)) continue

		const groupLines: string[] = [`# ${groupName}`]
		for (const [engineName, rules] of Object.entries(engines)) {
			if (!isPlainTable(rules)) continue
			const engineLines: string[] = [`## ${engineName}`]
			for (const [key, value] of Object.entries(rules)) {
				if (value === undefined) continue
				const strValue = String(value)
				engineLines.push(strValue === '' ? `${key}:` : `${key}: ${strValue}`)
			}
			groupLines.push('', ...engineLines)
		}
		blocks.push(groupLines.join('\n'))
	}

	return blocks.join('\n\n')
}

export function appendPlan(baseText: string, additionText: string): string {
	if (!baseText.trim()) return additionText
	if (!additionText.trim()) return baseText

	const baseIsToml = isLegacyToml(baseText)
	const addIsToml = isLegacyToml(additionText)

	if (baseIsToml && addIsToml) {
		const noTitle = additionText.replace(/^(\s*title\s*=)/m, '# $1')
		return `${baseText.trimEnd()}\n\n${noTitle.replace(/^\n+|\n+$/g, '')}`
	}

	const normalizedBase = baseIsToml ? formatPlan(parsePlan(baseText)) : baseText
	const normalizedAddition = addIsToml ? formatPlan(parsePlan(additionText)) : additionText
	const noTitle = commentOutQuoteFreeTitle(normalizedAddition).replace(/^\n+|\n+$/g, '')

	if (!normalizedBase.trim()) return noTitle
	if (!noTitle.trim()) return normalizedBase
	return `${normalizedBase.trimEnd()}\n\n${noTitle}`
}
