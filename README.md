# RTL Free by RTLChat

[Chrome Web Store](https://chromewebstore.google.com/detail/ddblkikoaiihedkkhjklnlmheffpehgf) · [Website](https://rtlchat.com/) · [Privacy](https://rtlchat.com/privacy.html)

RTL Free corrects mixed Arabic and English paragraphs on websites you choose. Enable a site from the popup, grant Chrome access to that origin, and optionally customize typography and typing direction just for that site. Use Alt+Shift+R to toggle and Alt+Shift+F to switch fonts.

## Source release 2.0.0

- Restores the original direction when switched off and responds to streamed changes. Skips code descendants, editable content and link labels during digit conversion.
- English and Arabic interface, reading mode and per-site settings. Explicit direction choices can override the input direction of a page.
- Select text, right-click and choose Format selection in RTL Free to open only that text in a separate editor. This does not change the original selection on the page.
- The side panel formats Markdown, tables, code and math locally. Copy as rich HTML and plain text together, copy HTML source, download a DOCX, or choose Print and Save as PDF. Common equations export as editable Office math. Unsupported structures retain their original TeX.
- Drafts are opt-in. Save replaces the single local draft. Clear empties the editor and Delete removes the saved draft.

## Install and test locally

The store can be on an earlier version than this source release. For local testing, extract the release ZIP and use Load unpacked in Chrome developer mode, or point Load unpacked at the existing folder `rtl-free-v1.1`. Its historical name is retained so existing local installations keep the same path.

The extension includes its runtime dependencies locally. With Node 22 and npm, run `npm ci --ignore-scripts`, then `npm run vendor` to regenerate them from the lock file. Run `npm test` for the DOM and export tests. With Python 3.13, Playwright and Chromium available, run `python tests/extension.py artifacts`. The Chromium suite uses a disposable profile, mocked tab metadata for popup screenshots, and a separate test-only copy with a loopback grant for the content integration test. The release manifest never includes that grant.

## Website and store

The [site source](site/) includes the build and browser checks for rtlchat.com. Only the contents of `site/web/` belong on the web server. The shared editor is copied from the extension by `site/build.py`. See [store](store/) for the Arabic and English descriptions.

## Permissions and data flow

- storage saves settings including enabled domains to Chrome sync. Chrome may synchronize them across signed-in devices. The language preference and opt-in draft are local. Selected text is passed through session storage to the destination tab and cleared on retrieval or tab close.
- activeTab, scripting and optional HTTP(S) host permissions let RTL Free operate on sites the user enables. Disabling a site unregisters its scripts. Browser permissions can be managed separately in Chrome.
- contextMenus supplies shortcuts and selection formatting. sidePanel opens the optional workspace.
- No analytics or uploads of page text. Selecting a supported web font can load Google Fonts. The default site font and installed system fonts require no font download.
- Runtime libraries are Marked, DOMPurify, KaTeX and fflate. Third-party notices ship in the vendor directory.

## Developer

Developed by Fudhail Alqahali (`futh2`).

Software developer interested in cloud applications and artificial intelligence. I enjoy learning new technologies and sharing knowledge.

- LinkedIn: https://www.linkedin.com/in/fudhailalqahali
- Email: fudhailalqahali@gmail.com
