/*
 * Comment Next 增强 - 最近评论侧边栏渲染器
 *
 * 把主题侧边栏里静态的「最近评论」列表换成插件接口返回的实时数据：
 *
 *   <div id="recent-comments-list" data-limit="10"></div>
 *   <script src="/plugins/plugin-comment-skin/assets/static/recent-comments.js" defer></script>
 *
 * data-limit 省略时用插件设置里的数量，填 0 表示全部。
 * 渲染出的结构与主题模板一致（同样是 <a class="group flex ...">），
 * 因此主题自己的 Tailwind 样式会直接生效，不需要额外 CSS。
 */
(function () {
  'use strict';

  var API = '/apis/api.commentskin.halo.run/v1alpha1/recent-comments';
  var LIST_SELECTOR = '#recent-comments-list, [data-comment-skin-recent-comments]';

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function relativeTime(input) {
    var time = new Date(input);
    if (isNaN(time.getTime())) {
      return '';
    }
    var diff = Date.now() - time.getTime();
    if (diff < 0) {
      diff = 0;
    }
    var minute = 60000;
    var hour = 60 * minute;
    var day = 24 * hour;
    if (diff < minute) {
      return '刚刚';
    }
    if (diff < hour) {
      return Math.floor(diff / minute) + ' 分钟前';
    }
    if (diff < day) {
      return Math.floor(diff / hour) + ' 小时前';
    }
    if (diff < 30 * day) {
      return Math.floor(diff / day) + ' 天前';
    }
    var year = time.getFullYear();
    var month = time.getMonth() + 1;
    var date = time.getDate();
    var now = new Date();
    if (year === now.getFullYear()) {
      return month + ' 月 ' + date + ' 日';
    }
    return year + '/' + month + '/' + date;
  }

  function itemHtml(item) {
    var author = escapeHtml(item.author || '匿名');
    var avatar = item.avatar
      ? '<img class="h-8 w-8 shrink-0 rounded-full border border-black/5 object-cover dark:border-white/10" ' +
        'loading="lazy" alt="' + author + '" src="' + escapeHtml(item.avatar) + '">'
      : '<span class="h-8 w-8 shrink-0 rounded-full border border-black/5 bg-neutral-200 ' +
        'dark:border-white/10 dark:bg-neutral-700"></span>';
    return '<a class="group flex gap-2.5 rounded-lg px-2 py-2 transition-all ' +
      'hover:bg-(--btn-plain-bg-hover) hover:pl-3 active:bg-(--btn-plain-bg-active)" ' +
      'href="' + escapeHtml(item.url) + '" title="' + author + ' 的评论">' +
      avatar +
      '<div class="min-w-0 flex-1">' +
      '<div class="flex items-center justify-between gap-1.5">' +
      '<span class="truncate text-sm font-medium text-neutral-800 dark:text-neutral-200">' +
      author + '</span>' +
      '<span class="shrink-0 text-xs text-neutral-400">' +
      escapeHtml(relativeTime(item.createdAt)) + '</span>' +
      '</div>' +
      '<p class="mt-0.5 line-clamp-2 break-words text-xs leading-relaxed ' +
      'text-neutral-500 dark:text-neutral-400">' +
      escapeHtml(item.content) + '</p>' +
      '</div></a>';
  }

  function render(container, items) {
    if (!container) {
      return;
    }
    if (!items || !items.length) {
      container.innerHTML = '';
      return;
    }
    container.innerHTML = items.map(itemHtml).join('');
  }

  function load(container) {
    var raw = container.getAttribute('data-limit');
    var url = raw === null || raw === '' ? API : API + '?limit=' + encodeURIComponent(raw);
    return fetch(url, { credentials: 'same-origin', headers: { Accept: 'application/json' } })
      .then(function (response) {
        if (!response.ok) {
          throw new Error('HTTP ' + response.status);
        }
        return response.json();
      })
      .then(function (payload) {
        render(container, payload && payload.items);
        container.setAttribute('data-comment-skin-loaded', 'true');
      })
      .catch(function () {
        /* 侧边栏失败时保留主题原有内容，不把页面搞成空白。 */
        container.setAttribute('data-comment-skin-error', 'true');
      });
  }

  function boot() {
    var nodes = document.querySelectorAll(LIST_SELECTOR);
    for (var i = 0; i < nodes.length; i++) {
      if (nodes[i].getAttribute('data-comment-skin-loaded') === 'true') {
        continue;
      }
      load(nodes[i]);
    }
  }

  window.CommentSkinRecentComments = {
    render: render,
    load: load,
    refresh: boot
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  /* 侧边栏可能是异步插入的（主题客户端渲染），首次没找到时补一次。 */
  if (typeof MutationObserver === 'function') {
    var scheduled = false;
    new MutationObserver(function () {
      if (scheduled) {
        return;
      }
      scheduled = true;
      window.setTimeout(function () {
        scheduled = false;
        boot();
      }, 200);
    }).observe(document.documentElement, { childList: true, subtree: true });
  }
})();