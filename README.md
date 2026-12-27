# Pos Laju Size & Vol Calc (`my-poslaju-size`)

Offline domestic parcel volumetric weight (`L × W × H ÷ 5000`), chargeable weight bracket, size limit check, and zone rate estimator for **Pos Laju / Pos Malaysia** across Peninsular Malaysia, Sabah, and Sarawak (`Zone 1–5`).

- **Applicable Region:** Malaysia (`MY`)
- **Languages:** Bahasa Melayu (`ms`) & English (`en`) in Beta; 100% client-side, zero uploads, single-file offline HTML exportable.
- **Formulas & Rules:**
  - Volumetric weight = `(Length × Width × Height in cm) ÷ 5000`
  - Chargeable weight = `max(actual weight, volumetric weight)`, billed in `0.50 kg` min, `0.25 kg` steps up to `2.00 kg`, `0.50 kg` steps up to `30.00 kg`
  - Standard counter limits: `30 kg` max weight, longest side `≤ 150 cm`, `L + W + H ≤ 250 cm`
  - Integer `sen` (`1 RM = 100 sen`) breakdown with `6%` Malaysian Logistics SST and optional Zone 4/5 East Malaysia air fuel surcharge.

## Local Verification

```powershell
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node ../webapp-kit/tools/stability-lint.mjs . --strict
node ../webapp-kit/tools/stability-smoke.mjs .
```

## License

MIT License — © 2026 TaiOne
