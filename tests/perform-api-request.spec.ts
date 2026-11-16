import { test, expect } from '@playwright/test';
import tags from '../test-data/tags.json'
import { getAuthToken } from './helpers/auth';
import {faker} from '@faker-js/faker';


//TEST CASES
const apiBaseUrl = process.env.API_BASE_URL || 'https://conduit-api.bondaracademy.com';
//this test mocks the response of the tags endpoint and the articles endpoint
test('has the correct title', async ({ page }) => {
     //I need to load load the tag enpdoint before each test
  await page.route('*/**/api/tags', async (route) => {
    await route.fulfill({
      json: tags
    })
  })
  
  await page.route('*/**/api/articles*', async (route) => {
    const response = await route.fetch();
    const responseJson = await response.json();
    responseJson.articles[0].title = 'This is a mocked title';
    responseJson.articles[0].description = 'This is a mocked description';
    await route.fulfill({
      json: responseJson
    })
  })

  await page.goto('/');
  await expect(page).toHaveTitle(/Conduit/);
  await expect(page.locator('.article-preview h1').first()).toContainText('This is a mocked title');
  await expect(page.locator('.article-preview p').first()).toContainText('This is a mocked description');

});

//this test creates an article and deletes it to keep the test environment clean, it does not use api resquest for deleting the article, it uses the UI to delete the article
test('Delete an article', async ({ page, request }) => {
    const token = await getAuthToken();
    const title = `Learn Automation with ${faker.person.fullName()}`;

    const newArticleResponse = await request.post(`${apiBaseUrl}/api/articles/`, {
        headers: {
            'Authorization': `Token ${token}`
        },
        data: {
            "article": {
                title,
                "description": "article created in postman",
                "body": "testing the functionality",
                "tagList": []
            }
        }

    });

    expect(newArticleResponse.status()).toEqual(201)

    const { article } = await newArticleResponse.json();

    await page.goto(`/article/${article.slug}`);
    await expect(page.getByRole('heading', { name: title })).toBeVisible();

    const deleteResponse = page.waitForResponse(response =>
    response.request().method() === 'DELETE' &&
    response.url().includes(`/api/articles/${article.slug}`) &&
    response.status() === 204
    );
    const articlesResponse = page.waitForResponse(response =>
    response.request().method() === 'GET' &&
    response.url().includes('/api/articles?limit=10&offset=0')
    );

    await page.getByRole('button', { name: /Delete Article/i }).first().click();
    await Promise.all([deleteResponse, articlesResponse]);

    await expect(page).toHaveURL('/');

    await expect(page.locator('.preview-link h1').filter({ hasText: title })).toHaveCount(0);
})

//this test creates an article and deletes it to keep the test environment clean
test('Create an article and delete it', async ({ page, request }) => {
   
   const token = await getAuthToken();


    const newArticleResponse = await request.post(`${apiBaseUrl}/api/articles/`, {
        headers: {
            'Authorization': `Token ${token}`
        },
        data: {
            "article": {
                "title": `Learn Playwright with ${faker.person.fullName()}`,
                "description": "article created in postman",
                "body": "testing the functionality",
                "tagList": []
            }
        }

    });
    expect(newArticleResponse.status()).toEqual(201)
    const createdArticleResponseJson = await newArticleResponse.json()
    const articleSlug = createdArticleResponseJson.article.slug

    const deleteArticleResponse = await request.delete(`${apiBaseUrl}/api/articles/${articleSlug}`, {
        headers: {
            'Authorization': `Token ${token}`
        }
    });
    expect(deleteArticleResponse.status()).toEqual(204)

})