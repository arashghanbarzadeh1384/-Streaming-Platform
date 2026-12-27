import { PasswordService } from './password.service.js';

describe('PasswordService', () => {
  const service = new PasswordService();

  it('hashes with argon2id and verifies the original password', async () => {
    const hash = await service.hash('Pardeh@1234');
    expect(hash).toMatch(/^\$argon2id\$/);
    await expect(service.verify(hash, 'Pardeh@1234')).resolves.toBe(true);
    await expect(service.verify(hash, 'Wrong@1234')).resolves.toBe(false);
  });

  it('returns false when no hash exists', async () => {
    await expect(service.verify(undefined, 'anything')).resolves.toBe(false);
  });
});
