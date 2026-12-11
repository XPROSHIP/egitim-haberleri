declare module 'page-flip' {
  export class PageFlip {
    constructor(htmlElement: HTMLElement, settings: Record<string, unknown>)
    loadFromHTML(items: NodeListOf<HTMLElement> | HTMLElement[]): void
    flipNext(corner?: string): void
    flipPrev(corner?: string): void
    turnToPage(pageNum: number): void
    on(eventName: string, callback: (e: { data: unknown }) => void): void
    destroy(): void
  }
}
