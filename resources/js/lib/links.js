/**
 * Point an on-page anchor ("#contact") at the home page ("/#contact"), for
 * links shown on pages other than home. Other links are returned unchanged.
 */
export function pageLink(href) {
    return typeof href === 'string' && href.startsWith('#') ? `/${href}` : href;
}
