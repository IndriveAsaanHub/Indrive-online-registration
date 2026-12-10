(function () {
  if (window.__IAH_VITE_DEV__ || window.__IAH_APP_MOUNTED__) return;

  function b64ToBytes(b64) {
    var clean = b64.replace(/\s+/g, '');
    var bin = atob(clean);
    var arr = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) {
      arr[i] = bin.charCodeAt(i);
    }
    return arr;
  }

  async function gunzipText(b64) {
    var bytes = b64ToBytes(b64);
    var stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    return new Response(stream).text();
  }

  function showBootError(msg) {
    var rootEl = document.getElementById('root');
    if (rootEl && rootEl.childElementCount === 0) {
      rootEl.innerHTML =
        '<div style="max-width:520px;margin:48px auto;padding:24px;font-family:system-ui,sans-serif;border:1px solid #d4d4d8;border-radius:16px;background:#fff;color:#141414;text-align:center;">' +
        '<h2 style="margin:0 0 8px;font-size:20px;">inDrive AsaanHub (IAH)</h2>' +
        '<p style="margin:0;font-size:14px;line-height:1.6;color:#52525b;">' +
        msg +
        '</p>' +
        '</div>';
    }
  }

  var jsChunks = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12', '13', '14'];

  Promise.all(
    [
      fetch('./gh-pages-app/css.b64').then(function (r) {
        if (!r.ok) throw new Error('css ' + r.status);
        return r.text();
      })
    ].concat(
      jsChunks.map(function (id) {
        return fetch('./gh-pages-app/js.' + id + '.b64').then(function (r) {
          if (!r.ok) throw new Error('js' + id + ' ' + r.status);
          return r.text();
        });
      })
    )
  )
    .then(async function (parts) {
      var cssText = await gunzipText(parts[0]);
      var style = document.createElement('style');
      style.textContent = cssText;
      document.head.appendChild(style);

      var jsText = await gunzipText(parts.slice(1).join(''));
      var blobUrl = URL.createObjectURL(new Blob([jsText], { type: 'text/javascript' }));
      var mod = document.createElement('script');
      mod.type = 'module';
      mod.src = blobUrl;
      mod.onerror = function () {
        showBootError('Unable to initialize application module. Please refresh the page.');
      };
      document.head.appendChild(mod);
    })
    .catch(function (err) {
      showBootError(
        'Static app bundle could not load (' +
          (err && err.message ? err.message : 'network') +
          '). Ensure <code>gh-pages-app/</code>, <code>gh-pages-boot.js</code>, and <code>.nojekyll</code> are pushed to <code>main</code>.'
      );
    });
})();
