/**
 * Comment Next skin - shadow root styles and emote panel placement.
 *
 * Every element the widget renders lives in an open shadow root, so page-level
 * CSS cannot reach it. This script appends one style element to each widget it
 * finds and keeps the desktop emote panel anchored to its trigger button.
 */
(function () {
  'use strict';

  if (window.__commentSkinInstalled) {
    return;
  }
  window.__commentSkinInstalled = true;

  var HOST_SELECTOR = 'comment-widget, comment-next';
  var SHADOW_CSS = `    /* Pagination */
    [class*="comment-next-pagination"],
    [class*="comment-next-pager"],
    .comment-next-comments nav,
    .comment-next-comments [role="navigation"] {
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      flex-wrap: wrap !important;
      gap: 8px !important;
      width: 100% !important;
      margin: 22px auto 6px !important;
      padding: 0 !important;
      list-style: none !important;
    }
    [class*="comment-next-pagination"] button,
    [class*="comment-next-pagination"] a,
    [class*="comment-next-pager"] button,
    [class*="comment-next-pager"] a,
    .comment-next-comments nav button,
    .comment-next-comments nav a,
    .comment-next-comments [role="navigation"] button,
    .comment-next-comments [role="navigation"] a {
      box-sizing: border-box !important;
      display: inline-flex !important;
      align-items: center !important;
      justify-content: center !important;
      min-width: 36px !important;
      height: 36px !important;
      padding: 0 12px !important;
      margin: 0 !important;
      border: 1px solid var(--cc-border, #e3e8ee) !important;
      border-radius: var(--cc-radius-control, .625rem) !important;
      background: var(--cc-surface, #fff) !important;
      color: var(--cc-muted, #8993a0) !important;
      font-size: 13px !important;
      font-weight: 500 !important;
      line-height: 1 !important;
      cursor: pointer !important;
      transition: border-color .16s ease, background .16s ease, color .16s ease, box-shadow .16s ease, transform .12s ease !important;
    }
    [class*="comment-next-pagination"] button:hover:not(:disabled):not([aria-current="page"]):not([data-active]),
    [class*="comment-next-pagination"] a:hover,
    [class*="comment-next-pager"] button:hover:not(:disabled):not([aria-current="page"]):not([data-active]),
    [class*="comment-next-pager"] a:hover,
    .comment-next-comments nav button:hover:not(:disabled):not([aria-current="page"]):not([data-active]),
    .comment-next-comments nav a:hover {
      border-color: var(--cc-pin-border, oklch(.82 .07 250)) !important;
      background: var(--cc-pin-soft, oklch(.95 .03 250)) !important;
      color: var(--cc-pin-hover, oklch(.62 .13 250)) !important;
    }
    [class*="comment-next-pagination"] button:active:not(:disabled),
    [class*="comment-next-pager"] button:active:not(:disabled),
    .comment-next-comments nav button:active:not(:disabled) {
      transform: scale(.96) !important;
    }
    [class*="comment-next-pagination"] button:disabled,
    [class*="comment-next-pagination"] a[aria-disabled="true"],
    [class*="comment-next-pager"] button:disabled,
    .comment-next-comments nav button:disabled {
      opacity: .38 !important;
      cursor: not-allowed !important;
      box-shadow: none !important;
      background: var(--cc-surface-soft, #f4f6f8) !important;
      border-color: var(--cc-border-soft, #edf0f4) !important;
      color: var(--cc-muted, #8993a0) !important;
    }
    [class*="comment-next-pagination"] button[aria-current="page"],
    [class*="comment-next-pagination"] button[data-active],
    [class*="comment-next-pagination"] button[aria-selected="true"],
    [class*="comment-next-pager"] button[aria-current="page"],
    [class*="comment-next-pager"] button[data-active],
    [class*="comment-next-pager"] button[aria-selected="true"],
    .comment-next-comments nav button[aria-current="page"],
    .comment-next-comments nav button[data-active] {
      background: var(--cc-pin, oklch(.7 .14 250)) !important;
      border-color: transparent !important;
      color: var(--cc-pin-ink, #fff) !important;
      font-weight: 600 !important;
      opacity: 1 !important;
      cursor: default !important;
      box-shadow: 0 5px 13px -5px var(--cc-pin-shadow, oklch(.7 .14 250 / .28)) !important;
    }

    /* Latest / hottest / oldest switch */
    .comment-next-comments-bar {
      display: flex !important;
      align-items: center !important;
      justify-content: space-between !important;
      flex-wrap: wrap !important;
      gap: 12px !important;
      padding: 4px 0 12px !important;
      margin-bottom: 4px !important;
      border-bottom: 1px solid var(--cc-border-soft, #edf0f4) !important;
    }
    .comment-next-comments-tabs {
      display: inline-flex !important;
      align-items: center !important;
      gap: 2px !important;
      padding: 3px !important;
      border: 0 !important;
      border-radius: 14px !important;
      background: var(--cc-pin-track, color-mix(in oklab, oklch(.7 .14 250) 7%, transparent)) !important;
    }
    .comment-next-comments-tabs button {
      box-sizing: border-box !important;
      min-height: 30px !important;
      padding: 0 13px !important;
      border: 0 !important;
      border-radius: var(--cc-radius-control, .625rem) !important;
      background: transparent !important;
      color: var(--cc-muted, #8993a0) !important;
      font-size: 13px !important;
      font-weight: 600 !important;
      white-space: nowrap !important;
      cursor: pointer !important;
      /* The active pill is solid white; cross-fading it makes both pills look
         half-lit for a frame when the sort changes. */
      transition: none !important;
    }
    .comment-next-comments-tabs button:hover {
      color: var(--cc-name, #354252) !important;
    }
    /* While the list reloads the widget disables all three pills, and its
       opacity: .62 makes the inactive labels flash to a disabled grey. */
    .comment-next-comments-tabs button:disabled {
      opacity: 1 !important;
      cursor: pointer !important;
    }
    .comment-next-comments-tabs button.comment-next-comments-tab-active,
    .comment-next-comments-tabs button[aria-pressed="true"] {
      background: var(--cc-pin, oklch(.7 .14 250)) !important;
      color: var(--cc-pin-ink, #fff) !important;
      font-weight: 600 !important;
      box-shadow: 0 4px 12px -6px var(--cc-pin-shadow, oklch(.7 .14 250 / .28)) !important;
    }
    .comment-next-comments-count {
      color: var(--cc-placeholder, #a0aab5) !important;
      font-size: 12.5px !important;
      font-weight: 500 !important;
    }

    /* Comment composer only */
    .comment-next-composer-frame {
      width: 100% !important;
      max-width: 100% !important;
      margin: 0 0 22px !important;
    }
    .comment-next-composer-surface {
      overflow: hidden !important;
      border: 1px solid var(--cc-border, #e3e8ee) !important;
      border-radius: var(--cc-radius-card, 1rem) !important;
      background: var(--cc-surface, #fff) !important;
      box-shadow: var(--cc-shadow-card) !important;
      transition: border-color .18s ease, box-shadow .18s ease !important;
    }
    .comment-next-composer:focus-within .comment-next-composer-surface {
      border-color: var(--cc-pin-border, oklch(.82 .07 250)) !important;
      box-shadow: 0 0 0 3px color-mix(in oklab, var(--cc-pin, oklch(.7 .14 250)) 14%, transparent), var(--cc-shadow-card) !important;
    }
    .comment-next-composer-writing,
    .comment-next-editor-wrap {
      min-width: 0 !important;
      max-width: 100% !important;
    }
    .comment-next-editor {
      box-sizing: border-box !important;
      min-height: 116px !important;
      padding: 15px 16px 12px !important;
      color: var(--cc-text, #27313f) !important;
      font-size: 14.5px !important;
      line-height: 1.72 !important;
    }
    .comment-next-footer {
      display: flex !important;
      align-items: center !important;
      justify-content: space-between !important;
      flex-wrap: nowrap !important;
      gap: 9px !important;
      padding: 9px 12px !important;
      border-top: 1px solid var(--cc-border-soft, #edf0f4) !important;
      background: var(--cc-surface, #fff) !important;
    }
    .comment-next-footer-left,
    .comment-next-footer-tools,
    .comment-next-insert-tools-region,
    .comment-next-insert-tools,
    .comment-next-submit-area {
      display: flex !important;
      align-items: center !important;
      gap: 7px !important;
      min-width: 0 !important;
    }
    .comment-next-footer-left {
      flex: 1 1 auto !important;
      flex-wrap: nowrap !important;
      justify-content: flex-start !important;
    }
    .comment-next-footer-identity,
    .comment-next-footer-tools,
    .comment-next-insert-tools-region,
    .comment-next-insert-tools {
      flex: 0 0 auto !important;
      flex-wrap: nowrap !important;
    }
    .comment-next-submit-area {
      flex: 0 0 auto !important;
      flex-wrap: nowrap !important;
      justify-content: flex-end !important;
      margin-left: auto !important;
    }
    .comment-next-composer-identity,
    .comment-next-tool-button {
      box-sizing: border-box !important;
      display: inline-flex !important;
      flex: 0 0 auto !important;
      align-items: center !important;
      justify-content: center !important;
      width: 34px !important;
      min-width: 34px !important;
      height: 34px !important;
      min-height: 34px !important;
      padding: 0 !important;
      border: 0 !important;
      border-radius: var(--cc-radius-control, .625rem) !important;
      background: transparent !important;
      color: var(--cc-muted, #8993a0) !important;
      transition: color .16s ease, background .16s ease, transform .16s ease !important;
    }
    .comment-next-composer-identity:hover,
    .comment-next-tool-button:hover {
      background: var(--cc-surface-soft, #f4f6f8) !important;
      color: var(--cc-pin-hover, oklch(.62 .13 250)) !important;
    }
    .comment-next-tool-button:active,
    .comment-next-composer-identity:active {
      transform: scale(.96) !important;
    }
    .comment-next-submit-button {
      box-sizing: border-box !important;
      display: inline-flex !important;
      flex: 0 0 auto !important;
      align-items: center !important;
      justify-content: center !important;
      gap: 8px !important;
      min-height: 36px !important;
      padding: 0 15px !important;
      border: 0 !important;
      border-radius: var(--cc-radius-control, .625rem) !important;
      background: var(--cc-pin, oklch(.7 .14 250)) !important;
      color: var(--cc-pin-ink, #fff) !important;
      font-size: 13px !important;
      font-weight: 600 !important;
      white-space: nowrap !important;
      box-shadow: 0 4px 12px -7px var(--cc-pin-shadow, oklch(.7 .14 250 / .35)) !important;
      transition: background .16s ease, box-shadow .16s ease, transform .16s ease !important;
    }
    .comment-next-submit-button:hover:not(:disabled) {
      background: var(--cc-pin-hover, oklch(.62 .13 250)) !important;
      box-shadow: 0 6px 15px -7px var(--cc-pin-shadow, oklch(.7 .14 250 / .35)) !important;
    }
    .comment-next-submit-button:active:not(:disabled) {
      transform: translateY(1px) scale(.98) !important;
    }

    /* QQ-inspired emoji picker: five-column grid and bottom category dock */
    .comment-next-emote-panel {
      box-sizing: border-box !important;
      position: fixed !important;
      inset: auto !important;
      left: clamp(12px, var(--comment-next-emote-fixed-left, 12px), calc(100vw - min(var(--comment-next-emote-fixed-width, 520px), calc(100vw - 24px)) - 12px)) !important;
      top: var(--comment-next-emote-fixed-top, 12px) !important;
      z-index: 9999 !important;
      display: flex !important;
      flex-direction: column !important;
      width: min(var(--comment-next-emote-fixed-width, 520px), calc(100vw - 24px)) !important;
      height: auto !important;
      max-width: calc(100vw - 24px) !important;
      max-height: calc(100dvh - 24px) !important;
      min-width: 0 !important;
      min-height: 0 !important;
      margin: 0 !important;
      padding: 8px !important;
      gap: 0 !important;
      overflow: hidden !important;
      border: 1px solid var(--cc-border, #e3e8ee) !important;
      border-radius: var(--cc-radius-card, 1rem) !important;
      background: var(--cc-panel, #fff) !important;
      color: var(--cc-text, #27313f) !important;
      box-shadow: var(--cc-shadow-panel) !important;
      backdrop-filter: none !important;
      -webkit-backdrop-filter: none !important;
      overscroll-behavior: contain !important;
      animation: none !important;
      transition: none !important;
      will-change: auto !important;
    }
    .comment-next-emote-panel:popover-open {
      display: flex !important;
    }

    /* Search row: the whole row is one pill. The field and the "N 个表情"
       counter sit inside it, split by a hairline, so the counter no longer
       brings a second box of its own. */
    .comment-next-emote-head {
      box-sizing: border-box !important;
      display: flex !important;
      flex: 0 0 auto !important;
      align-items: stretch !important;
      gap: 0 !important;
      min-width: 0 !important;
      min-height: 0 !important;
      margin: 0 0 10px !important;
      padding: 0 !important;
      border: 1px solid var(--cc-border, #e3e8ee) !important;
      border-radius: 999px !important;
      background: var(--cc-surface-soft, #f4f6f8) !important;
      transition: border-color .15s ease, background .15s ease !important;
    }
    .comment-next-emote-head:has(.comment-next-emote-search:focus-within) {
      border-color: var(--cc-pin-border, oklch(.82 .07 250)) !important;
      background: var(--cc-surface, #fff) !important;
    }
    .comment-next-emote-search {
      box-sizing: border-box !important;
      display: flex !important;
      flex: 1 1 auto !important;
      width: auto !important;
      max-width: none !important;
      align-items: center !important;
      min-width: 0 !important;
      height: 38px !important;
      gap: 8px !important;
      padding: 0 12px 0 14px !important;
      border: 0 !important;
      border-radius: 999px 0 0 999px !important;
      background: transparent !important;
      color: var(--cc-muted, #8993a0) !important;
    }
    .comment-next-emote-search:focus-within {
      border: 0 !important;
      background: transparent !important;
      box-shadow: none !important;
    }
    /* Material Symbols "search", drawn as a mask so the glyph follows the
       muted text colour in both schemes. */
    .comment-next-emote-search > span {
      flex: 0 0 auto !important;
      width: 16px !important;
      height: 16px !important;
      font-size: 0 !important;
      line-height: 0 !important;
      color: var(--cc-muted, #8993a0) !important;
      background-color: currentColor !important;
      -webkit-mask: url("data:image/svg+xml;utf8,%3Csvg%20xmlns%3D'http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg'%20viewBox%3D'0%20-960%20960%20960'%3E%3Cpath%20d%3D'M784-120%20532-372q-30%2024-69%2038t-83%2014q-109%200-184.5-75.5T120-580q0-109%2075.5-184.5T380-840q109%200%20184.5%2075.5T640-580q0%2044-14%2083t-38%2069l252%20252-56%2056ZM380-400q75%200%20127.5-52.5T560-580q0-75-52.5-127.5T380-760q-75%200-127.5%2052.5T200-580q0%2075%2052.5%20127.5T380-400Z'%2F%3E%3C%2Fsvg%3E") center / 16px 16px no-repeat !important;
      mask: url("data:image/svg+xml;utf8,%3Csvg%20xmlns%3D'http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg'%20viewBox%3D'0%20-960%20960%20960'%3E%3Cpath%20d%3D'M784-120%20532-372q-30%2024-69%2038t-83%2014q-109%200-184.5-75.5T120-580q0-109%2075.5-184.5T380-840q109%200%20184.5%2075.5T640-580q0%2044-14%2083t-38%2069l252%20252-56%2056ZM380-400q75%200%20127.5-52.5T560-580q0-75-52.5-127.5T380-760q-75%200-127.5%2052.5T200-580q0%2075%2052.5%20127.5T380-400Z'%2F%3E%3C%2Fsvg%3E") center / 16px 16px no-repeat !important;
    }
    .comment-next-emote-search input {
      box-sizing: border-box !important;
      flex: 1 1 auto !important;
      width: 100% !important;
      min-width: 0 !important;
      height: 100% !important;
      padding: 0 !important;
      border: 0 !important;
      outline: 0 !important;
      background: transparent !important;
      box-shadow: none !important;
      color: var(--cc-text, #27313f) !important;
      font: inherit !important;
      font-size: 13px !important;
    }
    .comment-next-emote-search input::placeholder {
      color: var(--cc-placeholder, #a0aab5) !important;
    }
    /* Counter: plain text inside the pill, separated by a hairline drawn as a
       pseudo element so it never touches the rounded caps. */
    .comment-next-emote-count {
      box-sizing: border-box !important;
      position: relative !important;
      display: inline-flex !important;
      flex: 0 0 auto !important;
      align-items: center !important;
      justify-content: center !important;
      height: 38px !important;
      margin: 0 !important;
      padding: 0 13px 0 12px !important;
      border: 0 !important;
      border-radius: 0 999px 999px 0 !important;
      background: transparent !important;
      color: var(--cc-muted, #8993a0) !important;
      font-size: 11px !important;
      font-weight: 600 !important;
      letter-spacing: .02em !important;
      line-height: 1 !important;
      white-space: nowrap !important;
      font-variant-numeric: tabular-nums !important;
      transition: color .15s ease !important;
    }
    .comment-next-emote-count::before {
      content: "" !important;
      position: absolute !important;
      left: 0 !important;
      top: 9px !important;
      bottom: 9px !important;
      width: 1px !important;
      background: var(--cc-border-soft, #edf0f4) !important;
    }
    .comment-next-emote-head:has(.comment-next-emote-search:focus-within) .comment-next-emote-count {
      color: var(--cc-pin-hover, oklch(.62 .13 250)) !important;
    }

    .comment-next-emote-body {
      display: flex !important;
      flex: 1 1 auto !important;
      flex-direction: column !important;
      min-width: 0 !important;
      min-height: 0 !important;
      gap: 0 !important;
      overflow: hidden !important;
      background: transparent !important;
    }
    .comment-next-emote-body-searching {
      display: flex !important;
      flex-direction: column !important;
    }
    .comment-next-emote-body-searching .comment-next-emote-tabs {
      display: flex !important;
    }

    /* Main content remains above; category selector is a bottom dock on desktop and mobile */
    .comment-next-emote-content {
      box-sizing: border-box !important;
      display: flex !important;
      order: 1 !important;
      flex: 0 0 auto !important;
      flex-direction: column !important;
      width: 100% !important;
      min-width: 0 !important;
      min-height: 0 !important;
      /* Three whole rows, nothing clipped. */
      height: calc(3 * 76px + 2 * 5px + 7px) !important;
      padding: 5px 3px 2px !important;
      overflow-x: hidden !important;
      overflow-y: auto !important;
      overscroll-behavior: contain !important;
      scrollbar-width: thin !important;
      scrollbar-color: var(--cc-border, #e3e8ee) transparent !important;
    }
    .comment-next-emote-tabs {
      box-sizing: border-box !important;
      display: flex !important;
      order: 2 !important;
      flex: 0 0 auto !important;
      flex-direction: row !important;
      flex-wrap: wrap !important;
      align-items: center !important;
      justify-content: center !important;
      gap: 6px !important;
      width: 100% !important;
      min-width: 0 !important;
      min-height: 48px !important;
      max-height: none !important;
      margin: 0 !important;
      padding: 7px 4px 2px !important;
      overflow: visible !important;
      border: 0 !important;
      border-radius: 0 !important;
      background: transparent !important;
      box-shadow: none !important;
      scrollbar-width: none !important;
    }
    .comment-next-emote-tabs::-webkit-scrollbar {
      display: none !important;
    }
    .comment-next-emote-tabs button {
      box-sizing: border-box !important;
      display: inline-flex !important;
      flex: 0 0 auto !important;
      align-items: center !important;
      justify-content: center !important;
      gap: 7px !important;
      min-width: 0 !important;
      min-height: 36px !important;
      height: 36px !important;
      margin: 0 !important;
      padding: 0 12px !important;
      border: 1px solid transparent !important;
      border-radius: var(--cc-radius-control, .625rem) !important;
      background: transparent !important;
      color: var(--cc-muted, #8993a0) !important;
      font-size: 12px !important;
      font-weight: 500 !important;
      white-space: nowrap !important;
      cursor: pointer !important;
      transition: color .14s ease, background .14s ease, border-color .14s ease, transform .14s ease !important;
    }
    .comment-next-emote-tabs button:hover {
      color: var(--cc-text, #27313f) !important;
      background: var(--cc-surface-soft, #f4f6f8) !important;
    }
    .comment-next-emote-tabs button:active {
      transform: scale(.97) !important;
    }
    .comment-next-emote-tabs button.comment-next-emote-tab-active,
    .comment-next-emote-tabs button[aria-pressed="true"] {
      border-color: color-mix(in srgb, var(--cc-pin, oklch(.7 .14 250)) 20%, transparent) !important;
      background: var(--cc-pin-soft, oklch(.95 .03 250)) !important;
      color: var(--cc-pin-hover, oklch(.62 .13 250)) !important;
      font-weight: 600 !important;
      box-shadow: none !important;
    }
    .comment-next-emote-tabs button > span:not(.cc-emote-tab-thumb) {
      display: inline-block !important;
      min-width: 0 !important;
      overflow: hidden !important;
      text-overflow: ellipsis !important;
      white-space: nowrap !important;
    }
    .comment-next-emote-tabs button .cc-emote-tab-thumb {
      display: block !important;
      flex: 0 0 23px !important;
      width: 23px !important;
      height: 23px !important;
      object-fit: contain !important;
      border-radius: 6px !important;
      background: var(--cc-surface, #fff) !important;
      pointer-events: none !important;
    }
    .comment-next-emote-tabs button small {
      display: inline-flex !important;
      flex: 0 0 auto !important;
      align-items: center !important;
      justify-content: center !important;
      min-width: 18px !important;
      height: 18px !important;
      padding: 0 4px !important;
      border-radius: 6px !important;
      background: var(--cc-surface-soft, #f4f6f8) !important;
      color: var(--cc-muted, #8993a0) !important;
      font-size: 9.5px !important;
      line-height: 1 !important;
      font-variant-numeric: tabular-nums !important;
    }
    .comment-next-emote-tabs button[aria-pressed="true"] small {
      background: color-mix(in srgb, var(--cc-pin, oklch(.7 .14 250)) 14%, transparent) !important;
      color: var(--cc-pin-hover, oklch(.62 .13 250)) !important;
    }

    .comment-next-emote-grid,
    .comment-next-emote-grid-image {
      display: grid !important;
      grid-template-columns: repeat(5, minmax(0, 1fr)) !important;
      grid-auto-rows: 76px !important;
      align-content: start !important;
      align-items: stretch !important;
      justify-content: stretch !important;
      gap: 5px !important;
      width: 100% !important;
      min-width: 0 !important;
      min-height: 0 !important;
      max-height: none !important;
      flex: 1 1 auto !important;
      overflow-x: hidden !important;
      overflow-y: auto !important;
      padding: 2px 3px 5px 2px !important;
      overscroll-behavior: contain !important;
      scrollbar-width: thin !important;
      scrollbar-color: var(--cc-border, #e3e8ee) transparent !important;
    }
    .comment-next-emote-grid::-webkit-scrollbar {
      width: 5px !important;
      height: 5px !important;
    }
    .comment-next-emote-grid::-webkit-scrollbar-thumb {
      border-radius: 99px !important;
      background: var(--cc-border, #e3e8ee) !important;
    }
    .comment-next-emote-item {
      box-sizing: border-box !important;
      position: relative !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      flex-direction: column !important;
      width: 100% !important;
      min-width: 0 !important;
      min-height: 0 !important;
      height: 100% !important;
      margin: 0 !important;
      padding: 4px 3px !important;
      overflow: hidden !important;
      border: 1px solid transparent !important;
      border-radius: 8px !important;
      background: transparent !important;
      color: var(--cc-text, #27313f) !important;
      cursor: pointer !important;
      transition: border-color .13s ease, background .13s ease, transform .13s ease !important;
    }
    .comment-next-emote-item-image {
      gap: 4px !important;
    }
    .comment-next-emote-item img {
      display: block !important;
      flex: 0 1 auto !important;
      width: auto !important;
      height: auto !important;
      max-width: 46px !important;
      max-height: 46px !important;
      object-fit: contain !important;
      border-radius: 4px !important;
      user-select: none !important;
      -webkit-user-drag: none !important;
    }
    .comment-next-emote-item-image::after {
      content: attr(title) !important;
      display: block !important;
      flex: 0 0 auto !important;
      width: 100% !important;
      min-width: 0 !important;
      overflow: hidden !important;
      color: var(--cc-text-secondary, #465160) !important;
      font-size: 10px !important;
      font-weight: 400 !important;
      line-height: 1.2 !important;
      text-align: center !important;
      text-overflow: ellipsis !important;
      white-space: nowrap !important;
      pointer-events: none !important;
    }
    .comment-next-emote-item:hover {
      border-color: color-mix(in srgb, var(--cc-pin, oklch(.7 .14 250)) 24%, transparent) !important;
      background: color-mix(in srgb, var(--cc-pin, oklch(.7 .14 250)) 7%, transparent) !important;
    }
    .comment-next-emote-item:active {
      transform: scale(.96) !important;
    }
    .comment-next-emote-item[aria-pressed="true"],
    .comment-next-emote-item-selected {
      border-color: transparent !important;
      background: transparent !important;
      box-shadow: none !important;
    }
    .comment-next-emote-item .comment-next-emote-selection-mark,
    .comment-next-emote-item [class*="selection-mark"] {
      display: none !important;
      visibility: hidden !important;
    }
    .comment-next-emote-item::before {
      display: none !important;
      content: none !important;
    }
    .comment-next-emote-item[aria-pressed="true"] img,
    .comment-next-emote-item-selected img {
      outline: none !important;
      box-shadow: none !important;
    }

    .comment-next-emote-pagination {
      display: flex !important;
      flex: 0 0 auto !important;
      align-items: center !important;
      justify-content: space-between !important;
      gap: 8px !important;
      min-height: 32px !important;
      margin-top: 4px !important;
      padding: 4px 2px 0 !important;
      border-top: 1px solid var(--cc-border-soft, #edf0f4) !important;
    }
    .comment-next-emote-pagination button {
      min-height: 27px !important;
      padding: 0 9px !important;
      border: 0 !important;
      border-radius: 7px !important;
      background: transparent !important;
      color: var(--cc-muted, #8993a0) !important;
      font-size: 11px !important;
    }
    .comment-next-emote-pagination button:hover:not(:disabled) {
      background: var(--cc-surface-soft, #f4f6f8) !important;
      color: var(--cc-pin-hover, oklch(.62 .13 250)) !important;
    }
    .comment-next-emote-empty {
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      min-height: 120px !important;
      border: 1px dashed var(--cc-border, #e3e8ee) !important;
      border-radius: 8px !important;
      color: var(--cc-muted, #8993a0) !important;
      font-size: 13px !important;
    }
    .comment-next-emote-panel button:focus-visible {
      outline: 2px solid var(--cc-pin, oklch(.7 .14 250)) !important;
      outline-offset: 1px !important;
    }

    @media (max-width: 780px) {
      .comment-next-emote-panel {
        position: fixed !important;
        inset: auto 0 0 0 !important;
        left: 0 !important;
        right: 0 !important;
        top: auto !important;
        bottom: 0 !important;
        width: 100vw !important;
        max-width: 100vw !important;
        height: auto !important;
        max-height: min(70dvh, calc(3 * 68px + 2 * 3px + 3px + 118px)) !important;
        min-height: 0 !important;
        margin: 0 !important;
        padding: 7px 8px calc(5px + env(safe-area-inset-bottom, 0px)) !important;
        border-right: 0 !important;
        border-bottom: 0 !important;
        border-left: 0 !important;
        border-radius: var(--cc-radius-card, 1rem) var(--cc-radius-card, 1rem) 0 0 !important;
        box-shadow: var(--cc-shadow-panel) !important;
        transform-origin: center bottom !important;
        animation: none !important;
      transition: none !important;
      transform: none !important;
      }
      .comment-next-emote-head {
        min-height: 43px !important;
        padding: 0 2px !important;
        margin: 0 0 5px !important;
      }
      .comment-next-emote-search {
        height: 33px !important;
      }
      .comment-next-emote-count {
        font-size: 10.5px !important;
      }
      .comment-next-emote-content {
        padding: 3px 1px 0 !important;
        height: calc(3 * 68px + 2 * 3px + 3px) !important;
      }
      .comment-next-emote-tabs {
        min-height: 43px !important;
        max-height: none !important;
        flex-wrap: wrap !important;
        justify-content: center !important;
        gap: 4px !important;
        padding: 5px 1px 4px !important;
        overflow: visible !important;
      }
      .comment-next-emote-tabs button {
        min-height: 32px !important;
        height: 32px !important;
        flex: 0 0 auto !important;
        gap: 5px !important;
        padding: 0 8px !important;
        border-radius: var(--cc-radius-control, .625rem) !important;
        font-size: 11px !important;
      }
      .comment-next-emote-tabs button .cc-emote-tab-thumb {
        flex-basis: 20px !important;
        width: 20px !important;
        height: 20px !important;
      }
      .comment-next-emote-grid,
      .comment-next-emote-grid-image {
        grid-template-columns: repeat(5, minmax(0, 1fr)) !important;
        grid-auto-rows: 68px !important;
        gap: 3px !important;
      }
      .comment-next-emote-item img {
        max-width: 40px !important;
        max-height: 40px !important;
      }
      .comment-next-emote-item .comment-next-emote-selection-mark,
      .comment-next-emote-item [class*="selection-mark"] {
        display: none !important;
        visibility: hidden !important;
      }
      .comment-next-emote-item[aria-pressed="true"],
      .comment-next-emote-item-selected {
        border-color: transparent !important;
        background: transparent !important;
        box-shadow: none !important;
      }
      .comment-next-emote-item-image::after {
        font-size: 9px !important;
      }
      .comment-next-emote-pagination {
        min-height: 27px !important;
        margin-top: auto !important;
        padding-top: 2px !important;
      }
      .comment-next-emote-pagination button {
        min-height: 24px !important;
      }
    }

    @media (max-width: 780px) and (max-height: 560px) {
      .comment-next-emote-panel {
        height: auto !important;
        max-height: min(70dvh, calc(3 * 62px + 2 * 3px + 3px + 113px)) !important;
      }
      .comment-next-emote-grid,
      .comment-next-emote-grid-image {
        grid-auto-rows: 62px !important;
      }
      .comment-next-emote-content {
        height: calc(3 * 62px + 2 * 3px + 3px) !important;
      }
      .comment-next-emote-tabs {
        min-height: 39px !important;
        max-height: 42px !important;
      }
    }

    @media (max-width: 640px) {
      .comment-next-editor {
        min-height: 104px !important;
        padding: 13px 13px 10px !important;
        font-size: 14px !important;
      }
      .comment-next-footer {
        display: flex !important;
        flex-wrap: nowrap !important;
        align-items: center !important;
        justify-content: space-between !important;
        gap: 5px !important;
        padding: 7px 8px !important;
      }
      .comment-next-footer-left {
        display: flex !important;
        flex: 1 1 auto !important;
        flex-wrap: nowrap !important;
        align-items: center !important;
        justify-content: flex-start !important;
        gap: 4px !important;
        width: auto !important;
        min-width: 0 !important;
        max-width: none !important;
      }
      .comment-next-footer-identity,
      .comment-next-footer-tools,
      .comment-next-insert-tools-region,
      .comment-next-insert-tools {
        display: flex !important;
        flex: 0 0 auto !important;
        flex-wrap: nowrap !important;
        align-items: center !important;
        gap: 3px !important;
        min-width: 0 !important;
      }
      .comment-next-footer-tools {
        margin-left: 0 !important;
      }
      .comment-next-composer-identity,
      .comment-next-tool-button {
        width: 31px !important;
        min-width: 31px !important;
        height: 31px !important;
        min-height: 31px !important;
      }
      .comment-next-submit-area {
        display: flex !important;
        flex: 0 0 auto !important;
        flex-wrap: nowrap !important;
        align-items: center !important;
        justify-content: flex-end !important;
        width: auto !important;
        max-width: none !important;
        min-width: 0 !important;
        margin-left: auto !important;
      }
      .comment-next-submit-button {
        flex: 0 0 auto !important;
        min-width: 0 !important;
        min-height: 33px !important;
        height: 33px !important;
        padding: 0 10px !important;
        gap: 5px !important;
        white-space: nowrap !important;
        font-size: 12px !important;
      }
      .comment-next-comments-bar {
        align-items: center !important;
        gap: 8px !important;
      }
      .comment-next-comments-tabs {
        max-width: 100% !important;
        overflow-x: auto !important;
      }
      .comment-next-comments-tabs button {
        padding: 0 10px !important;
        white-space: nowrap !important;
      }
      .comment-next-comments-count {
        white-space: nowrap !important;
      }
    }

    @media (max-width: 360px) {
      .comment-next-footer {
        gap: 3px !important;
        padding-right: 6px !important;
        padding-left: 6px !important;
      }
      .comment-next-footer-left {
        gap: 3px !important;
      }
      .comment-next-composer-identity,
      .comment-next-tool-button {
        width: 29px !important;
        min-width: 29px !important;
        height: 29px !important;
        min-height: 29px !important;
      }
      .comment-next-submit-button {
        padding: 0 8px !important;
        font-size: 11.5px !important;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .comment-next-emote-panel,
      .comment-next-emote-item,
      .comment-next-emote-tabs button,
      .comment-next-composer-surface,
      .comment-next-tool-button,
      .comment-next-submit-button {
        animation: none !important;
        transition: none !important;
      }
    }
    /* V8: stable picker layout; no category thumbnails or open-time hydration */
    .comment-next-emote-preview,
    [class*="comment-next-emote-preview"] {
      display: none !important;
      visibility: hidden !important;
      opacity: 0 !important;
      pointer-events: none !important;
    }

    /* The content column scrolls as one piece: the grid first, then the pager,
       so the pager is only reachable at the end of the list. */
    .comment-next-emote-grid,
    .comment-next-emote-grid-image {
      height: auto !important;
      max-height: none !important;
      flex: 0 0 auto !important;
      min-height: 0 !important;
      overflow: visible !important;
      align-content: start !important;
    }
    .comment-next-emote-grid::-webkit-scrollbar,
    .comment-next-emote-grid-image::-webkit-scrollbar {
      width: 5px !important;
    }
    .comment-next-emote-grid::-webkit-scrollbar-thumb,
    .comment-next-emote-grid-image::-webkit-scrollbar-thumb {
      border-radius: 99px !important;
      background: var(--cc-border, #e3e8ee) !important;
    }
    .comment-next-emote-pagination {
      display: flex !important;
      flex: 0 0 auto !important;
      position: static !important;
      visibility: visible !important;
      opacity: 1 !important;
      margin-top: 6px !important;
    }

    /* Category dock: one horizontal, left-aligned row; every button keeps
       its natural width instead of inheriting Svelte's full-width default.
       The row scrolls, and the thin bar underneath is the only affordance that
       says so -- without it a cut-off last tab looks like a layout bug. */
    .comment-next-emote-tabs {
      box-sizing: border-box !important;
      display: flex !important;
      flex: 0 0 auto !important;
      flex-direction: row !important;
      flex-wrap: nowrap !important;
      align-items: center !important;
      justify-content: flex-start !important;
      align-self: stretch !important;
      width: 100% !important;
      min-width: 0 !important;
      max-width: 100% !important;
      padding: 7px 4px 4px !important;
      overflow-x: auto !important;
      overflow-y: hidden !important;
      white-space: nowrap !important;
      scrollbar-width: thin !important;
      scrollbar-color: color-mix(in srgb, var(--cc-muted, #8993a0) 30%, transparent) transparent !important;
      -webkit-overflow-scrolling: touch !important;
    }
    .comment-next-emote-tabs::-webkit-scrollbar {
      display: block !important;
      height: 5px !important;
    }
    .comment-next-emote-tabs::-webkit-scrollbar-track {
      background: transparent !important;
      border-radius: 999px !important;
    }
    .comment-next-emote-tabs::-webkit-scrollbar-thumb {
      border-radius: 999px !important;
      background: color-mix(in srgb, var(--cc-muted, #8993a0) 30%, transparent) !important;
    }
    .comment-next-emote-tabs::-webkit-scrollbar-thumb:hover {
      background: color-mix(in srgb, var(--cc-muted, #8993a0) 50%, transparent) !important;
    }
    .comment-next-emote-tabs button {
      display: inline-flex !important;
      flex: 0 0 auto !important;
      width: auto !important;
      min-width: max-content !important;
      max-width: none !important;
      margin: 0 !important;
    }
    .comment-next-emote-tabs button > span {
      min-width: 0 !important;
    }

    /* Identity dialog: the component asks for the composer tokens, which are
       only declared inside the composer itself, so it fell back to square
       corners and borderless buttons. The host now supplies those tokens and
       these rules pin the chrome to the composer input area. */
    .comment-next-identity-dialog {
      border: 1px solid var(--cc-border, #e3e8ee) !important;
      border-radius: var(--cc-radius-card, 1rem) !important;
      background: var(--cc-panel, #fff) !important;
      box-shadow: var(--cc-shadow-panel) !important;
    }
    .comment-next-identity-header h2 {
      font-size: 15px !important;
      font-weight: 650 !important;
    }
    .comment-next-identity-close {
      border-radius: var(--cc-radius-control, .625rem) !important;
      color: var(--cc-muted, #8993a0) !important;
    }
    .comment-next-identity-close:hover {
      background: var(--cc-surface-soft, #f4f6f8) !important;
      color: var(--cc-name, #354252) !important;
    }
    .comment-next-identity-choices {
      border: 1px solid var(--cc-border-soft, #edf0f4) !important;
      border-radius: calc(var(--cc-radius-card, 1rem) - .25rem) !important;
      overflow: hidden !important;
    }
    .comment-next-identity-choice {
      border-radius: 0 !important;
    }
    .comment-next-identity-choice:hover {
      background: var(--cc-surface-soft, #f4f6f8) !important;
    }
    .comment-next-identity-choice-icon {
      color: var(--cc-pin, oklch(.7 .14 250)) !important;
    }
    .comment-next-identity-choice + .comment-next-identity-choice {
      border-top-color: var(--cc-border-soft, #edf0f4) !important;
    }
    .comment-next-identity-confirm {
      min-height: 34px !important;
      padding: 0 14px !important;
      border-radius: var(--cc-radius-control, .625rem) !important;
      background: var(--cc-pin, oklch(.7 .14 250)) !important;
      color: var(--cc-pin-ink, #fff) !important;
      font-size: 13px !important;
      font-weight: 600 !important;
      box-shadow: 0 4px 12px -7px var(--cc-pin-shadow, oklch(.7 .14 250 / .35)) !important;
    }
    .comment-next-identity-confirm:hover {
      background: var(--cc-pin-hover, oklch(.62 .13 250)) !important;
    }
    .comment-next-identity-back {
      border-radius: var(--cc-radius-control, .625rem) !important;
      color: var(--cc-muted, #8993a0) !important;
    }
    .comment-next-identity-back:hover {
      background: var(--cc-surface-soft, #f4f6f8) !important;
      color: var(--cc-pin-hover, oklch(.62 .13 250)) !important;
    }
    .comment-next-identity-form-actions {
      border-top: 1px solid var(--cc-border-soft, #edf0f4) !important;
    }
    .comment-next-identity-description {
      color: var(--cc-muted, #8993a0) !important;
    }
    .comment-next-account-fields {
      gap: 10px !important;
    }
    .comment-next-account-legend {
      color: var(--cc-text-secondary, #465160) !important;
      font-size: 12.5px !important;
      font-weight: 600 !important;
    }
    .comment-next-field input {
      border: 1px solid var(--cc-border, #e3e8ee) !important;
      border-radius: var(--cc-radius-control, .625rem) !important;
      background: var(--cc-surface, #fff) !important;
      color: var(--cc-text, #27313f) !important;
      transition: border-color .16s ease, box-shadow .16s ease !important;
    }
    .comment-next-field input:focus {
      border-color: var(--cc-pin, oklch(.7 .14 250)) !important;
      outline: none !important;
      box-shadow: 0 0 0 3px color-mix(in srgb, var(--cc-pin, oklch(.7 .14 250)) 10%, transparent) !important;
    }
    /* Current identity card shown when the avatar in the composer is clicked. */
    .comment-next-identity-profile {
      display: flex !important;
      align-items: center !important;
      gap: 10px !important;
      margin: 4px 0 10px !important;
      padding: 10px 12px !important;
      border: 1px solid var(--cc-border, #e3e8ee) !important;
      border-radius: var(--cc-radius-control, .625rem) !important;
      background: transparent !important;
    }
    .comment-next-identity-profile strong {
      display: block !important;
      color: var(--cc-text, #27313f) !important;
      font-size: 14px !important;
      font-weight: 600 !important;
      line-height: 1.4 !important;
    }
    .comment-next-identity-profile span {
      color: var(--cc-muted, #8993a0) !important;
      font-size: 12px !important;
      line-height: 1.4 !important;
    }
    .comment-next-identity-profile img,
    .comment-next-identity-profile .comment-next-avatar {
      flex: 0 0 auto !important;
      border-radius: 999px !important;
    }
    /* Empty thread placeholder. */
    .comment-next-comments-empty {
      display: flex !important;
      flex-direction: column !important;
      align-items: center !important;
      justify-content: center !important;
      gap: 8px !important;
      min-height: 124px !important;
      margin: 6px 0 2px !important;
      padding: 20px 16px !important;
      border: 1px dashed var(--cc-border, #e3e8ee) !important;
      border-radius: var(--cc-radius-card, 1rem) !important;
      background: transparent !important;
      color: var(--cc-muted, #8993a0) !important;
      font-size: 13px !important;
      line-height: 1.5 !important;
      text-align: center !important;
    }
    .comment-next-comments-empty-icon {
      display: inline-flex !important;
      align-items: center !important;
      justify-content: center !important;
      width: 34px !important;
      height: 34px !important;
      border-radius: 999px !important;
      background: var(--cc-pin-soft) !important;
      color: var(--cc-pin, oklch(.7 .14 250)) !important;
    }
    @media (max-width: 780px) {
      .comment-next-emote-tabs {
        flex-wrap: nowrap !important;
        justify-content: flex-start !important;
        min-height: 43px !important;
        max-height: 46px !important;
        padding-inline: 2px !important;
      }
      .comment-next-emote-content {
        overflow-y: auto !important;
      }
    }

    /* The guest form is a single column now: 昵称 / 邮箱 / 邮箱验证 / 网站. The
       verification area is a button that unfolds the code row, so the dialog stays
       short until the visitor actually needs to verify an address. */
    .comment-next-identity-form .comment-next-account-fields {
      grid-template-columns: minmax(0, 1fr) !important;
      gap: .625rem !important;
    }
    .comment-next-identity-form-actions {
      justify-content: space-between !important;
    }
    .cc-verify {
      display: flex !important;
      flex-direction: column !important;
      gap: .5rem !important;
      min-inline-size: 0 !important;
      margin: 0 !important;
    }
    .cc-verify-toggle {
      box-sizing: border-box !important;
      display: flex !important;
      align-items: center !important;
      justify-content: space-between !important;
      width: 100% !important;
      height: var(--comment-next-composer-control-height, 2.375rem) !important;
      padding: 0 .6875rem !important;
      border: 1px dashed var(--cc-border, #e3e8ee) !important;
      border-radius: var(--cc-radius-control, .625rem) !important;
      background: transparent !important;
      color: var(--cc-muted, #8993a0) !important;
      font: inherit !important;
      font-size: .8125rem !important;
      font-weight: 620 !important;
      cursor: pointer !important;
      transition: background .14s ease, border-color .14s ease, color .14s ease !important;
    }
    .cc-verify-toggle:hover {
      border-color: var(--cc-pin-border, oklch(.82 .07 250)) !important;
      background: var(--cc-pin-soft, oklch(.95 .03 250)) !important;
      color: var(--cc-pin, oklch(.7 .14 250)) !important;
    }
    .cc-verify-toggle:focus-visible {
      outline: 2px solid var(--comment-next-focus-border-color, currentColor) !important;
      outline-offset: 2px !important;
    }
    .cc-verify-caret {
      flex: 0 0 auto !important;
      width: .4375rem !important;
      height: .4375rem !important;
      margin-block-start: -.25rem !important;
      border-right: 1.5px solid currentColor !important;
      border-bottom: 1.5px solid currentColor !important;
      transform: rotate(45deg) !important;
      transition: transform .16s ease, margin .16s ease !important;
    }
    .cc-verify[data-expanded="true"] .cc-verify-caret {
      margin-block-start: .25rem !important;
      transform: rotate(225deg) !important;
    }
    .cc-verify-body {
      display: flex !important;
      flex-direction: column !important;
      gap: .5rem !important;
      padding: .75rem !important;
      border: 1px solid var(--cc-border, #e3e8ee) !important;
      border-radius: var(--cc-radius-control, .625rem) !important;
      background: var(--cc-surface-soft, #f4f6f8) !important;
    }
    .cc-verify[data-expanded="false"] .cc-verify-body {
      display: none !important;
    }
    .cc-verify-row {
      display: flex !important;
      gap: .375rem !important;
      align-items: stretch !important;
    }
    .cc-verify-input {
      box-sizing: border-box !important;
      flex: 1 1 auto !important;
      min-width: 0 !important;
      height: var(--comment-next-composer-control-height, 2.375rem) !important;
      padding: 0 .625rem !important;
      border: 1px solid var(--cc-border, #e3e8ee) !important;
      border-radius: var(--cc-radius-control, .625rem) !important;
      background: var(--cc-surface, #fff) !important;
      color: var(--cc-text, #27313f) !important;
      font: inherit !important;
      font-size: .8125rem !important;
      letter-spacing: .14em !important;
      text-align: center !important;
    }
    .cc-verify-input:focus {
      outline: none !important;
      border-color: var(--cc-pin-border, oklch(.82 .07 250)) !important;
      box-shadow: 0 0 0 3px color-mix(in srgb, var(--cc-pin, oklch(.7 .14 250)) 14%, transparent) !important;
    }
    .cc-verify-input:disabled {
      color: var(--comment-next-success-color, #15803d) !important;
      border-style: dashed !important;
    }
    .cc-verify-send {
      box-sizing: border-box !important;
      flex: 0 0 auto !important;
      display: inline-flex !important;
      align-items: center !important;
      justify-content: center !important;
      height: var(--comment-next-composer-control-height, 2.375rem) !important;
      padding: 0 .6875rem !important;
      border: 1px solid transparent !important;
      border-radius: var(--cc-radius-control, .625rem) !important;
      background: var(--cc-pin-soft, oklch(.95 .03 250)) !important;
      color: var(--cc-pin-hover, oklch(.62 .13 250)) !important;
      font: inherit !important;
      font-size: .8125rem !important;
      font-weight: 650 !important;
      white-space: nowrap !important;
      cursor: pointer !important;
      transition: background .14s ease, opacity .14s ease !important;
    }
    .cc-verify-send:not(:disabled):hover {
      background: color-mix(in srgb, var(--cc-pin, oklch(.7 .14 250)) 18%, transparent) !important;
    }
    .cc-verify-send:disabled {
      cursor: default !important;
      opacity: .55 !important;
    }
    .cc-verify-submit {
      box-sizing: border-box !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      width: 100% !important;
      height: var(--comment-next-composer-control-height, 2.375rem) !important;
      border: 1px solid transparent !important;
      border-radius: var(--cc-radius-control, .625rem) !important;
      background: var(--cc-pin, oklch(.7 .14 250)) !important;
      color: var(--cc-pin-ink, #fff) !important;
      font: inherit !important;
      font-size: .8125rem !important;
      font-weight: 650 !important;
      cursor: pointer !important;
      transition: background .14s ease, opacity .14s ease !important;
    }
    .cc-verify-submit:not(:disabled):hover {
      background: var(--cc-pin-hover, oklch(.62 .13 250)) !important;
    }
    .cc-verify-submit:disabled {
      cursor: default !important;
      opacity: .55 !important;
    }
    .cc-verify-send:focus-visible,
    .cc-verify-submit:focus-visible {
      outline: 2px solid var(--comment-next-focus-border-color, currentColor) !important;
      outline-offset: 2px !important;
    }
    .cc-verify-hint {
      margin: 0 !important;
      font-size: .75rem !important;
      line-height: 1.45 !important;
      color: var(--cc-muted, #8993a0) !important;
    }
    .cc-verify-hint[data-tone="error"] {
      color: var(--comment-next-error-color, #dc2626) !important;
    }
    .cc-verify-tag {
      display: inline-flex !important;
      align-items: center !important;
      justify-content: center !important;
      margin-inline-start: .375rem !important;
      padding: 0 .4375rem !important;
      height: 1.125rem !important;
      border-radius: 999px !important;
      background: var(--cc-fill-soft, rgb(0 0 0 / .05)) !important;
      color: var(--cc-muted, #8993a0) !important;
      font-size: .6875rem !important;
      font-weight: 600 !important;
      line-height: 1 !important;
      vertical-align: middle !important;
      white-space: nowrap !important;
      user-select: none !important;
    }
    .cc-verify-tag[data-state="verified"] {
      background: color-mix(in srgb, var(--comment-next-success-color, #15803d) 15%, transparent) !important;
      color: var(--comment-next-success-color, #15803d) !important;
    }
    @media (max-width: 26rem) {
      .cc-verify-row {
        flex-direction: column !important;
      }
      .cc-verify-input,
      .cc-verify-send {
        width: 100% !important;
      }
    }

    /* Action row: like, reply, report and the injected delete share one visual
       rule. The widget's own rules are Svelte-scoped, so an injected button
       receives none of them; the report button is expanded to the primary
       action size and the hover tint is cancelled for all four. The permalink
       action is replaced by the delete button, so both anchors stay hidden. */
    .comment-next-comment-anchor,
    .comment-next-reply-anchor {
      display: none !important;
    }

    .comment-next-comment-actions > button.cc-own-delete,
    .comment-next-reply-actions > button.cc-own-delete {
      box-sizing: border-box !important;
      display: inline-flex !important;
      align-items: center !important;
      justify-content: flex-start !important;
      gap: .25rem !important;
      min-width: 0 !important;
      min-height: 1.75rem !important;
      margin: 0 !important;
      padding: 0 .35rem !important;
      border: 0 !important;
      border-radius: .375rem !important;
      background: transparent !important;
      color: var(--comment-next-muted-color, var(--cc-muted, #8993a0)) !important;
      font-family: inherit !important;
      font-size: .75rem !important;
      font-weight: 620 !important;
      line-height: 1.2 !important;
      text-decoration: none !important;
      cursor: pointer !important;
      -webkit-appearance: none !important;
      appearance: none !important;
      font-variant-numeric: tabular-nums !important;
      transition: color 140ms ease-in-out, opacity 140ms ease-in-out !important;
    }
    .comment-next-reply-actions > button.cc-own-delete {
      min-height: var(--reply-action-height, 1.75rem) !important;
      font-weight: 600 !important;
    }
    /* The component dims its secondary actions to 45% and lifts the dimmer
       while the comment (or reply) is hovered or focused. The delete button is
       injected by this plugin, so it has to reproduce that pair itself to sit
       in the row like the report action does. */
    @media (hover: hover) and (pointer: fine) {
      .comment-next-comment-actions > button.cc-own-delete,
      .comment-next-reply-actions > button.cc-own-delete {
        opacity: .45 !important;
      }
      .comment-next-comment-item:hover
          > .comment-next-comment-main
          > .comment-next-comment-actions
          > button.cc-own-delete,
      .comment-next-comment-item:focus-within
          > .comment-next-comment-main
          > .comment-next-comment-actions
          > button.cc-own-delete,
      .comment-next-reply-item:hover .comment-next-reply-actions > button.cc-own-delete,
      .comment-next-reply-item:focus-within .comment-next-reply-actions > button.cc-own-delete {
        opacity: 1 !important;
      }
    }
    /* The like count and the reply label inherit the component's bare button
       rule, which ships an invalid font-family: 620 declaration and therefore
       applies no font weight at all — they read lighter than the injected
       report / delete actions. Normalise size and weight per row to match. */
    .comment-next-comment-actions > button,
    .comment-next-reply-actions > button {
      font-size: .75rem !important;
      font-weight: 620 !important;
      line-height: 1.2 !important;
    }
    .comment-next-reply-actions > button {
      font-weight: 600 !important;
    }
    .cc-own-delete-icon {
      flex: 0 0 auto !important;
      display: block !important;
    }

    /* Report button: same box, font and spacing as like / reply. */
    .comment-next-comment-actions .comment-next-report-button,
    .comment-next-reply-actions .comment-next-report-button {
      box-sizing: border-box !important;
      height: auto !important;
      min-width: 0 !important;
      min-height: 1.75rem !important;
      align-items: center !important;
      justify-content: flex-start !important;
      gap: .25rem !important;
      margin: 0 !important;
      padding: 0 .35rem !important;
      border-radius: .375rem !important;
      background: transparent !important;
      font-family: inherit !important;
      font-size: .75rem !important;
      font-weight: 620 !important;
      line-height: 1.2 !important;
      font-variant-numeric: tabular-nums !important;
    }
    .comment-next-reply-actions .comment-next-report-button {
      min-height: var(--reply-action-height, 1.75rem) !important;
      font-weight: 600 !important;
    }
    .comment-next-comment-actions .comment-next-report-button svg {
      width: 15px !important;
      height: 15px !important;
    }
    .comment-next-reply-actions .comment-next-report-button svg {
      width: 13px !important;
      height: 13px !important;
    }
    /* The report action keeps the component's muted default and takes its
       caution colour on hover; reported/error states keep their own colours. */
    .comment-next-comment-actions
        .comment-next-report-button.comment-next-report-button-reported,
    .comment-next-comment-actions
        .comment-next-report-button.comment-next-report-button-reported:hover,
    .comment-next-reply-actions
        .comment-next-report-button.comment-next-report-button-reported,
    .comment-next-reply-actions
        .comment-next-report-button.comment-next-report-button-reported:hover {
      color: var(--comment-next-success-color, #15803d) !important;
    }
    .comment-next-comment-actions
        .comment-next-report-button.comment-next-report-button-error,
    .comment-next-comment-actions
        .comment-next-report-button.comment-next-report-button-error:hover,
    .comment-next-reply-actions
        .comment-next-report-button.comment-next-report-button-error,
    .comment-next-reply-actions
        .comment-next-report-button.comment-next-report-button-error:hover {
      color: var(--comment-next-error-color, #dc2626) !important;
    }

    /* Hover feedback. The component itself already sends a liked comment's red
       label to the theme colour on hover; the same affordance is extended to
       reply (theme colour), report (caution) and delete (destructive). None of
       them takes a background chip. */
    .comment-next-comment-actions > button:enabled:hover,
    .comment-next-comment-actions > button[aria-expanded='true'],
    .comment-next-reply-actions > button:hover,
    .comment-next-reply-actions > button[aria-expanded='true'],
    .comment-next-comment-actions .comment-next-report-button:hover:not(:disabled),
    .comment-next-reply-actions .comment-next-report-button:hover:not(:disabled) {
      background: transparent !important;
    }
    .comment-next-comment-actions > button:enabled:hover:not(.comment-next-comment-action-liked):not(.cc-own-delete),
    .comment-next-comment-actions > button[aria-expanded='true']:not(.comment-next-comment-action-liked):not(.cc-own-delete),
    .comment-next-reply-actions > button:hover:not(.comment-next-reply-action-liked):not(.cc-own-delete),
    .comment-next-reply-actions > button[aria-expanded='true']:not(.comment-next-reply-action-liked):not(.cc-own-delete) {
      color: var(--comment-next-primary-color, #2563eb) !important;
    }
    /* Reported / error are terminal states with their own colours, so they are
       excluded here instead of relying on rule order. */
    .comment-next-comment-actions
        .comment-next-report-button:hover:not(:disabled):not(.comment-next-report-button-reported):not(.comment-next-report-button-error),
    .comment-next-reply-actions
        .comment-next-report-button:hover:not(:disabled):not(.comment-next-report-button-reported):not(.comment-next-report-button-error) {
      color: var(--comment-next-warning-color, #d97706) !important;
    }
    .comment-next-comment-actions > button.cc-own-delete:enabled:hover,
    .comment-next-reply-actions > button.cc-own-delete:hover {
      color: var(--comment-next-error-color, #dc2626) !important;
    }

    .comment-next-comment-actions > button.cc-own-delete[data-confirm="true"],
    .comment-next-comment-actions > button.cc-own-delete[data-confirm="true"]:hover,
    .comment-next-reply-actions > button.cc-own-delete[data-confirm="true"],
    .comment-next-reply-actions > button.cc-own-delete[data-confirm="true"]:hover {
      color: var(--comment-next-error-color, #dc2626) !important;
    }
    .comment-next-comment-actions > button.cc-own-delete:active,
    .comment-next-reply-actions > button.cc-own-delete:active {
      transform: translateY(1px) !important;
    }
    .comment-next-comment-actions > button.cc-own-delete:focus-visible,
    .comment-next-reply-actions > button.cc-own-delete:focus-visible {
      outline: 2px solid var(--comment-next-focus-border-color, #3b82f6) !important;
      outline-offset: 1px !important;
    }
    .comment-next-comment-actions > button.cc-own-delete:disabled,
    .comment-next-reply-actions > button.cc-own-delete:disabled {
      cursor: not-allowed !important;
      opacity: .64 !important;
    }
`;

  var EMOTE_PACKS_API = '/apis/api.commentnext.xhhao.com/v1alpha1/emotes';
  var CONFIG_API = '/apis/api.commentnext.xhhao.com/v1alpha1/config';
  var EMOTE_PAGE_SIZE = 30;
  var tabThumbs;
  var tabThumbsRequest;

  /* Author self-retract. The widget anchors every comment/reply with an id, and
     the plugin endpoint tells this script which of them belong to the visitor.
     The server is the authority; the sets here only decide where to show the
     button. */
  var OWNERSHIP_API = '/apis/api.commentskin.halo.run/v1alpha1/ownership';
  var RETRACT_API = '/apis/api.commentskin.halo.run/v1alpha1/retract';
  var ACCOUNT_STORAGE_KEYS = ['comment-next-anonymous-account', 'halo-comment-custom-account'];
  var COMMENT_ANCHOR_PREFIX = 'comment-next-comment-';
  var REPLY_ANCHOR_PREFIX = 'comment-next-reply-';
  var ownedComments = new Set();
  var ownedReplies = new Set();
  var checkedItems = new Set();
  var pendingItems = new Set();
  var hiddenItems = new Set();
  var ownershipQueue = [];
  var ownershipTimer = 0;
  var viewerKey;
  var viewerGeneration = 0;
  var ownershipFailures = 0;
  var toastTimer = 0;

  /* The picker takes its page size from the comment plugin config, which accepts
     anything up to 100. Rewrite that single field in the config response so a
     page never holds more than 30 entries; the rest of the payload is untouched. */
  function patchEmotePageSize() {
    if (!window.fetch || window.fetch.__commentSkinPatched) {
      return;
    }
    var nativeFetch = window.fetch;
    var patched = function (input, init) {
      var url = typeof input === 'string' ? input : (input && input.url) || '';
      var pending = nativeFetch.apply(this, arguments);
      if (url.indexOf(CONFIG_API) === -1) {
        return pending;
      }
      return pending.then(function (response) {
        if (!response || !response.ok) {
          return response;
        }
        return response.clone().json().then(function (data) {
          if (!data || !data.emote) {
            return response;
          }
          data.emote.pageSize = EMOTE_PAGE_SIZE;
          var headers = new Headers(response.headers);
          headers.delete('content-length');
          return new Response(JSON.stringify(data), {
            status: response.status,
            statusText: response.statusText,
            headers: headers
          });
        }).catch(function () {
          return response;
        });
      });
    };
    patched.__commentSkinPatched = true;
    window.fetch = patched;
  }

  function firstImageSource(raw) {
    if (typeof raw !== 'string') {
      return '';
    }
    var match = raw.match(/src=["']([^"']+)["']/i);
    if (!match) {
      return '';
    }
    return match[1].replace(/&amp;/g, '&');
  }

  /* Category thumbnails come from the first entry of each pack, read from the
     same JSON the picker already loads. */
  function loadTabThumbs() {
    if (tabThumbs) {
      return Promise.resolve(tabThumbs);
    }
    if (tabThumbsRequest) {
      return tabThumbsRequest;
    }
    tabThumbsRequest = window.fetch(EMOTE_PACKS_API, {
      credentials: 'include',
      headers: { Accept: 'application/json' }
    }).then(function (response) {
      return response.ok ? response.json() : null;
    }).then(function (data) {
      var map = new Map();
      if (!data || typeof data !== 'object') {
        return map;
      }
      Object.keys(data).forEach(function (name) {
        var pack = data[name];
        var items = pack && pack.container;
        if (!items || !items.length) {
          return;
        }
        for (var i = 0; i < items.length; i++) {
          var item = items[i] || {};
          var src = firstImageSource(item.icon || item.src || item.value);
          if (src) {
            map.set(name, src);
            return;
          }
        }
      });
      return map;
    }).catch(function () {
      return new Map();
    }).then(function (map) {
      tabThumbs = map || new Map();
      document.querySelectorAll(HOST_SELECTOR).forEach(function (host) {
        decorateTabs(host.shadowRoot);
      });
      return tabThumbs;
    });
    return tabThumbsRequest;
  }

  function decorateTabs(root) {
    if (!root) {
      return;
    }
    var buttons = root.querySelectorAll('.comment-next-emote-tabs button');
    if (!buttons.length) {
      return;
    }
    if (!tabThumbs) {
      loadTabThumbs();
      return;
    }
    for (var i = 0; i < buttons.length; i++) {
      var button = buttons[i];
      if (button.querySelector('.cc-emote-tab-thumb')) {
        continue;
      }
      var label = button.querySelector('span');
      var name = (label ? label.textContent : button.textContent).trim();
      if (!name || name === '最近') {
        continue;
      }
      var src = tabThumbs.get(name);
      if (!src) {
        continue;
      }
      var thumb = document.createElement('img');
      thumb.className = 'cc-emote-tab-thumb';
      thumb.src = src;
      thumb.alt = '';
      thumb.loading = 'lazy';
      thumb.decoding = 'async';
      button.insertBefore(thumb, button.firstChild);
    }
  }

  function observeRoot(root) {
    if (!root || root.__commentSkinObserved) {
      return;
    }
    root.__commentSkinObserved = true;
    var scheduled = false;
    new MutationObserver(function () {
      if (scheduled) {
        return;
      }
      scheduled = true;
      window.requestAnimationFrame(function () {
        scheduled = false;
        decorateTabs(root);
        decorateOwned(root);
        /* The identity dialog lives inside this shadow root, so the document
           level observer never sees it open; without this line the verification
           block only appeared on the next unrelated mutation. */
        decorateIdentity(root);
      });
    }).observe(root, { childList: true, subtree: true });
  }

  function inject(host) {
    var root = host && host.shadowRoot;
    if (!root) {
      return;
    }
    if (root.__commentSkinInstalled) {
      decorateTabs(root);
      decorateOwned(root);
      decorateIdentity(root);
      return;
    }
    var style = document.createElement('style');
    style.setAttribute('data-comment-skin', '');
    style.textContent = SHADOW_CSS;
    root.appendChild(style);
    root.__commentSkinInstalled = true;
    observeRoot(root);
    decorateTabs(root);
    decorateOwned(root);
    decorateIdentity(root);
  }

  /* Guest email verification. The identity dialog is the only place a guest can
     set the address a comment will carry, so the verification block sits at the
     bottom of that form. The server enforces the same rule when a comment is
     created, which makes this block a guide rather than the gate itself.

     The address travels in the body and in the query string: some reverse
     proxies drop POST bodies, and the endpoints accept either. */
  var VERIFY_SEND_API = '/apis/api.commentskin.halo.run/v1alpha1/verify-email-send';
  var VERIFY_CHECK_API = '/apis/api.commentskin.halo.run/v1alpha1/verify-email-check';
  var VERIFY_STATUS_API = '/apis/api.commentskin.halo.run/v1alpha1/verify-email-status';
  var STATUS_CACHE_MS = 20000;
  var verifiedEmails = new Set();
  var statusCache = Object.create(null);

  function normalizedEmail(value) {
    return String(value == null ? '' : value).trim().toLowerCase();
  }

  function skinFetch(url, options) {
    var init = options || {};
    init.credentials = 'include';
    init.headers = Object.assign({ 'X-Comment-Skin': '1' }, init.headers || {});
    return window.fetch(url, init);
  }

  function problemText(response) {
    return response.json().then(function (body) {
      return (body && (body.detail || body.title)) || '';
    }).catch(function () {
      return '';
    });
  }

  function verifyEmailOf(form) {
    var input = form.querySelector('input[name="email"]');
    return input ? normalizedEmail(input.value) : '';
  }

  /* The status sits next to the email label, so it reads as a property of the
     address rather than as part of the button row. */
  function updateTag(form, state) {
    var emailInput = form.querySelector('input[name="email"]');
    var field = emailInput && emailInput.closest ? emailInput.closest('.comment-next-field') : null;
    if (!field) {
      return;
    }
    var label = field.querySelector('span') || field;
    var tag = label.querySelector('.cc-verify-tag');
    if (!tag) {
      tag = document.createElement('span');
      tag.className = 'cc-verify-tag';
      label.appendChild(tag);
    }
    var verified = state === 'verified';
    tag.textContent = verified ? '已验证' : '未验证';
    tag.dataset.state = verified ? 'verified' : 'unverified';
    tag.title = verified ? '该邮箱已验证，可直接发布评论' : '该邮箱尚未验证';
  }

  function setVerifyState(block, state, hint, tone) {
    block.dataset.state = state;
    var hintNode = block.querySelector('[data-cc-verify-hint]');
    if (hintNode) {
      hintNode.textContent = hint;
      hintNode.dataset.tone = tone || '';
    }
    var form = block.closest ? block.closest('.comment-next-identity-form') : null;
    if (form) {
      updateTag(form, state);
    }
  }

  /* The confirm button is the only way to save the guest identity, so disabling
     it is what actually keeps an unverified address from being stored. */
  function setConfirmEnabled(form, enabled) {
    var confirm = form.querySelector('.comment-next-identity-confirm');
    if (!confirm) {
      return;
    }
    confirm.disabled = !enabled;
    confirm.setAttribute('aria-disabled', enabled ? 'false' : 'true');
    if (enabled) {
      confirm.removeAttribute('title');
    } else {
      confirm.title = '请先完成邮箱验证';
    }
  }

  /* The verification area folds away: the dialog keeps one button until the
     visitor actually needs the code fields. */
  function setVerifyExpanded(block, expanded) {
    block.dataset.expanded = expanded ? 'true' : 'false';
    var toggle = block.querySelector('.cc-verify-toggle');
    if (toggle) {
      toggle.setAttribute('aria-expanded', expanded ? 'true' : 'false');
    }
  }

  function markVerified(form, block) {
    var email = verifyEmailOf(form);
    if (email) {
      verifiedEmails.add(email);
      statusCache[email] = { at: Date.now(), verified: true, enabled: true };
    }
    setConfirmEnabled(form, true);
    setVerifyState(block, 'verified', '该邮箱已验证，可以直接发布评论。', '');
    setVerifyExpanded(block, false);
    var toggleText = block.querySelector('.cc-verify-toggle-text');
    if (toggleText) {
      toggleText.textContent = '邮箱已验证';
    }
    var code = block.querySelector('.cc-verify-input');
    var send = block.querySelector('.cc-verify-send');
    var submit = block.querySelector('.cc-verify-submit');
    if (code) {
      code.disabled = true;
      code.value = '';
      code.placeholder = '邮箱已验证';
    }
    if (send) {
      send.disabled = true;
      send.textContent = '已验证';
    }
    if (submit) {
      submit.disabled = true;
    }
  }

  function resetVerifyBlock(form, block) {
    window.clearInterval(block.__ticker);
    block.__ticker = 0;
    setConfirmEnabled(form, false);
    setVerifyState(block, 'idle', '填写邮箱后点「发送验证码」，收到验证码后点「验证邮箱」。', '');
    var toggleText = block.querySelector('.cc-verify-toggle-text');
    if (toggleText) {
      toggleText.textContent = '邮箱验证';
    }
    var code = block.querySelector('.cc-verify-input');
    var send = block.querySelector('.cc-verify-send');
    var submit = block.querySelector('.cc-verify-submit');
    if (code) {
      code.disabled = false;
      code.value = '';
      code.placeholder = '6 位验证码';
    }
    if (send) {
      send.disabled = false;
      send.textContent = '发送验证码';
    }
    if (submit) {
      submit.disabled = false;
    }
  }

  function rememberStatus(email, body) {
    if (!email) {
      return null;
    }
    var status = {
      at: Date.now(),
      verified: !!(body && body.verified),
      enabled: !(body && body.enabled === false)
    };
    statusCache[email] = status;
    return status;
  }

  function applyStatus(form, block, status) {
    if (!status.enabled) {
      /* The site turned the gate off; drop the block and let the form save. */
      if (window.console && console.info) {
        console.info('[comment-skin] 邮箱验证未开启', status);
      }
      hideVerifyBlock(form, block);
      return;
    }
    if (status.verified) {
      markVerified(form, block);
      return;
    }
    setConfirmEnabled(form, false);
    setVerifyState(block, 'idle', '填写邮箱后点「发送验证码」，收到验证码后点「验证邮箱」。', '');
  }

  function refreshVerifyStatus(form, block, force) {
    var email = verifyEmailOf(form);
    if (!email) {
      resetVerifyBlock(form, block);
      return;
    }
    if (verifiedEmails.has(email)) {
      markVerified(form, block);
      return;
    }
    var cached = statusCache[email];
    if (!force && cached && Date.now() - cached.at < STATUS_CACHE_MS) {
      applyStatus(form, block, cached);
      return;
    }
    // One probe per address at a time: the widget re-runs decoration on every
    // DOM change, and probing each time is what drained the rate limit.
    if (form.__ccStatusPending === email) {
      return;
    }
    form.__ccStatusPending = email;
    skinFetch(VERIFY_STATUS_API + '?email=' + encodeURIComponent(email), {
      headers: { Accept: 'application/json' }
    }).then(function (response) {
      return response.ok ? response.json() : null;
    }).then(function (body) {
      if (form.__ccStatusPending === email) {
        form.__ccStatusPending = null;
      }
      if (!body || verifyEmailOf(form) !== email) {
        return;
      }
      applyStatus(form, block, rememberStatus(email, body));
    }).catch(function () {
      if (form.__ccStatusPending === email) {
        form.__ccStatusPending = null;
      }
      setConfirmEnabled(form, false);
    });
  }

  function startCountdown(block, seconds) {
    var send = block.querySelector('.cc-verify-send');
    if (!send) {
      return;
    }
    var left = seconds;
    send.disabled = true;
    send.textContent = left + ' 秒后重发';
    window.clearInterval(block.__ticker);
    block.__ticker = window.setInterval(function () {
      left -= 1;
      if (left <= 0) {
        window.clearInterval(block.__ticker);
        block.__ticker = 0;
        send.disabled = false;
        send.textContent = '重新发送';
        return;
      }
      send.textContent = left + ' 秒后重发';
    }, 1000);
  }

  function sendVerifyCode(form, block) {
    var email = verifyEmailOf(form);
    if (!email) {
      setVerifyState(block, 'error', '请先填写邮箱地址。', 'error');
      var emailInput = form.querySelector('input[name="email"]');
      if (emailInput) {
        emailInput.focus();
      }
      return;
    }
    var send = block.querySelector('.cc-verify-send');
    if (send && send.disabled) {
      return;
    }
    if (send) {
      send.disabled = true;
      send.textContent = '发送中…';
    }
    setVerifyState(block, 'sending', '正在向 ' + email + ' 发送验证码…', '');
    skinFetch(VERIFY_SEND_API + '?email=' + encodeURIComponent(email), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ email: email })
    }).then(function (response) {
      if (response.ok) {
        return response.json().then(function (body) {
          setVerifyState(block, 'sent',
            '验证码已发到 ' + email + '，5 分钟内有效；收到后填到上方输入框并点「验证邮箱」。', '');
          startCountdown(block, (body && body.resendAfter) || 60);
          var code = block.querySelector('.cc-verify-input');
          if (code) {
            code.disabled = false;
            code.focus();
          }
        });
      }
      return problemText(response).then(function (message) {
        setVerifyState(block, 'error', '发送失败',
          message || '验证码发送失败，请稍后再试。', 'error');
        if (send) {
          send.disabled = false;
          send.textContent = '重新发送';
        }
      });
    }).catch(function () {
      setVerifyState(block, 'error', '发送失败', '网络异常，请稍后再试。', 'error');
      if (send) {
        send.disabled = false;
        send.textContent = '发送验证码';
      }
    });
  }

  function checkVerifyCode(form, block) {
    var codeInput = block.querySelector('.cc-verify-input');
    var code = codeInput ? codeInput.value.trim() : '';
    var email = verifyEmailOf(form);
    if (!email) {
      setVerifyState(block, 'error', '请先填写邮箱地址。', 'error');
      return;
    }
    if (!/^\d{4,8}$/.test(code)) {
      setVerifyState(block, 'error', '请输入 6 位验证码。', 'error');
      if (codeInput) {
        codeInput.focus();
      }
      return;
    }
    var submit = block.querySelector('.cc-verify-submit');
    if (submit) {
      submit.disabled = true;
      submit.textContent = '验证中…';
    }
    setVerifyState(block, 'checking', '正在校验验证码…', '');
    skinFetch(VERIFY_CHECK_API + '?email=' + encodeURIComponent(email)
      + '&code=' + encodeURIComponent(code), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ email: email, code: code })
    }).then(function (response) {
      if (submit) {
        submit.disabled = false;
        submit.textContent = '验证邮箱';
      }
      if (response.ok) {
        markVerified(form, block);
        return;
      }
      return problemText(response).then(function (message) {
        setVerifyState(block, 'error', '验证失败',
          message || '验证码不正确。', 'error');
        if (codeInput) {
          codeInput.select();
        }
      });
    }).catch(function () {
      if (submit) {
        submit.disabled = false;
        submit.textContent = '验证邮箱';
      }
      setVerifyState(block, 'error', '验证失败', '网络异常，请稍后再试。', 'error');
    });
  }

  function hideVerifyBlock(form, block) {
    window.clearInterval(block.__ticker);
    block.__ticker = 0;
    if (block.parentNode) {
      block.parentNode.removeChild(block);
    }
    form.__ccVerifyDisabled = true;
    setConfirmEnabled(form, true);
  }

  /* Inserted immediately. Waiting for the status probe first is what made the
     pill and the inputs appear a second late; the probe only decides a state
     that can be corrected afterwards. */
  function ensureVerifyBlock(form) {
    if (!form.querySelector('input[name="email"]') || form.__ccVerifyDisabled) {
      return;
    }
    var block = form.querySelector('.cc-verify');
    if (block) {
      updateTag(form, block.dataset.state === 'verified' ? 'verified' : 'unverified');
      refreshVerifyStatus(form, block, false);
      return;
    }
    createVerifyBlock(form);
  }

  function createVerifyBlock(form) {
    if (form.querySelector('.cc-verify') || form.__ccVerifyDisabled) {
      return;
    }
    var block = document.createElement('div');
    block.className = 'cc-verify';
    block.dataset.state = 'idle';
    block.dataset.expanded = 'false';
    block.innerHTML =
      '<button type="button" class="cc-verify-toggle" aria-expanded="false">'
      + '<span class="cc-verify-toggle-text">邮箱验证</span>'
      + '<span class="cc-verify-caret" aria-hidden="true"></span>'
      + '</button>'
      + '<div class="cc-verify-body">'
      + '<div class="cc-verify-row">'
      + '<input class="cc-verify-input" type="text" inputmode="numeric" autocomplete="one-time-code"'
      + ' maxlength="6" placeholder="6 位验证码" aria-label="邮箱验证码">'
      + '<button type="button" class="cc-verify-send">发送验证码</button>'
      + '</div>'
      + '<button type="button" class="cc-verify-submit">验证邮箱</button>'
      + '<p class="cc-verify-hint" data-cc-verify-hint>'
      + '填写邮箱后点「发送验证码」，收到验证码后点「验证邮箱」。</p>'
      + '</div>';

    // Directly under the email field, above the website field.
    var website = form.querySelector('.comment-next-field-website');
    if (!website) {
      var websiteInput = form.querySelector('input[name="website"]');
      website = websiteInput && websiteInput.closest
        ? websiteInput.closest('.comment-next-field') : null;
    }
    var anchor = website || form.querySelector('.comment-next-identity-form-actions');
    if (anchor && anchor.parentNode) {
      anchor.parentNode.insertBefore(block, anchor);
    } else {
      form.appendChild(block);
    }

    /* Locked from the first paint: the probe below only unlocks it. */
    setConfirmEnabled(form, false);
    updateTag(form, 'unverified');

    var toggle = block.querySelector('.cc-verify-toggle');
    if (toggle) {
      toggle.addEventListener('click', function () {
        setVerifyExpanded(block, block.dataset.expanded !== 'true');
      });
    }
    var send = block.querySelector('.cc-verify-send');
    if (send) {
      send.addEventListener('click', function () {
        sendVerifyCode(form, block);
      });
    }
    var submit = block.querySelector('.cc-verify-submit');
    if (submit) {
      submit.addEventListener('click', function () {
        checkVerifyCode(form, block);
      });
    }
    var codeInput = block.querySelector('.cc-verify-input');
    if (codeInput) {
      codeInput.addEventListener('input', function () {
        codeInput.value = codeInput.value.replace(/\D/g, '').slice(0, 6);
      });
      codeInput.addEventListener('keydown', function (event) {
        if (event.key === 'Enter') {
          event.preventDefault();
          checkVerifyCode(form, block);
        }
      });
    }
    var emailInput = form.querySelector('input[name="email"]');
    if (emailInput) {
      emailInput.addEventListener('change', function () {
        resetVerifyBlock(form, block);
        setVerifyExpanded(block, true);
        refreshVerifyStatus(form, block, true);
      });
      emailInput.addEventListener('blur', function () {
        refreshVerifyStatus(form, block, false);
      });
    }
    refreshVerifyStatus(form, block, true);
  }

  function renameText(node, from, to) {
    if (node && node.textContent.trim() === from) {
      node.textContent = to;
    }
  }

  function decorateIdentity(root) {
    var choices = root.querySelectorAll('.comment-next-identity-choice span');
    for (var i = 0; i < choices.length; i++) {
      renameText(choices[i], '游客评论', '访客评论');
    }
    renameText(root.querySelector('.comment-next-identity-header h2'), '游客资料', '访客资料');
    var form = root.querySelector('.comment-next-identity-form');
    if (form) {
      ensureVerifyBlock(form);
    }
  }

  /* The compact report layout hides the per-reason description; keep it as the
     chip's native tooltip so nothing is lost. The dialog is portaled to body,
     so it is decorated alongside the widget hosts. */
  function decorateReportDialog() {
    var reasons = document.querySelectorAll(
      'dialog.comment-next-report-dialog-shell .comment-next-report-reason'
    );
    for (var i = 0; i < reasons.length; i++) {
      var reason = reasons[i];
      if (reason.getAttribute('data-cc-compact') === 'true') {
        continue;
      }
      var small = reason.querySelector('small');
      if (small && small.textContent.trim()) {
        reason.title = small.textContent.trim();
      }
      reason.setAttribute('data-cc-compact', 'true');
    }
  }

  function scan() {
    decorateReportDialog();
    /* Covers the case where the dialog is portaled outside the widget. */
    decorateIdentity(document);
    var hosts = document.querySelectorAll(HOST_SELECTOR);
    for (var i = 0; i < hosts.length; i++) {
      inject(hosts[i]);
    }
  }

  var scanScheduled = false;

  function scheduleScan() {
    if (scanScheduled) {
      return;
    }
    scanScheduled = true;
    window.requestAnimationFrame(function () {
      scanScheduled = false;
      scan();
    });
  }

  function start() {
    patchEmotePageSize();
    scan();
    var root = document.documentElement;
    if (!root) {
      return;
    }
    new MutationObserver(scheduleScan).observe(root, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['logged-in']
    });
  }

  function positionDesktopEmotePanel(host) {
    if (!host || !host.shadowRoot || window.matchMedia('(max-width: 780px)').matches) {
      return;
    }
    var panel = host.shadowRoot.querySelector('.comment-next-emote-panel');
    var button = host.shadowRoot.querySelector('.comment-next-tool-button[data-comment-next-tool="smile"]');
    if (!panel || !button) {
      return;
    }
    var panelStyle = window.getComputedStyle(panel);
    if (panelStyle.display === 'none' || panel.getClientRects().length === 0) {
      return;
    }

    var buttonRect = button.getBoundingClientRect();
    var panelRect = panel.getBoundingClientRect();
    var gap = 8;
    var margin = 12;
    var viewportHeight = document.documentElement.clientHeight || window.innerHeight;
    /* The panel sizes itself from its content (three rows plus the chrome), so
       only its position needs clamping to the viewport. */
    var height = panelRect.height;
    var spaceAbove = Math.max(0, buttonRect.top - gap - margin);
    var spaceBelow = Math.max(0, viewportHeight - buttonRect.bottom - gap - margin);
    var placeAbove = spaceAbove >= height || spaceAbove >= spaceBelow;
    var top = placeAbove
      ? buttonRect.top - height - gap
      : buttonRect.bottom + gap;
    top = Math.max(margin, Math.min(top, viewportHeight - height - margin));

    panel.style.setProperty('--comment-next-emote-fixed-left', buttonRect.left + 'px');
    panel.style.setProperty('--comment-next-emote-fixed-top', top + 'px');
    panel.style.setProperty('--comment-next-emote-fixed-width', panelRect.width + 'px');
  }

  function scheduleDesktopEmotePanelPosition(host) {
    if (!host) {
      return;
    }
    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(function () {
        positionDesktopEmotePanel(host);
      });
    });
  }

  /* The grid is the scrolling area, so paging and category changes must start
     at the top instead of keeping the previous offset. */
  function resetGridScroll(root) {
    if (!root || !root.querySelector) {
      return;
    }
    var grid = root.querySelector('.comment-next-emote-grid');
    if (!grid) {
      return;
    }
    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(function () {
        grid.scrollTop = 0;
      });
    });
  }

  function storedGuestEmail() {
    for (var i = 0; i < ACCOUNT_STORAGE_KEYS.length; i++) {
      try {
        var raw = window.localStorage.getItem(ACCOUNT_STORAGE_KEYS[i]);
        if (!raw) {
          continue;
        }
        var account = JSON.parse(raw);
        if (account && typeof account.email === 'string' && account.email.trim()) {
          return account.email.trim();
        }
      } catch (error) {
        /* Storage is unavailable in some private modes. */
      }
    }
    return '';
  }

  /* Svelte reflects the boolean custom-element prop as an attribute. Treat the
     presence of "logged-in" as signed in and an explicit "false" as not. */
  function hostSignedIn(host) {
    if (!host || !host.getAttribute) {
      return false;
    }
    var value = host.getAttribute('logged-in');
    return value !== null && value !== 'false';
  }

  function pageSignedIn() {
    var hosts = document.querySelectorAll(HOST_SELECTOR);
    for (var i = 0; i < hosts.length; i++) {
      if (hostSignedIn(hosts[i])) {
        return true;
      }
    }
    return false;
  }

  function articleTarget(article) {
    var id = article && article.id;
    if (!id) {
      return null;
    }
    if (id.indexOf(COMMENT_ANCHOR_PREFIX) === 0) {
      return { type: 'comment', name: id.slice(COMMENT_ANCHOR_PREFIX.length) };
    }
    if (id.indexOf(REPLY_ANCHOR_PREFIX) === 0) {
      return { type: 'reply', name: id.slice(REPLY_ANCHOR_PREFIX.length) };
    }
    return null;
  }

  function itemKey(target) {
    return target.type + ':' + target.name;
  }

  function targetOwned(target) {
    return target.type === 'comment' ? ownedComments.has(target.name) : ownedReplies.has(target.name);
  }

  function hideArticle(article) {
    article.style.setProperty('display', 'none', 'important');
  }

  function resetDeleteButton(button) {
    button.dataset.confirm = 'false';
    button.dataset.busy = 'false';
    button.disabled = false;
    button.title = '删除';
    var label = button.querySelector('span');
    if (label) {
      label.textContent = '删除';
    }
  }

  function resetDeleteButtons() {
    var hosts = document.querySelectorAll(HOST_SELECTOR);
    for (var i = 0; i < hosts.length; i++) {
      var root = hosts[i].shadowRoot;
      if (!root) {
        continue;
      }
      var buttons = root.querySelectorAll('.cc-own-delete');
      for (var j = 0; j < buttons.length; j++) {
        buttons[j].parentNode.removeChild(buttons[j]);
      }
    }
  }

  function showToast(message) {
    var toast = document.getElementById('cc-skin-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'cc-skin-toast';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.setAttribute('data-visible', 'true');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toast.setAttribute('data-visible', 'false');
    }, 3200);
  }

  /* A second identity (guest email added or user signed in) invalidates both the
     cached ownership and the buttons rendered for the previous identity. */
  function syncViewer() {
    var key = (pageSignedIn() ? '1' : '0') + '|' + storedGuestEmail();
    if (key === viewerKey) {
      return;
    }
    viewerKey = key;
    viewerGeneration += 1;
    ownershipFailures = 0;
    ownedComments = new Set();
    ownedReplies = new Set();
    checkedItems = new Set();
    pendingItems = new Set();
    ownershipQueue = [];
    window.clearTimeout(ownershipTimer);
    resetDeleteButtons();
  }

  function ensureDeleteButton(article, target) {
    var isComment = target.type === 'comment';
    var actions = article.querySelector(isComment
      ? ':scope > .comment-next-comment-main > .comment-next-comment-actions'
      : ':scope > .comment-next-reply-main > .comment-next-reply-actions');
    if (!actions) {
      return;
    }
    /* Scope the check to this item's own action row: a top-level comment also
       contains the action rows of its replies. */
    if (actions.querySelector('.cc-own-delete')) {
      return;
    }
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'cc-own-delete';
    button.setAttribute('aria-label', isComment ? '删除这条评论' : '删除这条回复');
    button.title = isComment ? '删除这条评论' : '删除这条回复';
    var iconSize = isComment ? 15 : 13;
    button.innerHTML = '<svg class="cc-own-delete-icon" viewBox="0 0 24 24" width="' + iconSize
      + '" height="' + iconSize + '" fill="none" stroke="currentColor" stroke-width="2"'
      + ' stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
      + '<path d="M3 6h18"/>'
      + '<path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/>'
      + '<path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>'
      + '<path d="M10 11v6"/>'
      + '<path d="M14 11v6"/>'
      + '</svg><span>删除</span>';
    button.addEventListener('click', function (event) {
      event.preventDefault();
      event.stopPropagation();
      handleDelete(button, target);
    });
    var anchor = actions.querySelector(isComment
      ? '.comment-next-comment-anchor'
      : '.comment-next-reply-anchor');
    if (anchor) {
      actions.insertBefore(button, anchor);
    } else {
      actions.appendChild(button);
    }
  }

  function hideTarget(target) {
    var hosts = document.querySelectorAll(HOST_SELECTOR);
    for (var i = 0; i < hosts.length; i++) {
      var root = hosts[i].shadowRoot;
      if (!root) {
        continue;
      }
      var articles = root.querySelectorAll('article[id]');
      for (var j = 0; j < articles.length; j++) {
        var found = articleTarget(articles[j]);
        if (found && found.type === target.type && found.name === target.name) {
          hideArticle(articles[j]);
        }
      }
    }
  }

  function handleDelete(button, target) {
    if (button.dataset.busy === 'true') {
      return;
    }
    var label = button.querySelector('span');
    if (button.dataset.confirm !== 'true') {
      button.dataset.confirm = 'true';
      button.title = '再点一次确认删除';
      if (label) {
        label.textContent = '确认删除';
      }
      window.clearTimeout(button.__confirmTimer);
      button.__confirmTimer = window.setTimeout(function () {
        resetDeleteButton(button);
      }, 4000);
      return;
    }
    window.clearTimeout(button.__confirmTimer);
    button.dataset.busy = 'true';
    button.disabled = true;
    if (label) {
      label.textContent = '删除中';
    }
    window.fetch(RETRACT_API, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-Comment-Skin': '1'
      },
      body: JSON.stringify({
        type: target.type,
        name: target.name,
        email: storedGuestEmail()
      })
    }).then(function (response) {
      if (response.ok) {
        return response.json();
      }
      var message = response.status === 403
        ? '只能删除自己发布的评论'
        : response.status === 404
          ? '评论不存在或已被删除'
          : response.status === 429
            ? '操作太频繁，请稍后再试'
            : '删除失败，请稍后再试';
      var error = new Error(message);
      error.handled = true;
      throw error;
    }).then(function () {
      /* The item disappearing is the feedback; no toast on success. */
      hiddenItems.add(itemKey(target));
      hideTarget(target);
    }).catch(function (error) {
      resetDeleteButton(button);
      showToast(error && error.handled ? error.message : '删除失败，请稍后再试');
    });
  }

  function refreshOwned() {
    var hosts = document.querySelectorAll(HOST_SELECTOR);
    for (var i = 0; i < hosts.length; i++) {
      if (hosts[i].shadowRoot) {
        decorateOwned(hosts[i].shadowRoot);
      }
    }
  }

  function flushOwnership() {
    var targets = ownershipQueue.splice(0, ownershipQueue.length);
    if (!targets.length) {
      return;
    }
    var generation = viewerGeneration;
    window.fetch(OWNERSHIP_API, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-Comment-Skin': '1'
      },
      body: JSON.stringify({
        email: storedGuestEmail(),
        names: targets.map(function (target) {
          return target.name;
        })
      })
    }).then(function (response) {
      if (!response.ok) {
        throw new Error(String(response.status));
      }
      return response.json();
    }).then(function (data) {
      if (generation !== viewerGeneration) {
        return;
      }
      ownershipFailures = 0;
      var comments = (data && data.comments) || [];
      var replies = (data && data.replies) || [];
      comments.forEach(function (name) {
        ownedComments.add(name);
      });
      replies.forEach(function (name) {
        ownedReplies.add(name);
      });
      targets.forEach(function (target) {
        var key = itemKey(target);
        checkedItems.add(key);
        pendingItems.delete(key);
      });
      refreshOwned();
    }).catch(function () {
      if (generation !== viewerGeneration) {
        return;
      }
      /* A broken endpoint (RBAC, plugin disabled) must not cause a request on
         every mutation; give up after two attempts for this identity. */
      ownershipFailures += 1;
      targets.forEach(function (target) {
        var key = itemKey(target);
        pendingItems.delete(key);
        if (ownershipFailures >= 2) {
          checkedItems.add(key);
        }
      });
    });
  }

  function decorateOwned(root) {
    if (!root) {
      return;
    }
    syncViewer();
    var email = storedGuestEmail();
    var signedIn = pageSignedIn();
    var articles = root.querySelectorAll('article[id]');
    for (var i = 0; i < articles.length; i++) {
      var article = articles[i];
      var target = articleTarget(article);
      if (!target) {
        continue;
      }
      var key = itemKey(target);
      if (hiddenItems.has(key)) {
        hideArticle(article);
        continue;
      }
      if (targetOwned(target)) {
        ensureDeleteButton(article, target);
        continue;
      }
      if (checkedItems.has(key) || pendingItems.has(key)) {
        continue;
      }
      if (!email && !signedIn) {
        continue;
      }
      pendingItems.add(key);
      ownershipQueue.push(target);
    }
    if (ownershipQueue.length) {
      window.clearTimeout(ownershipTimer);
      ownershipTimer = window.setTimeout(flushOwnership, 80);
    }
  }

  document.addEventListener('click', function (event) {
    var path = event.composedPath ? event.composedPath() : [];
    for (var i = 0; i < path.length; i++) {
      var node = path[i];
      if (!node || !node.matches) {
        continue;
      }
      if (node.matches('.comment-next-emote-pagination button, .comment-next-emote-tabs button')) {
        var pickerRoot = node.getRootNode && node.getRootNode();
        resetGridScroll(pickerRoot);
        return;
      }
      if (node.matches('.comment-next-tool-button[data-comment-next-tool="smile"]')) {
        var root = node.getRootNode && node.getRootNode();
        scheduleDesktopEmotePanelPosition(root && root.host);
        return;
      }
    }
  }, true);

  patchEmotePageSize();

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
