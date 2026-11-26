import { test as base, expect } from '@playwright/test';
import { faker } from '@faker-js/faker';
import { getAuthToken } from './helpers/auth';

export const apiBaseUrl =
  process.env.API_BASE_URL || 'https://conduit-api.bondaracademy.com';

type Article = {
  title: string;
  slug: string;
  description: string;
  body: string;
  tagList: string[];
};

type Fixtures = {
  article: Article;
};
// Extend the base test with our custom fixtures
export const test = base.extend<Fixtures>({
  article: async ({ request }, use) => {
    const token = getAuthToken();
    const title = `Learn Playwright with ${faker.person.fullName()}`;
    // Create an article through the API
    const createResponse = await request.post(`${apiBaseUrl}/api/articles/`, {
      headers: { Authorization: `Token ${token}` },
      data: {
        article: {
          title,
          description: 'Article created by a Playwright fixture',
          body: 'Testing article creation and cleanup',
          tagList: [],
        },
      },
    });

    expect(createResponse.status()).toBe(201);

    const { article } = (await createResponse.json()) as { article: Article };

    try {
      await use(article);
    } finally {
      const deleteResponse = await request.delete(
        `${apiBaseUrl}/api/articles/${article.slug}`,
        { headers: { Authorization: `Token ${token}` } },
      );

      // The UI deletion test removes the article before fixture teardown.
      expect([204, 404]).toContain(deleteResponse.status());
    }
  },
});

export { expect } from '@playwright/test';
