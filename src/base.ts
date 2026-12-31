/// <reference types="vite/client" />
/** Where the site lives: "/" on its own domain, "/BMW-Museum-/" on GitHub Pages. */
const BASE = import.meta.env.BASE_URL;
export const basename = BASE.replace(/\/$/, '') || '/';
/** Address of a page or file, given as if the site were at the root of its domain. */
export const at = (path: string) => BASE + path.replace(/^\//, '');
/** The current page as the router names it, without the folder the site lives in. */
export const here = () => '/' + (location.pathname + location.search).slice(BASE.length);
