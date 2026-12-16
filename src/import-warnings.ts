import chalk from "chalk";

/*
 * 记录「规范化后的图标名 -> 首个导入的源文件路径」，用于检测命名冲突
 */
const importedIconSources = new Map<string, string>();

/**
 * 检测导入文件的命名规范化冲突并打印警告
 * @param relPath 源文件相对路径（含 subdir）
 * @param fileName 源文件名（不含扩展名）
 * @param keyword 规范化后的图标名
 */
export function warnOnKeywordConflict(relPath: string, fileName: string, keyword: string) {
	// 空名检测：importDirectory 内部对空 keyword 会静默跳过，提前明确提示
	if (!keyword) {
		console.warn(chalk.red(`✗ "${relPath}" 规范化后图标名为空，该文件将被跳过`));
		return;
	}

	// 规范化折叠检测：连续 -、首尾 - 被清理，或大小写被折叠
	if (keyword !== fileName) {
		console.warn(chalk.yellow(`⚠ "${relPath}" 规范化为图标名 "${keyword}"，请确认这是否符合预期`));
	}

	// 撞名检测：importDirectory 内部 fromSVG 会静默覆盖先导入的图标
	const existing = importedIconSources.get(keyword);
	if (existing) {
		console.warn(chalk.red(`✗ "${relPath}" 与 "${existing}" 规范化后同名 "${keyword}"，后者将覆盖前者`));
	}
	else {
		importedIconSources.set(keyword, relPath);
	}
}
