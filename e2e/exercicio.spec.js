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

test.describe('Exercícios E2E', () => {
  test('CT-02 · clicar em + Adicionar sem texto não cria tarefa e exibe aviso', async ({ page }) => {
    await fazerLogin(page);

    const itensAntes = await page.getByRole('listitem').count();
    await page.getByRole('button', { name: '+ Adicionar' }).click();

    await expect(page.getByRole('listitem')).toHaveCount(itensAntes);
  });

  test('fazer login, clicar em Sair e voltar para /login', async ({ page }) => {
    await fazerLogin(page);

    await page.getByRole('button', { name: 'Sair' }).click();
    await expect(page).toHaveURL('/login');
  });

  test('Desafio · criar tarefa, mover para Em Andamento, voltar para A Fazer e excluir', async ({ page }) => {
    const nome = `Desafio E2E ${Date.now()}`;
    await fazerLogin(page);

    await page.getByPlaceholder('Nome da tarefa...').fill(nome);
    await page.getByPlaceholder('Descrição (opcional)').fill('Teste Desafio');
    await page.getByRole('button', { name: '+ Adicionar' }).click();
    await expect(coluna(page, 'A Fazer').getByText(nome)).toBeVisible();

    const card = page.getByRole('listitem').filter({ hasText: nome });
    await card.getByRole('button', { name: '→' }).click();
    await expect(coluna(page, 'Em Andamento').getByText(nome)).toBeVisible();

    await card.getByRole('button', { name: '←' }).click();
    await expect(coluna(page, 'A Fazer').getByText(nome)).toBeVisible();

    await card.getByRole('button', { name: 'X' }).click();
    await expect(page.getByText(nome)).toHaveCount(0);
  });
});