import { test, expect } from '@playwright/test';

async function fazerLogin(page) {
  await page.goto('/login');
  await page.getByPlaceholder('E-mail').fill(process.env.E2E_EMAIL);
  await page.getByPlaceholder('Senha').fill(process.env.E2E_SENHA);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.getByRole('heading', { name: 'A Fazer' })).toBeVisible({ timeout: 15000 });
}

function coluna(page, titulo) {
  return page.locator('.kanban-coluna').filter({
    has: page.getByRole('heading', { name: titulo }),
  });
}

test('ciclo de vida de uma tarefa: criar, mover e excluir', async ({ page }) => {
  const nome = `Tarefa E2E ${Date.now()}`;
  await fazerLogin(page);

  // CT-01 · criar e conferir que ficou no banco (F5)
  await page.getByPlaceholder('Nome da tarefa...').fill(nome);
  await page.getByPlaceholder('Descrição (opcional)').fill('Teste E2E');
  await page.getByRole('button', { name: '+ Adicionar' }).click();
  await expect(coluna(page, 'A Fazer').getByText(nome)).toBeVisible();

  await page.reload();
  await expect(coluna(page, 'A Fazer').getByText(nome)).toBeVisible();

  // CT-03 · mover para Em Andamento
  const card = page.getByRole('listitem').filter({ hasText: nome });
  await card.getByRole('button', { name: '→' }).click();
  await expect(coluna(page, 'Em Andamento').getByText(nome)).toBeVisible();

  // CT-04 · excluir e conferir depois do F5
  await card.getByRole('button', { name: 'X' }).click();
  await expect(page.getByText(nome)).toHaveCount(0);

  await page.reload();
  await expect(page.getByText(nome)).toHaveCount(0);
});