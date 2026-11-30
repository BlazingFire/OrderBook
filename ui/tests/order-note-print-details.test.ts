// @vitest-environment node
/**
 * Two small things the printed note must get right: month names are three letters (Chromium's
 * `toLocaleString` writes "Sept"), and the bold IBM Plex Mono the design uses is bundled, so those
 * figures are not drawn from a lighter face.
 */

import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { stamp } from '../src/OrderNote.js';

describe('the note date stamp', () => {
  it('writes every month as three letters, September as "Sep", with a 24-hour time', () => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    months.forEach((name, index) => {
      expect(stamp(new Date(2026, index, 5, 9, 41))).toBe(`05 ${name} 2026 · 09:41`);
    });
    expect(stamp(new Date(2026, 8, 19, 9, 41))).toBe('19 Sep 2026 · 09:41');
    expect(stamp(new Date(2026, 0, 31, 0, 5))).toBe('31 Jan 2026 · 00:05');
  });

  it('takes an ISO string, and shows a dash for nothing or for a date that is not one', () => {
    expect(stamp(new Date(2026, 8, 19, 17, 3).toISOString())).toBe('19 Sep 2026 · 17:03');
    expect(stamp(null)).toBe('—');
    expect(stamp(undefined)).toBe('—');
    expect(stamp('not a date')).toBe('—');
  });
});

describe('the bundled fonts', () => {
  const css = readFileSync(new URL('../src/fonts.css', import.meta.url), 'utf8');

  it.each([400, 500, 600, 700])('ship IBM Plex Mono %i as a local file, declared and present', (weight) => {
    const file = `IBMPlexMono-${weight}-latin.woff2`;
    expect(css).toContain(`./fonts/${file}`);
    expect(existsSync(new URL(`../src/fonts/${file}`, import.meta.url))).toBe(true);
    const face = css.split('@font-face').find((block) => block.includes(file)) ?? '';
    expect(face).toContain(`font-weight: ${weight};`);
  });

  it('never reaches for the network', () => {
    expect(css).not.toMatch(/https?:\/\//);
  });
});

describe('the frozen sheet props', () => {
  it('carries the frozen bold to the sheets, defaulting to bold (15x)', async () => {
    const { noteDocument } = await import('@orderbook/shared');
    const { noteSheetProps } = await import('../src/NoteDocumentPortal.js');
    const lead = { partyName: 'P', notes: null, items: [], totalWeightKg: 0 } as never;
    const document = noteDocument(lead, 'lead', null, null);
    expect(noteSheetProps({ ...document, bold: null }, 'dispatch', new Date()).bold).toBeUndefined();
    expect(noteSheetProps({ ...document, bold: false }, 'dispatch', new Date()).bold).toBe(false);
    expect(noteSheetProps({ ...document, bold: true }, 'dispatch', new Date()).bold).toBe(true);
    // Bold changes faces, never pagination: the same pages either way.
    expect(noteSheetProps({ ...document, bold: false }, 'dispatch', new Date()).pages).toEqual(
      noteSheetProps({ ...document, bold: true }, 'dispatch', new Date()).pages,
    );
  });

  it('carries the creator to the Supervisor line and the dealer code to the header', async () => {
    const { noteDocument } = await import('@orderbook/shared');
    const { noteSheetProps } = await import('../src/NoteDocumentPortal.js');
    const order = { partyName: 'P', notes: null, items: [], totalWeightKg: 0, createdByName: 'Riya Shah', dealerCode: 'D-7' } as never;
    const props = noteSheetProps(noteDocument(order, 'order', null, null), 'dispatch', new Date());
    expect(props.createdByName).toBe('Riya Shah');
    expect(props.dealerCode).toBe('D-7');
  });

  it('draws the creator on the printroom sheet itself', async () => {
    const { createElement } = await import('react');
    const { renderToStaticMarkup } = await import('react-dom/server');
    const { noteDocument } = await import('@orderbook/shared');
    const { NoteDocumentSheets } = await import('../src/NoteDocumentPortal.js');
    const order = { partyName: 'P', notes: null, items: [], totalWeightKg: 0, createdByName: 'Riya Shah' } as never;
    const html = renderToStaticMarkup(
      createElement(NoteDocumentSheets, { document: noteDocument(order, 'order', null, null), kind: 'dispatch', printedAt: new Date() }),
    );
    expect(html).toContain('Riya Shah');
  });
});

describe('the note quantity unit', () => {
  it('is "pcs": a quantity is always pieces, and "Box" is only a kind of packaging (owner, 2026-10-07)', async () => {
    const { t } = await import('../src/i18n.js');
    expect(t('orderNote.unit')).toBe('pcs');
  });
});
