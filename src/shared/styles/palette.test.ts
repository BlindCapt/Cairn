import { dataPalette } from './palette';

// WCAG relative luminance and contrast ratio.
function luminance(hex: string): number {
  const channels = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16) / 255);
  const [r = 0, g = 0, b = 0] = channels.map((c) =>
    c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

describe('dataPalette', () => {
  it('starts with the database default profile color', () => {
    expect(dataPalette[0].value).toBe('#2F6F5E');
  });

  it.each(dataPalette)('$label is a valid hex code with >= 3:1 contrast on white', ({ value }) => {
    expect(value).toMatch(/^#[0-9A-F]{6}$/);
    expect(contrast(value, '#FFFFFF')).toBeGreaterThanOrEqual(3);
  });

  it('has unique colors and names', () => {
    expect(new Set(dataPalette.map((c) => c.value)).size).toBe(dataPalette.length);
    expect(new Set(dataPalette.map((c) => c.label)).size).toBe(dataPalette.length);
  });
});
