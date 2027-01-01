# Public widget embedding protection

The original public UI is restricted on a best-effort basis to the exact origins
https://ourhindudharm.blogspot.com and https://ourhindudharm.github.io.
Local development and direct official Pages previews remain available.
The guard checks the document origin, available ancestor origins, and referrer.
Known foreign hosts show an official-site link without forced navigation.
Unknown ancestor evidence is allowed to preserve existing no-referrer embeds
in browsers without ancestorOrigins. This is deliberately not a security boundary.
It cannot prevent copying or modification of public code or data. It does not
change astronomical algorithms, approved festival rules, dependencies' licenses
or public-domain content rights.

For strong anti-framing, serve the pages from a header-capable host with
Content-Security-Policy: frame-ancestors https://ourhindudharm.blogspot.com https://ourhindudharm.github.io
(and update the list for any approved new official domains). The directive must
be an HTTP response header, not a meta tag. Verify Blogger and mobile before
changing production hosting. Protect premium endpoints using server-side
authentication/authorization and keep secrets out of delivered JavaScript.

Existing live Blogger article HTML is not edited by this repository.
In particular, a previously pasted standalone inline name catalogue needs
the updated snippet if it does not use the repository-hosted page.
