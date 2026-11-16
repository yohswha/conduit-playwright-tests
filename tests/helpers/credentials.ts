export function getCredentials() {
  const { TEST_EMAIL: email, TEST_PASSWORD: password } = process.env;

  if (!email || !password) {
    throw new Error('TEST_EMAIL and TEST_PASSWORD must be set');
  }

  return { email, password };
}