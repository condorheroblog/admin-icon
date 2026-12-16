/** kebab-case → PascalCase：app-store-line → AppStoreLine */
function toPascal(name: string): string {
  return name
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");
}

function capitalize(word: string): string {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

/**
 * 图标名称的常见写法，供详情面板一键复制。
 * 以 prefix = ri、name = app-store-line 为例：
 * ri:app-store-line / app-store-line / AppStoreLine / ri-app-store-line /
 * ri/app-store-line / ri--app-store-line / riAppStoreLine / RiAppStoreLine /
 * <RiAppStoreLine/> / <ri-app-store-line/> / i-ri:app-store-line /
 * i-ri-app-store-line / icon-[ri--app-store-line]
 */
export function buildNameVariants(prefix: string, name: string): string[] {
  const pascal = toPascal(name);
  const prefixPascal = capitalize(prefix);
  return [
    `${prefix}:${name}`,
    name,
    pascal,
    `${prefix}-${name}`,
    `${prefix}/${name}`,
    `${prefix}--${name}`,
    `${prefix}${pascal}`,
    `${prefixPascal}${pascal}`,
    `<${prefixPascal}${pascal}/>`,
    `<${prefix}-${name}/>`,
    `i-${prefix}:${name}`,
    `i-${prefix}-${name}`,
    `icon-[${prefix}--${name}]`,
  ];
}
