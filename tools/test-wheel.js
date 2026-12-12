// Yerel sunucuda oyunu açıp çalıştır:
//   playwright-cli open http://127.0.0.1:8000/
//   playwright-cli run-code --filename tools/test-wheel.js
// Ayrı bir tarayıcı bağlamı açılır, oyuncunun kayıtlarına dokunulmaz.
async base => {
  const page = await base.context().browser().newPage({ viewport: { width: 1280, height: 720 }, hasTouch: true });
  const tap = (x, y) => page.touchscreen.tap(x, y);
  const press = async (x, y) => { await page.mouse.move(x, y); await page.mouse.down(); };
  const check = async (name, condition) => {
    if (!await page.evaluate(condition)) throw new Error(name);
  };
  const openStudio = async () => {
    await tap(640, 640); // başla
    await tap(100, 570); // tekerlekler
    await tap(640, 590); // kendi tekerleğim
    await page.waitForFunction(() => __game.scene === __game.WheelStudio);
  };
  try {
    await page.goto(base.url());
    await openStudio();
    await tap(74, 345); // boya
    await press(390, 380);
    await page.mouse.move(391, 381);
    await page.mouse.up();
    await check('Hafif titreyen parmakla da göbekte altı renkli halka', () => {
      const pen = __game.artCv.getContext('2d');
      const colors = new Set();
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3;
        const pixel = pen.getImageData(256 + 143 * Math.cos(a), 256 + 143 * Math.sin(a), 1, 1).data;
        if (!pixel[3]) return false;
        colors.add(pixel.join());
      }
      return colors.size === 6 && !pen.getImageData(256, 256, 1, 1).data[3];
    });
    await tap(1121, 421); // sünger
    await tap(515, 380);
    await check('Sünger yalnız bir beneği siler', () => {
      const pen = __game.artCv.getContext('2d');
      return !pen.getImageData(399, 256, 1, 1).data[3] && pen.getImageData(113, 256, 1, 1).data[3];
    });
    await tap(74, 598);
    await tap(74, 598);
    await check('İki hareket iki adımda geri alınır', () => !localStorage.getItem('cade-wheel-art'));

    await tap(74, 208); // şekil
    await tap(743, 258); // yıldız
    await tap(74, 345);
    await tap(815, 337); // kalp
    await tap(1040, 567); // korna
    await press(390, 380);
    const spin = await page.evaluate(() => __game.WheelStudio.spin);
    await tap(1196, 421); // ikinci dokunuşla silmeyi ve çıkmayı dene
    await tap(1172, 578);
    await check('İlk parmak kalkmadan tasarım silinmez ve atölye kapanmaz',
      () => __game.scene === __game.WheelStudio && !!localStorage.getItem('cade-wheel-art'));
    if (!spin || spin !== await page.evaluate(() => __game.WheelStudio.spin)) throw new Error('Dönüş durmadı');
    await page.mouse.up();
    await page.waitForFunction(() => !__game.WheelStudio.spin);

    await page.reload();
    await openStudio();
    await page.waitForFunction(() => __game.artCv.getContext('2d').getImageData(0, 0, 512, 512).data.some(v => v));
    await check('Yıldızın beş ucu ve beş girintisi var', () => JSON.parse(localStorage['cade-wheel-shape']).r.length === 10);
    await tap(1172, 578);
    await check('Kendi tekerleğinle garaja dön', () => __game.scene === __game.Garage && __game.car.wheels === 10);
    return 'Tekerlek atölyesi tamam.';
  } finally {
    await page.close();
  }
}
