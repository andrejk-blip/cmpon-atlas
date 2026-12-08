(() => {
  const files = {"trace3d": "data/trace-3d-b6604cd2e755db.json.gz", "cmpon27": "data/cmpon-dt-2.7-source.gz", "cmponTrace59": "data/cmpon-2.7-to-ftt-5.9.gz", "requirements": "data/requirements-8556e77f8a38.gz", "quality": "data/quality-b1c4a46a7c42.gz", "trace": "data/trace-8aedb0c3972a.gz"};
  const registryBase = new URL('.', document.currentScript.src);
  let fallback;
  async function inflate(bytes) {
    if ('DecompressionStream' in window) {
      const decoded = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
      return new Response(decoded).text();
    }
    if (!fallback) {
      fallback = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = new URL('vendor/pako_inflate.min.js', registryBase).href;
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
    const response = await fetch(new URL(path, registryBase));
    if (!response.ok) throw new Error('Не удалось загрузить ' + path);
    const bytes = new Uint8Array(await response.arrayBuffer());
    const compressed = bytes[0] === 31 && bytes[1] === 139;
    const text = compressed ? await inflate(bytes) : new TextDecoder().decode(bytes);
    return JSON.parse(text);
  };
})();
