import puppeteer from 'puppeteer-core';
import path from 'node:path';
const file = path.resolve(process.argv[2]);
const b = await puppeteer.launch({channel:'chrome', headless:true});
const p = await b.newPage();
const data = await p.evaluate(async (src) => {
  const img = new Image(); img.src = src; await img.decode();
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const x = c.getContext('2d'); x.drawImage(img,0,0);
  const pts = [[512,512],[512,460],[300,512],[700,512],[512,300],[100,512],[900,512]];
  return pts.map(([px,py]) => [px,py,...x.getImageData(px,py,1,1).data]);
}, 'data:image/png;base64,' + (await import('node:fs')).readFileSync(file).toString('base64'));
console.log(data.map(d=>d.join(',')).join('\n'));
await b.close();
