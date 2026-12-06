# Production blog source recovery — 2026-12-06

## Source and scope

Recovered read-only from Oracle E1 `/var/www/synergy`: the root blog plus `be`, `en`, `hy`, `kk`, `ky`, `tg`, `uk`, and `uz` blog routes. The source capture contains 506 files: 504 HTML pages (55 articles plus one index in each of nine languages), root `blog.css`, and the blog sitemap. The recovery archive and exact SHA-256 manifest are at `E:\SYNERGY_SOURCE_RECOVERY\oracle-all-blog-routes-2026-12-06.tar.gz` and the adjacent extracted directory. All 506 captured file hashes matched Oracle.

## Pages source gap

Base revision: `f593a16d419ff43e5eeb830ee1becf40991a9680` (`origin/main`). It had no tracked blog routes; the current prefixed GitHub Pages `/blog/` returned 404. Oracle root and sampled localized blog routes returned 200.

## Pages compatibility and sitemap

The recovered production pages use root-relative links, which resolve outside a GitHub Pages project prefix. In this Pages branch, 6,561 root-relative `href`/`src` attributes across the 504 pages now point to the canonical Oracle origin `https://sinergychain.asia/`; canonical and hreflang tags remain on the same canonical domain. The root-relative link count is now zero.

The Oracle blog sitemap listed 41 locations while the production tree contains 504 localized HTML routes. The branch sitemap now lists all 504 routes with hreflang alternates, and `robots.txt` also advertises `https://sinergychain.asia/blog/sitemap.xml`.

## Deployment

This is a Pages release candidate on `codex/recover-production-blog`. It has not been pushed or published. Oracle article and localized source files remain unchanged.
