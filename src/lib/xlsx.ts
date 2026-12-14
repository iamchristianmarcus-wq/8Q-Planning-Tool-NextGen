import JSZip from 'jszip';
import { planRows } from './exportCsv';
import type { Plan } from './types';
import type { Analysis } from './engine';
const xml = (x: string) =>
  x
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
export async function workbook(p: Plan, a: Analysis) {
  const z = new JSZip();
  const ns = 'http://schemas.openxmlformats.org/',
    sheet = ns + 'spreadsheetml/2006/main',
    rel = ns + 'officeDocument/2006/relationships';
  const type = 'application/vnd.openxmlformats-officedocument.spreadsheetml.';
  z.file(
    '[Content_Types].xml',
    `<Types xmlns="${ns}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/xl/workbook.xml" ContentType="${type}sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${type}worksheet+xml"/></Types>`,
  );
  const link = (t: string, path: string) =>
    `<Relationships xmlns="${ns}package/2006/relationships"><Relationship Id="rId1" Type="${rel}/${t}" Target="${path}"/></Relationships>`;
  z.file('_rels/.rels', link('officeDocument', 'xl/workbook.xml'));
  z.file('xl/_rels/workbook.xml.rels', link('worksheet', 'worksheets/sheet1.xml'));
  z.file(
    'xl/workbook.xml',
    `<workbook xmlns="${sheet}" xmlns:r="${rel}"><sheets><sheet name="Operating Plan" sheetId="1" r:id="rId1"/></sheets></workbook>`,
  );
  const rows = planRows(p, a);
  rows.push(['Execution', 'Quarter', 'Owner', 'Due', 'Status']);
  p.milestones.forEach((m) =>
    m.values.forEach((v, i) => {
      const t = m.tasks?.[i];
      if (v) rows.push([v, rows[1][i + 1], t?.owner ?? '', t?.due ?? '', t?.status ?? 'Planned']);
    }),
  );
  rows.push(['Assumption', 'Evidence', 'Confidence']);
  p.risks?.forEach((r) => rows.push([r.claim, r.evidence, r.confidence]));
  for (const r of p.reviews ?? []) {
    rows.push(
      [r.period, r.currency, 'Opening', r.opening, 'Closing', r.closing],
      ['Line', 'Planned', 'Actual', 'Variance'],
    );
    for (const x of r.rows) rows.push([x.label, x.planned, x.actual, x.actual - x.planned]);
    rows.push([r.notes], ...r.outcomes.map((o) => [o]));
  }
  const cells = rows
    .map(
      (r) =>
        '<row>' +
        r
          .map((v) =>
            typeof v === 'number'
              ? '<c><v>' + v + '</v></c>'
              : '<c t="inlineStr"><is><t>' + xml(v) + '</t></is></c>',
          )
          .join('') +
        '</row>',
    )
    .join('');
  z.file(
    'xl/worksheets/sheet1.xml',
    `<worksheet xmlns="${sheet}"><sheetViews><sheetView workbookViewId="0"><pane xSplit="1" ySplit="2" topLeftCell="B3" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="1" width="48" customWidth="1"/><col min="2" max="10" width="19" customWidth="1"/></cols><sheetData>${cells}</sheetData></worksheet>`,
  );
  return z.generateAsync({ type: 'blob', mimeType: type + 'sheet' });
}
