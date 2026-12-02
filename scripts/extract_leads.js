const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

async function extractProperCircles() {
  const outDir = path.join('public', 'leads_2026_27');
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

  const blueCirclesLeads = [
    { name: 'vasil_vafeeque', cx: 408, cy: 218, r: 84, src: 'public/poster_student_leads.jpg' },
    // Row 1
    { name: 'faatimah_raneen', cx: 107, cy: 494, r: 84, src: 'public/poster_student_leads.jpg' },
    { name: 'hashim_abdulla', cx: 309, cy: 493, r: 84, src: 'public/poster_student_leads.jpg' },
    { name: 'ahmed_ali', cx: 510, cy: 493, r: 84, src: 'public/poster_student_leads.jpg' },
    { name: 'fahmi_h_murad', cx: 712, cy: 493, r: 84, src: 'public/poster_student_leads.jpg' },
    // Row 2
    { name: 'fathima_naja', cx: 107, cy: 686, r: 84, src: 'public/poster_student_leads.jpg' },
    { name: 'theja_lakshmi', cx: 309, cy: 686, r: 84, src: 'public/poster_student_leads.jpg' },
    { name: 'rabee_al_rahman', cx: 510, cy: 686, r: 84, src: 'public/poster_student_leads.jpg' },
    { name: 'sinan', cx: 712, cy: 686, r: 84, src: 'public/poster_student_leads.jpg' },
    // Row 3
    { name: 'farshan', cx: 309, cy: 885, r: 84, src: 'public/poster_student_leads.jpg' },
    { name: 'shammas_ahamed', cx: 510, cy: 885, r: 84, src: 'public/poster_student_leads.jpg' },

    // Assistants:
    // Row 1
    { name: 'fathima_hiba', cx: 126, cy: 271, r: 84, src: 'public/poster_assistants.jpg' },
    { name: 'hashim_ahmed', cx: 327, cy: 271, r: 84, src: 'public/poster_assistants.jpg' },
    { name: 'sheza_pm', cx: 528, cy: 270, r: 84, src: 'public/poster_assistants.jpg' },
    { name: 'aqsa_fathima', cx: 730, cy: 272, r: 84, src: 'public/poster_assistants.jpg' },
    // Row 2
    { name: 'aishathul_huda', cx: 126, cy: 468, r: 84, src: 'public/poster_assistants.jpg' },
    { name: 'fathima_henna', cx: 328, cy: 468, r: 84, src: 'public/poster_assistants.jpg' },
    { name: 'huda_basheer', cx: 528, cy: 468, r: 84, src: 'public/poster_assistants.jpg' },
    { name: 'raiha_anjal', cx: 730, cy: 468, r: 84, src: 'public/poster_assistants.jpg' },
    // Row 3
    { name: 'sahal_ali', cx: 211, cy: 666, r: 84, src: 'public/poster_assistants.jpg' },
    { name: 'fathima_fidha', cx: 409, cy: 662, r: 84, src: 'public/poster_assistants.jpg' },
    { name: 'raliya_bathool', cx: 614, cy: 668, r: 84, src: 'public/poster_assistants.jpg' },
  ];

  for (const item of blueCirclesLeads) {
    const d = item.r * 2;
    const left = Math.round(item.cx - item.r);
    const top = Math.round(item.cy - item.r);

    const circleSvg = Buffer.from(
      `<svg width="${d}" height="${d}"><circle cx="${item.r}" cy="${item.r}" r="${item.r}" fill="#fff"/></svg>`
    );

    await sharp(item.src)
      .extract({ left, top, width: d, height: d })
      .composite([{ input: circleSvg, blend: 'dest-in' }])
      .resize(320, 320)
      .png()
      .toFile(path.join(outDir, `${item.name}.png`));
    console.log('Saved', item.name);
  }

  // CEOs: Create matching circular badge with blue background disc
  const ceos = [
    { name: 'muhammed_shamil', cx: 238, cy: 580, r: 110 },
    { name: 'hazwa_sabjan', cx: 542, cy: 605, r: 110 }
  ];

  for (const ceo of ceos) {
    const d = ceo.r * 2;
    const left = Math.round(ceo.cx - ceo.r);
    const top = Math.round(ceo.cy - ceo.r);

    const circleSvg = Buffer.from(
      `<svg width="${d}" height="${d}"><circle cx="${ceo.r}" cy="${ceo.r}" r="${ceo.r}" fill="#fff"/></svg>`
    );

    const bgSvg = Buffer.from(
      `<svg width="320" height="320"><circle cx="160" cy="160" r="160" fill="#0056cc"/></svg>`
    );

    // Extract figure, remove white background surrounding them to transparent
    const rawFigure = await sharp('public/poster_ceos.jpg')
      .extract({ left, top, width: d, height: d })
      .resize(320, 320)
      .toBuffer();

    // Make pixels that are nearly white transparent
    const { data, info } = await sharp(rawFigure).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i+1];
      const b = data[i+2];
      // if almost white or very light background
      if (r > 240 && g > 240 && b > 240) {
        data[i+3] = 0;
      }
    }

    const transparentFigure = await sharp(data, {
      raw: { width: info.width, height: info.height, channels: 4 }
    }).png().toBuffer();

    const mask320 = Buffer.from(
      `<svg width="320" height="320"><circle cx="160" cy="160" r="160" fill="#fff"/></svg>`
    );

    await sharp(bgSvg)
      .composite([{ input: transparentFigure, blend: 'over' }])
      .composite([{ input: mask320, blend: 'dest-in' }])
      .png()
      .toFile(path.join(outDir, `${ceo.name}.png`));
    console.log('Saved CEO', ceo.name);
  }
}

extractProperCircles()
  .then(() => console.log('All done!'))
  .catch(console.error);
