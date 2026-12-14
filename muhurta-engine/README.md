# Muhurta engine

Independent branch for the 2026–2040 IST engine. No changes to the public page.

## Shared code pins

* `sphuta-v1.mjs` is the unmodified Panchang core from #934 at
  0b51c9a8802a6cad1847e7e128959aba201496e0 (same import depth, existing root
  solver). Keep this pin until that draft lands, then import the shared path.
* `kundli/*.mjs` comes unchanged from OurHinduDharm/Kundli
  3adbb36ee7c7754eaa0aea2c770c5a3e53fe4971 under src/ except for lagna.mjs,
  a re-export of the identical Panchang geometry. See the upstream
  [rights notice](https://github.com/OurHinduDharm/Kundli/blob/3adbb36ee7c7754eaa0aea2c770c5a3e53fe4971/NOTICE.md).
  These are local, reviewable ESM dependencies. No remote scripts or birth data requests.
* Astronomy Engine 2.1.19 and @ishubhamx/panchangam-js 3.0.0 are host inputs.
  Verification data and research dependencies are separate from runtime.
