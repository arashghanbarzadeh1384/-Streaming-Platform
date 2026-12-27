import { normalizePersian, parseDurationMs, safeEqual, slugify, toInt } from './utils.js';

describe('common utils', () => {
  it('normalizes Arabic/Persian character variants', () => {
    expect(normalizePersian('فيلم كمدي')).toBe(normalizePersian('فیلم کمدی'));
    expect(normalizePersian('  سلام   دنیا  ')).toBe('سلام دنیا');
  });

  it('slugifies Persian text', () => {
    expect(slugify('شهر خاموش')).toBe('شهر-خاموش');
    expect(slugify('  ')).toMatch(/^item-/);
  });

  it('compares strings safely', () => {
    expect(safeEqual('abc', 'abc')).toBe(true);
    expect(safeEqual('abc', 'abd')).toBe(false);
    expect(safeEqual('abc', 'abcd')).toBe(false);
  });

  it('parses durations', () => {
    expect(parseDurationMs('15m')).toBe(900_000);
    expect(parseDurationMs('30d')).toBe(2_592_000_000);
    expect(() => parseDurationMs('forever')).toThrow();
  });

  it('parses integers with fallback', () => {
    expect(toInt('42', 1)).toBe(42);
    expect(toInt(undefined, 7)).toBe(7);
    expect(toInt({}, 9)).toBe(9);
  });
});
