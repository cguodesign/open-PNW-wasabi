# Open Wasabi PNW

[Live site](https://cguodesign.github.io/open-PNW-wasabi/) · [GitHub](https://github.com/cguodesign/open-PNW-wasabi) · [Issues](https://github.com/cguodesign/open-PNW-wasabi/issues) · [MIT](LICENSE)

中文 · 日本語 · English

太平洋西北地区山葵栽培设计。7 套试制前方案、3D 预览、STEP、三语材料清单、28 条书目和活苗采购链接。切换语言不会清除购物记录。原始题名与作者不翻译。网站不托管第三方全文。

太平洋岸北西部向けのわさび栽培設計集。土耕・水耕の試作前設計、3Dモデル、部品表、研究資料の出典、苗の購入先を掲載しています。価格は参考値です。

Pacific Northwest wasabi design library. Compare untested soil and hydroponic designs, inspect 3D models, download STEP files and multilingual parts lists, browse research citations and find live plant starts. Estimates are historical and exclude the plants. Check current prices, shipping and availability with each supplier.

## 本地开发 / Local development

Use Node 24 and npm. Run `npm ci` once, then `npm run dev`. Open http://127.0.0.1:8766/ and refresh after saving changes. The server watches source files and serves only the audited dist output. Use `PORT=8767 npm run dev` to choose another port. `npm run preview` builds and serves without watching.

Shared controls use Radix Select in Select.jsx and theme variables in controls.css. Keep popup colors, focus styles, spacing and control sizes there. Test menu changes with `npm test`.

## Build & publish

Use Node 24. Run npm ci and npm test to build and check dist. Open dist/index.html or use an HTTP server. To create a self-contained preview next to this project run npm run offline. The single HTML file prepares its downloads locally before clicking. For a preview that blocks downloads, open the saved HTML directly in a browser.

GitHub Pages builds on pushes to main. To redeploy, run Publish Open Wasabi PNW manually on main. Only dist is deployed. No backend is required. Enable Issues for project feedback. No recipient is set for email drafts.

## Data review

Public data includes model geometry, item quantities and historical USD estimates, public product links, and reference metadata with original reading notes. No private database, batch purchasing notes, telemetry or source articles are required. Filter and checklist state stay in the browser. External links lead to third parties. Review feedback before sending.

npm test checks the release allowlist, data schema, file hashes, translation coverage, selected leak patterns, React interactions and model rendering. Before accepting changed data, review the full diff including exported CSV and CAD metadata. Only then run node audit.cjs --record and rerun npm test. Never copy the parent workspace into this repository.

## License

MIT applies to project code and original designs, including exported CAD. Third-party publications, trademarks and linked products retain their respective rights. Frontend dependency licenses are reproduced in NOTICES.txt.

## Parts gallery and IoT

The gallery groups the 253 entries by ID and name. A match across versions does not establish fit. parts.json lists model tags and a conservative subset of nonstructural transfer candidates for four soil-to-hydro pairs. Check dimensions and connections before reuse. Each preview isolates the matching assembly geometry, which can include multiple instances and placeholders. Category icons indicate entries without separate geometry. Status labels reflect documentation coverage, not certification.

IoT reports the current stage, next steps and date of the last status review. The searchable IoT list describes each part’s intended function and links to models and materials. The v0.27 monitoring comparison and localized CSV cover seven shared groups and H15. The 61 checks cover the offline software suite, not hardware. No firmware, raw logs or device credentials are included.
