/**
 * The words the engine itself puts on a page, in the languages the sites use: English, German, and
 * Chinese on the translations (`Note.zh.md`). Another language is another object of this type.
 */
const en = {
  explorer: "Explorer",
  menu: "Menu",
  close: "Close",
  search: "Search",
  searchPlaceholder: "Search for something",
  noResults: "No results.",
  otherSites: "On other sites",
  theme: "Light or dark",
  readerMode: "Reader mode",
  graph: "Graph View",
  wholeGraph: "Graph of the whole site",
  copyCode: "Copy the code",
  notation: "Notation",
  enlarge: "Enlarge the diagram",
  smaller: "Smaller",
  larger: "Larger",
  contents: "Table of Contents",
  backlinks: "Backlinks",
  recentNotes: "Recent Notes",
  seeMore: (n: number) => `See ${n} more →`,
  by: "by",
  readingTime: (minutes: number) => `${minutes} min read`,
  home: "Home",
  breadcrumbs: "Breadcrumbs",
  createdWith: "Created with",
  folder: (name: string) => `Folder: ${name}`,
  tag: (name: string) => `Tag: ${name}`,
  tagIndex: "Tag Index",
  itemsInFolder: (n: number) => (n === 1 ? "1 item" : `${n} items`) + " under this folder.",
  itemsWithTag: (n: number) => (n === 1 ? "1 item" : `${n} items`) + " with this tag.",
  showingFirst: (n: number) => `Showing the first ${n}.`,
  totalTags: (n: number) => `Found ${n} total tags.`,
  notFound: "Not Found",
  notFoundText: "Either this page is private or doesn't exist.",
  returnHome: "Return to Homepage",
}

export type Strings = typeof en

/** as Quartz's `de-DE`, where it had the same words */
const de: Strings = {
  explorer: "Explorer",
  menu: "Menü",
  close: "Schließen",
  search: "Suche",
  searchPlaceholder: "Suche nach etwas",
  noResults: "Keine Ergebnisse.",
  otherSites: "Auf anderen Seiten",
  theme: "Hell oder dunkel",
  readerMode: "Lesemodus",
  graph: "Graphansicht",
  wholeGraph: "Graph der ganzen Website",
  copyCode: "Code kopieren",
  notation: "Notation",
  enlarge: "Diagramm vergrößern",
  smaller: "Kleiner",
  larger: "Größer",
  contents: "Inhaltsverzeichnis",
  backlinks: "Backlinks",
  recentNotes: "Zuletzt bearbeitete Seiten",
  seeMore: (n) => `${n} weitere ansehen →`,
  by: "von",
  readingTime: (minutes) => `${minutes} Min. Lesezeit`,
  home: "Startseite",
  breadcrumbs: "Brotkrumen",
  createdWith: "Erstellt mit",
  folder: (name) => `Ordner: ${name}`,
  tag: (name) => `Tag: ${name}`,
  tagIndex: "Tag-Übersicht",
  itemsInFolder: (n) => (n === 1 ? "1 Datei" : `${n} Dateien`) + " in diesem Ordner.",
  itemsWithTag: (n) => (n === 1 ? "1 Datei" : `${n} Dateien`) + " mit diesem Tag.",
  showingFirst: (n) => `Die ersten ${n} werden angezeigt.`,
  totalTags: (n) => (n === 1 ? "1 Tag" : `${n} Tags`) + " insgesamt.",
  notFound: "Nicht gefunden",
  notFoundText: "Diese Seite ist entweder nicht öffentlich oder existiert nicht.",
  returnHome: "Zur Startseite",
}

/** as Quartz's `zh-CN` */
const zh: Strings = {
  explorer: "探索",
  menu: "菜单",
  close: "关闭",
  search: "搜索",
  searchPlaceholder: "搜索些什么",
  noResults: "没有结果。",
  otherSites: "其他网站",
  theme: "亮色或暗色",
  readerMode: "阅读模式",
  graph: "关系图谱",
  wholeGraph: "全站图谱",
  copyCode: "复制代码",
  notation: "记号",
  enlarge: "放大图表",
  smaller: "缩小",
  larger: "放大",
  contents: "目录",
  backlinks: "反向链接",
  recentNotes: "最近的笔记",
  seeMore: (n) => `查看更多${n}篇笔记 →`,
  by: "by",
  readingTime: (minutes) => `${minutes}分钟阅读`,
  home: "Home",
  breadcrumbs: "路径",
  createdWith: "Created with",
  folder: (name) => `文件夹: ${name}`,
  tag: (name) => `标签: ${name}`,
  tagIndex: "标签索引",
  itemsInFolder: (n) => `此文件夹下有${n}条笔记。`,
  itemsWithTag: (n) => `此标签下有${n}条笔记。`,
  showingFirst: (n) => `显示前${n}条。`,
  totalTags: (n) => `总共有${n}个标签。`,
  notFound: "无法找到",
  notFoundText: "私有笔记或笔记不存在。",
  returnHome: "返回首页",
}

const languages: Record<string, Strings> = { en, de, zh }

/** in the language of the locale (`zh-CN`), or in English */
export const stringsFor = (locale: string): Strings => languages[locale.split("-")[0]] ?? en

/** `Dec 04, 2026`; in UTC, so that a build does not depend on the builder's time zone */
export function formatDate(iso: string, locale: string): string {
  return new Date(iso).toLocaleDateString(locale, {
    year: "numeric",
    month: "short",
    day: "2-digit",
    timeZone: "UTC",
  })
}
