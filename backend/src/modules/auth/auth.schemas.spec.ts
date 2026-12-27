import { loginSchema, registerSchema } from './auth.schemas.js';

describe('auth schemas', () => {
  it('accepts a valid registration and lowercases email', () => {
    const result = registerSchema.parse({
      name: 'آرش',
      email: 'Arash@Example.com',
      password: 'Pardeh@1234',
    });
    expect(result.email).toBe('arash@example.com');
  });

  it('rejects weak passwords', () => {
    expect(
      registerSchema.safeParse({ name: 'Ali', email: 'ali@example.com', password: 'short' }).success,
    ).toBe(false);
    expect(
      registerSchema.safeParse({ name: 'Ali', email: 'ali@example.com', password: 'onlyletters' }).success,
    ).toBe(false);
  });

  it('defaults rememberMe to false on login', () => {
    const result = loginSchema.parse({ email: 'a@b.com', password: 'secret' });
    expect(result.rememberMe).toBe(false);
  });
});
