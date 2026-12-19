export function symbolMarkup(name: string, size?: number) {
  return `<span aria-hidden="true" style="font-family:'Material Symbols Rounded Variable';font-size:${size ? `${size}px` : '1em'};line-height:1">${name}</span>`
}
