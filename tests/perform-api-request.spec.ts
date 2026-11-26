import { apiBaseUrl, test, expect } from './fixtures';
import tags from '../test-data/tags.json';

// TC1: Verify the home page title and confirm that the tags and articles
// endpoints are mocked with the expected article content.
test('has the correct title', async ({ page }) => {
  await page.route('*/**/api/tags', async (route) => {
    await route.fulfill({ json: tags });
  });

  await page.route('*/**/api/articles*', async (route) => {
    const response = await route.fetch();
    const responseJson = await response.json();
    responseJson.articles[0].title = 'This is a mocked title';
    responseJson.articles[0].description = 'This is a mocked description';
    await route.fulfill({ json: responseJson });
  });

  await page.goto('/');
  await expect(page).toHaveTitle(/Conduit/);
  await expect(page.locator('.article-preview h1').first()).toContainText(
    'This is a mocked title',
  );
  await expect(page.locator('.article-preview p').first()).toContainText(
    'This is a mocked description',
  );
});

// TC2: Verify that an article can be deleted through the UI and is no longer
// displayed on the home page. The fixture removes it if this test fails early.
test('Delete an article through the UI', async ({ page, article }) => {
  await page.goto(`/article/${article.slug}`);
  await expect(page.getByRole('heading', { name: article.title })).toBeVisible();

  const deleteResponse = page.waitForResponse(
    (response) =>
      response.request().method() === 'DELETE' &&
      response.url().includes(`/api/articles/${article.slug}`),
  );

  await page.getByRole('button', { name: /Delete Article/i }).first().click();
  expect((await deleteResponse).status()).toBe(204);

  await expect(page).toHaveURL('/');
  await expect(
    page.locator('.preview-link h1').filter({ hasText: article.title }),
  ).toHaveCount(0);
});

// TC3: Verify that an article created by the fixture can be retrieved through
// the API with its expected data.
test('Create and retrieve an article through the API', async ({
  request,
  article,
}) => {
  const response = await request.get(
    `${apiBaseUrl}/api/articles/${article.slug}`,
  );

  expect(response.status()).toBe(200);
  const { article: retrievedArticle } = await response.json();
  expect(retrievedArticle).toMatchObject({
    title: article.title,
    slug: article.slug,
    description: article.description,
    body: article.body,
  });
});
