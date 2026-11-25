(() => {
  const files = {"requirements": "data/requirements-8cff674d341b.gz", "quality": "data/quality-3df52261d423.gz", "trace": "data/trace-ebd9bd88a626.gz"};
  let fallback;
  async function inflate(bytes) {
    if ('DecompressionStream' in window) {
      const decoded = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
      return new Response(decoded).text();
    }
    if (!fallback) {
      fallback = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = './vendor/pako_inflate.min.js';
        script.onload = resolve;
        script.onerror = () => reject(new Error('Не удалось загрузить модуль чтения данных.'));
        document.head.append(script);
      });
    }
    await fallback;
    return new TextDecoder().decode(window.pako.ungzip(bytes));
  }
  window.AtlasReadData = async function (dataset) {
    const path = files[dataset];
    if (!path) throw new Error('Неизвестный набор данных.');
    const response = await fetch(path);
    if (!response.ok) throw new Error('Не удалось загрузить ' + path);
    const bytes = new Uint8Array(await response.arrayBuffer());
    const compressed = bytes[0] === 31 && bytes[1] === 139;
    const text = compressed ? await inflate(bytes) : new TextDecoder().decode(bytes);
    return JSON.parse(text);
  };
})();
